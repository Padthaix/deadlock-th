import type { Prisma } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { notFound } from "../utils/httpError";
import { parseId } from "../utils/params";
import { createPatchSchema, listPatchQuerySchema, updatePatchSchema } from "../validators/patch.validator";

/** สรุปจำนวนบรรทัดของแต่ละแพตช์ (ทั้งหมด / แปลแล้ว / บัฟ / เนิร์ฟ) */
function summarize(changes: { changeType: string; textTh: string | null }[]) {
  return {
    total: changes.length,
    translated: changes.filter((c) => c.textTh && c.textTh.trim().length > 0).length,
    buffs: changes.filter((c) => c.changeType === "BUFF").length,
    nerfs: changes.filter((c) => c.changeType === "NERF").length,
  };
}

const changeInclude = {
  hero: { select: { id: true, name: true, imageUrl: true, colorHex: true } },
  item: { select: { id: true, name: true, imageUrl: true, slot: true } },
} satisfies Prisma.ChangeInclude;

/** GET /api/patches?search=&status= */
export const listPatches = asyncHandler(async (req, res) => {
  const { search, status } = listPatchQuerySchema.parse(req.query);
  const where: Prisma.PatchWhereInput = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" } },
            { summaryTh: { contains: search, mode: "insensitive" } },
            { changes: { some: { textEn: { contains: search, mode: "insensitive" } } } },
            { changes: { some: { textTh: { contains: search, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };
  const patches = await prisma.patch.findMany({
    where,
    orderBy: { publishedAt: "desc" },
    include: { changes: { select: { changeType: true, textTh: true } } },
  });
  res.json(patches.map(({ changes, ...p }) => ({ ...p, stats: summarize(changes) })));
});

/** GET /api/patches/:id */
export const getPatch = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const patch = await prisma.patch.findUnique({
    where: { id },
    include: { changes: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], include: changeInclude } },
  });
  if (!patch) throw notFound("Patch");
  res.json({ ...patch, stats: summarize(patch.changes) });
});

/** POST /api/patches */
export const createPatch = asyncHandler(async (req, res) => {
  const data = createPatchSchema.parse(req.body);
  const patch = await prisma.patch.create({ data });
  res.status(201).json(patch);
});

/** PATCH /api/patches/:id */
export const updatePatch = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const data = updatePatchSchema.parse(req.body);
  const patch = await prisma.patch.update({ where: { id }, data });
  res.json(patch);
});

/** DELETE /api/patches/:id (บรรทัดการเปลี่ยนแปลงถูกลบตามด้วย onDelete: Cascade) */
export const deletePatch = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  await prisma.patch.delete({ where: { id } });
  res.status(204).end();
});

/** GET /api/stats — ตัวเลขรวมสำหรับหน้าแรก */
export const getOverview = asyncHandler(async (_req, res) => {
  const [patches, changes, translated, heroes] = await Promise.all([
    prisma.patch.count({ where: { status: "PUBLISHED" } }),
    prisma.change.count(),
    prisma.change.count({ where: { AND: [{ textTh: { not: null } }, { textTh: { not: "" } }] } }),
    prisma.hero.count(),
  ]);
  res.json({ patches, changes, translated, heroes });
});
