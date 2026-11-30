import { prisma } from "../lib/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { notFound } from "../utils/httpError";
import { parseId } from "../utils/params";
import { getHeroStats } from "../services/external.service";

/** GET /api/heroes — ฮีโร่ทั้งหมด พร้อมจำนวนบัฟ/เนิร์ฟสะสม */
export const listHeroes = asyncHandler(async (_req, res) => {
  const heroes = await prisma.hero.findMany({
    orderBy: { name: "asc" },
    include: { changes: { select: { changeType: true } } },
  });
  res.json(
    heroes.map(({ changes, ...h }) => ({
      ...h,
      changeCount: changes.length,
      buffs: changes.filter((c) => c.changeType === "BUFF").length,
      nerfs: changes.filter((c) => c.changeType === "NERF").length,
    })),
  );
});

/** GET /api/heroes/:id — รายละเอียดฮีโร่ + ประวัติการเปลี่ยนแปลงทุกแพตช์ */
export const getHero = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const hero = await prisma.hero.findUnique({
    where: { id },
    include: {
      changes: {
        include: { patch: { select: { id: true, title: true, publishedAt: true, status: true } } },
        orderBy: [{ patch: { publishedAt: "desc" } }, { sortOrder: "asc" }],
      },
    },
  });
  if (!hero) throw notFound("Hero");
  res.json(hero);
});

/** GET /api/heroes/:id/stats — อัตราชนะจาก Deadlock API (ข้อมูลภายนอก) */
export const getHeroStatsHandler = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const hero = await prisma.hero.findUnique({ where: { id }, select: { gameId: true } });
  if (!hero) throw notFound("Hero");
  const stats = await getHeroStats(hero.gameId);
  res.json({ heroId: id, stats, source: "deadlock-api.com" });
});
