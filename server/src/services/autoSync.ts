import { env } from "../config/env";
import { prisma } from "../lib/prisma";
import { parseLine } from "./lineParser";
import { fetchPatchPostsSince } from "./steamNews";
import { translateLines } from "./translator";

/**
 * ระบบอัปเดตอัตโนมัติ (ไม่ต้องมีคนดูแล)
 *  1. ซิงก์ฮีโร่/ไอเทมใหม่จาก Deadlock API
 *  2. ดึงแพตช์จาก Steam News ตั้งแต่ SYNC_SINCE → นำเข้าแพตช์ที่ยังไม่มี แล้วเผยแพร่ทันที
 *  3. แปลบรรทัดที่ยังไม่มีคำแปลด้วยระบบแปลอัตโนมัติ (ไม่ทับคำแปลที่คนแปลไว้)
 * ทำงานตอนเปิด server และทุก ๆ SYNC_INTERVAL_MINUTES นาที
 */

export interface SyncStatus {
  running: boolean;
  lastRunAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  importedPatches: number;
  translatedLines: number;
  pendingLines: number;
  nextRunAt: string | null;
}

const status: SyncStatus = {
  running: false,
  lastRunAt: null,
  lastSuccessAt: null,
  lastError: null,
  importedPatches: 0,
  translatedLines: 0,
  pendingLines: 0,
  nextRunAt: null,
};

const DEADLOCK_API = "https://api.deadlock-api.com";
/** แปลครั้งละไม่เกินนี้ต่อรอบ (กันโดน Google จำกัด) ที่เหลือแปลต่อรอบหน้า */
const MAX_LINES_PER_RUN = 1500;
const TRANSLATE_BATCH = 200;

const log = (msg: string) => console.log(`[auto-sync] ${msg}`);

/* ------------------------------ ฮีโร่ / ไอเทม ------------------------------ */

interface ApiHero {
  id: number;
  class_name: string;
  name: string;
  hero_type?: string | null;
  complexity?: number;
  player_selectable?: boolean;
  disabled?: boolean;
  description?: { role?: string | null };
  images?: { icon_hero_card_webp?: string };
  colors?: { ui?: [number, number, number] };
}

interface ApiItem {
  class_name: string;
  name: string;
  item_slot_type?: string;
  item_tier?: number;
  cost?: number;
  shop_image_webp?: string;
  shopable?: boolean;
  disabled?: boolean;
}

const toHex = (rgb?: [number, number, number]) => (rgb ? `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}` : "#888888");

/** เพิ่มเฉพาะฮีโร่/ไอเทมที่ยังไม่มี (ไม่แก้ของเดิม) */
async function syncCatalog(): Promise<void> {
  const [heroRes, itemRes] = await Promise.all([
    fetch(`${DEADLOCK_API}/v1/assets/heroes?only_active=true`, { signal: AbortSignal.timeout(30_000) }),
    fetch(`${DEADLOCK_API}/v1/assets/items/by-type/upgrade`, { signal: AbortSignal.timeout(30_000) }),
  ]);
  if (!heroRes.ok || !itemRes.ok) throw new Error("ดึงฮีโร่/ไอเทมจาก Deadlock API ไม่สำเร็จ");
  const apiHeroes = (await heroRes.json()) as ApiHero[];
  const apiItems = (await itemRes.json()) as ApiItem[];

  const heroes = await prisma.hero.findMany({ select: { gameId: true, name: true, className: true } });
  const known = new Set(heroes.flatMap((h) => [`g${h.gameId}`, `n${h.name}`, `c${h.className}`]));
  const newHeroes = apiHeroes.filter(
    (h) => h.player_selectable !== false && !h.disabled && !known.has(`g${h.id}`) && !known.has(`n${h.name}`) && !known.has(`c${h.class_name}`),
  );
  for (const h of newHeroes) {
    await prisma.hero.create({
      data: {
        gameId: h.id,
        className: h.class_name,
        name: h.name,
        heroType: h.hero_type ?? null,
        complexity: h.complexity ?? 1,
        roleEn: h.description?.role?.slice(0, 200) ?? null,
        imageUrl: h.images?.icon_hero_card_webp ?? null,
        colorHex: toHex(h.colors?.ui),
      },
    });
  }

  const items = await prisma.item.findMany({ select: { name: true, className: true } });
  const knownItems = new Set(items.flatMap((i) => [`n${i.name}`, `c${i.className}`]));
  const slots: Record<string, "WEAPON" | "VITALITY" | "SPIRIT"> = { weapon: "WEAPON", vitality: "VITALITY", spirit: "SPIRIT" };
  const newItems = apiItems
    .map((i) => ({ ...i, className: i.class_name.replace(/^upgrade_/, "") }))
    .filter((i) => i.shopable && !i.disabled && i.item_slot_type && slots[i.item_slot_type] && !knownItems.has(`n${i.name}`) && !knownItems.has(`c${i.className}`));
  for (const i of newItems) {
    await prisma.item.create({
      data: {
        className: i.className,
        name: i.name,
        slot: slots[i.item_slot_type as string],
        tier: i.item_tier ?? 1,
        cost: i.cost ?? 0,
        imageUrl: i.shop_image_webp ?? null,
      },
    });
  }
  if (newHeroes.length || newItems.length) log(`เพิ่มฮีโร่ใหม่ ${newHeroes.length} ตัว, ไอเทมใหม่ ${newItems.length} ชิ้น`);
}

/* --------------------------------- แพตช์ --------------------------------- */

async function importNewPatches(): Promise<number> {
  const posts = await fetchPatchPostsSince(env.SYNC_SINCE);
  // กันซ้ำด้วยลิงก์ และด้วยชื่อแพตช์ (แพตช์ที่นำเข้าก่อนหน้าอาจเก็บลิงก์คนละรูปแบบ)
  const existing = await prisma.patch.findMany({
    where: { OR: [{ sourceUrl: { in: posts.map((p) => p.sourceUrl) } }, { title: { in: posts.map((p) => p.title), mode: "insensitive" } }] },
    select: { sourceUrl: true, title: true },
  });
  const haveUrl = new Set(existing.map((e) => e.sourceUrl));
  const haveTitle = new Set(existing.map((e) => e.title.toLowerCase()));
  const fresh = posts.filter((p) => !haveUrl.has(p.sourceUrl) && !haveTitle.has(p.title.toLowerCase()));
  if (fresh.length === 0) return 0;

  const [heroes, items] = await Promise.all([
    prisma.hero.findMany({ select: { id: true, name: true } }),
    prisma.item.findMany({ select: { id: true, name: true } }),
  ]);
  for (const post of fresh) {
    await prisma.patch.create({
      data: {
        title: post.title.slice(0, 150),
        publishedAt: post.publishedAt,
        sourceUrl: post.sourceUrl,
        status: "PUBLISHED", // ไม่มีคนมากดเผยแพร่ → ขึ้นเว็บทันที (บรรทัดที่ยังไม่แปลแสดงต้นฉบับไปก่อน)
        changes: { create: post.lines.map((line, index) => ({ ...parseLine(line, heroes, items), sortOrder: index })) },
      },
    });
    log(`นำเข้า "${post.title}" (${post.lines.length} บรรทัด)`);
  }
  return fresh.length;
}

/* --------------------------------- แปล --------------------------------- */

/** บรรทัดที่แปลไม่ผ่าน (เช่น ตัวเลขไม่ตรง) ข้ามไปก่อน จะได้ไม่ขวางบรรทัดอื่น — ลองใหม่เมื่อเปิด server ใหม่ */
const failedIds = new Set<number>();

async function translatePending(): Promise<number> {
  let done = 0;
  while (done < MAX_LINES_PER_RUN) {
    const pending = await prisma.change.findMany({
      where: { OR: [{ textTh: null }, { textTh: "" }], patch: { status: "PUBLISHED" }, id: { notIn: [...failedIds] } },
      // แพตช์ใหม่สุดก่อน คนอ่านแพตช์ล่าสุดมากที่สุด
      orderBy: [{ patch: { publishedAt: "desc" } }, { sortOrder: "asc" }],
      take: TRANSLATE_BATCH,
      select: { id: true, textEn: true },
    });
    if (pending.length === 0) break;

    const translated = await translateLines(pending.map((p) => p.textEn));
    let ok = 0;
    for (const [i, change] of pending.entries()) {
      const textTh = translated[i];
      if (!textTh) {
        failedIds.add(change.id);
        continue;
      }
      // ใส่เฉพาะบรรทัดที่ยังว่างอยู่ (เผื่อมีคนแปลเองระหว่างนั้น)
      const res = await prisma.change.updateMany({
        where: { id: change.id, OR: [{ textTh: null }, { textTh: "" }] },
        data: { textTh, machineTranslated: true },
      });
      ok += res.count;
    }
    done += ok;
    log(`แปลอัตโนมัติ ${ok}/${pending.length} บรรทัด`);
  }
  return done;
}

async function countPending(): Promise<number> {
  return prisma.change.count({ where: { OR: [{ textTh: null }, { textTh: "" }], patch: { status: "PUBLISHED" } } });
}

/* ------------------------------- ตัวควบคุม ------------------------------- */

/** รันครบทุกขั้น 1 รอบ (ถ้ากำลังรันอยู่จะไม่ซ้อน) */
export async function runAutoSync(): Promise<SyncStatus> {
  if (status.running) return getSyncStatus();
  status.running = true;
  status.lastRunAt = new Date().toISOString();
  const errors: string[] = [];
  try {
    // แต่ละขั้นพังได้โดยไม่ลากขั้นอื่น
    await syncCatalog().catch((e: unknown) => errors.push(`ฮีโร่/ไอเทม: ${(e as Error).message}`));
    status.importedPatches += await importNewPatches().catch((e: unknown) => (errors.push(`Steam: ${(e as Error).message}`), 0));
    status.translatedLines += await translatePending().catch((e: unknown) => (errors.push(`แปล: ${(e as Error).message}`), 0));
  } finally {
    status.pendingLines = await countPending().catch(() => status.pendingLines);
    status.lastError = errors.length ? errors.join(" | ") : null;
    if (!errors.length) status.lastSuccessAt = new Date().toISOString();
    status.running = false;
    if (errors.length) log(`มีปัญหา: ${status.lastError} (จะลองใหม่รอบหน้า)`);
  }
  return getSyncStatus();
}

export function getSyncStatus(): SyncStatus {
  return { ...status };
}

/** เริ่มทำงานอัตโนมัติ: รันครั้งแรกหลังเปิด server แล้วรันซ้ำทุก ๆ N นาที */
export function startAutoSync(): void {
  if (!env.AUTO_SYNC) {
    log("ปิดอยู่ (AUTO_SYNC=false)");
    return;
  }
  const intervalMs = env.SYNC_INTERVAL_MINUTES * 60_000;
  const schedule = (delay: number) => {
    status.nextRunAt = new Date(Date.now() + delay).toISOString();
    setTimeout(() => {
      void runAutoSync().finally(() => schedule(intervalMs));
    }, delay).unref();
  };
  log(`เปิดใช้งาน: ดึงแพตช์ตั้งแต่ ${env.SYNC_SINCE.toISOString().slice(0, 10)} และเช็กทุก ${env.SYNC_INTERVAL_MINUTES} นาที`);
  schedule(5_000);
}
