/**
 * Seed ข้อมูลตั้งต้นลง PostgreSQL
 *  - ฮีโร่ 44 ตัว และไอเทม 156 ชิ้น (snapshot จาก Deadlock API: api.deadlock-api.com)
 *  - แพตช์จริง 3 แพตช์ล่าสุด รวม 74 บรรทัด พร้อมคำแปลภาษาไทย
 * ข้อมูลเก็บเป็นไฟล์ JSON ใน prisma/data จึง seed ได้แม้ไม่มีอินเทอร์เน็ต
 * รัน: npx prisma db seed
 */
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";
import { PrismaClient, type ChangeType, type ItemSlot } from "../src/generated/prisma/client";
import heroes from "./data/heroes.json";
import items from "./data/items.json";
import patches from "./data/patches.json";
import { parseLine } from "../src/services/lineParser";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
});

interface HeroSeed {
  gameId: number;
  className: string;
  name: string;
  heroType: string | null;
  complexity: number;
  roleEn?: string | null;
  imageUrl: string | null;
  colorHex: string;
}
interface ItemSeed {
  className: string;
  name: string;
  slot: string;
  tier: number;
  cost: number;
  imageUrl: string;
}
interface PatchSeed {
  title: string;
  publishedAt: string;
  sourceUrl: string;
  summaryTh: string;
  lines: string[][];
}


async function main() {
  console.log("🧹 ล้างข้อมูลแพตช์เดิม...");
  await prisma.change.deleteMany();
  await prisma.patch.deleteMany();

  console.log("🦸 seed ฮีโร่...");
  for (const h of heroes as HeroSeed[]) {
    const data = {
      className: h.className,
      name: h.name,
      heroType: h.heroType,
      complexity: h.complexity,
      roleEn: h.roleEn ?? null,
      imageUrl: h.imageUrl,
      colorHex: h.colorHex,
    };
    await prisma.hero.upsert({ where: { gameId: h.gameId }, update: data, create: { gameId: h.gameId, ...data } });
  }

  console.log("🛒 seed ไอเทม...");
  for (const it of items as ItemSeed[]) {
    const data = { name: it.name, slot: it.slot as ItemSlot, tier: it.tier, cost: it.cost, imageUrl: it.imageUrl };
    await prisma.item.upsert({ where: { className: it.className }, update: data, create: { className: it.className, ...data } });
  }

  const heroRefs = await prisma.hero.findMany({ select: { id: true, name: true } });
  const itemRefs = await prisma.item.findMany({ select: { id: true, name: true } });

  console.log("📜 seed แพตช์ + คำแปลไทย...");
  let lineCount = 0;
  // รันซ้ำได้: ข้ามแพตช์ที่มีอยู่แล้ว (ตอน deploy จะ seed ทุกครั้งที่เปิด server)
  const existing = new Set(
    (await prisma.patch.findMany({ select: { sourceUrl: true } })).map((p) => p.sourceUrl),
  );
  for (const p of patches as PatchSeed[]) {
    if (existing.has(p.sourceUrl)) continue;
    await prisma.patch.create({
      data: {
        title: p.title,
        publishedAt: new Date(p.publishedAt),
        sourceUrl: p.sourceUrl,
        summaryTh: p.summaryTh,
        status: "PUBLISHED",
        changes: {
          create: p.lines.map(([type, en, th], index) => {
            const parsed = parseLine(en, heroRefs, itemRefs);
            return { ...parsed, changeType: type as ChangeType, textTh: th, sortOrder: index };
          }),
        },
      },
    });
    lineCount += p.lines.length;

  }

  const counts = {
    heroes: await prisma.hero.count(),
    items: await prisma.item.count(),
    patches: await prisma.patch.count(),
    changes: lineCount,
  };
  console.log("✅ seed เสร็จ:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
