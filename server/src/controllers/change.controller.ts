import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { HttpError, notFound } from "../utils/httpError";
import { parseId } from "../utils/params";
import { createChangeSchema, updateChangeSchema } from "../validators/patch.validator";

const include = {
  hero: { select: { id: true, name: true, imageUrl: true, colorHex: true } },
  item: { select: { id: true, name: true, imageUrl: true, slot: true } },
} as const;

/** ถ้าผูกกับฮีโร่/ไอเทม ให้ตั้งหมวดให้ตรงอัตโนมัติ (ถ้าผู้ใช้ไม่ได้เลือกเอง) */
function resolveCategory(input: { category?: "GENERAL" | "HERO" | "ITEM"; heroId?: number | null; itemId?: number | null }) {
  if (input.category) return input.category;
  if (input.heroId) return "HERO" as const;
  if (input.itemId) return "ITEM" as const;
  return undefined;
}

/** POST /api/patches/:patchId/changes */
export const createChange = asyncHandler(async (req, res) => {
  const patchId = parseId(req.params.patchId, "patch id");
  const input = createChangeSchema.parse(req.body);
  if (input.heroId && input.itemId) throw new HttpError(400, "เลือกได้อย่างใดอย่างหนึ่ง: ฮีโร่ หรือ ไอเทม");

  const patch = await prisma.patch.findUnique({ where: { id: patchId }, select: { id: true } });
  if (!patch) throw notFound("Patch");

  const last = await prisma.change.findFirst({ where: { patchId }, orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
  const change = await prisma.change.create({
    data: {
      ...input,
      patchId,
      category: resolveCategory(input) ?? "GENERAL",
      sortOrder: input.sortOrder ?? (last ? last.sortOrder + 1 : 0),
    },
    include,
  });
  res.status(201).json(change);
});

/** PATCH /api/changes/:id */
export const updateChange = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const input = updateChangeSchema.parse(req.body);
  if (input.heroId && input.itemId) throw new HttpError(400, "เลือกได้อย่างใดอย่างหนึ่ง: ฮีโร่ หรือ ไอเทม");
  const category = resolveCategory(input);
  const change = await prisma.change.update({
    where: { id },
    // ผู้ดูแลแก้คำแปลเอง → ไม่ใช่คำแปลอัตโนมัติแล้ว
    data: { ...input, ...(category ? { category } : {}), ...(input.textTh !== undefined ? { machineTranslated: false } : {}) },
    include,
  });
  res.json(change);
});

/** DELETE /api/changes/:id */
export const deleteChange = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await prisma.change.delete({ where: { id } });
  res.status(204).end();
});
