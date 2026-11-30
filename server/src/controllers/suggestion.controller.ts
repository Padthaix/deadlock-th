import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { HttpError, notFound } from "../utils/httpError";
import { parseId } from "../utils/params";
import { approveSuggestionSchema, createSuggestionSchema, listSuggestionQuerySchema } from "../validators/suggestion.validator";

/** คำแปลที่รอตรวจต่อ 1 บรรทัดไม่ควรกองเยอะเกินไป (กันสแปม) */
const MAX_PENDING_PER_CHANGE = 5;

/** POST /api/changes/:id/suggestions — ใครก็เสนอคำแปลได้ แต่ยังไม่แก้ข้อมูลจริงจนกว่าผู้ดูแลจะอนุมัติ */
export const createSuggestion = asyncHandler(async (req, res) => {
  const changeId = parseId(req.params.id, "change id");
  const input = createSuggestionSchema.parse(req.body);

  const change = await prisma.change.findUnique({ where: { id: changeId }, select: { textTh: true } });
  if (!change) throw notFound("Change");
  if (change.textTh?.trim() === input.textTh) throw new HttpError(422, "คำแปลนี้เหมือนกับคำแปลปัจจุบัน");

  const pending = await prisma.suggestion.count({ where: { changeId, status: "PENDING" } });
  if (pending >= MAX_PENDING_PER_CHANGE) {
    throw new HttpError(429, "บรรทัดนี้มีคำแปลรอตรวจหลายรายการแล้ว รอผู้ดูแลตรวจก่อนนะ");
  }

  const suggestion = await prisma.suggestion.create({
    data: { ...input, changeId },
    select: { id: true, status: true, createdAt: true },
  });
  res.status(201).json(suggestion);
});

/** GET /api/suggestions?status=PENDING — (ผู้ดูแล) รายการคำแปลที่เสนอเข้ามา พร้อมบรรทัดต้นทาง */
export const listSuggestions = asyncHandler(async (req, res) => {
  const { status } = listSuggestionQuerySchema.parse(req.query);
  const suggestions = await prisma.suggestion.findMany({
    where: { status },
    orderBy: status === "PENDING" ? { createdAt: "asc" } : { reviewedAt: "desc" },
    take: 100,
    include: {
      change: {
        select: {
          id: true,
          textEn: true,
          textTh: true,
          changeType: true,
          hero: { select: { id: true, name: true } },
          item: { select: { id: true, name: true } },
          patch: { select: { id: true, title: true } },
        },
      },
    },
  });
  res.json(suggestions);
});

/** หา suggestion ที่ยังรอตรวจ ถ้าตรวจไปแล้วตอบ 409 */
async function findPending(id: number) {
  const suggestion = await prisma.suggestion.findUnique({ where: { id } });
  if (!suggestion) throw notFound("Suggestion");
  if (suggestion.status !== "PENDING") throw new HttpError(409, "คำแปลนี้ถูกตรวจไปแล้ว");
  return suggestion;
}

/** POST /api/suggestions/:id/approve — (ผู้ดูแล) นำคำแปลไปใช้กับบรรทัดนั้น */
export const approveSuggestion = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const { textTh } = approveSuggestionSchema.parse(req.body ?? {});
  const suggestion = await findPending(id);
  const finalText = textTh ?? suggestion.textTh;

  const [updated] = await prisma.$transaction([
    prisma.suggestion.update({
      where: { id },
      data: { status: "APPROVED", reviewedAt: new Date(), textTh: finalText },
    }),
    prisma.change.update({ where: { id: suggestion.changeId }, data: { textTh: finalText, machineTranslated: false } }),
  ]);
  res.json(updated);
});

/** POST /api/suggestions/:id/reject — (ผู้ดูแล) ไม่ใช้คำแปลนี้ คำแปลเดิมยังอยู่เหมือนเดิม */
export const rejectSuggestion = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await findPending(id);
  const updated = await prisma.suggestion.update({ where: { id }, data: { status: "REJECTED", reviewedAt: new Date() } });
  res.json(updated);
});
