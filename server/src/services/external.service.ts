import { HttpError } from "../utils/httpError";

/**
 * เรียก Deadlock API ของชุมชน (สถิติฮีโร่) — แพตช์ดึงจาก Steam News โดยตรงใน steamNews.ts
 * เก็บผลไว้ในหน่วยความจำชั่วคราว (cache) เพื่อไม่ยิง API ภายนอกถี่เกินไป
 *
 * หมายเหตุ: Steam Web API ไม่เปิดจำนวนผู้เล่นออนไลน์ของ Deadlock
 * (GetNumberOfCurrentPlayers ตอบ 404 result 42) จึงไม่ได้แสดงตัวเลขนี้แล้ว
 */

const DEADLOCK_API = "https://api.deadlock-api.com";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}
const cache = new Map<string, CacheEntry<unknown>>();

async function cachedFetchJson<T>(url: string, ttlMs: number): Promise<T> {
  const hit = cache.get(url) as CacheEntry<T> | undefined;
  if (hit && hit.expiresAt > Date.now()) return hit.value;

  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw new HttpError(502, "ไม่สามารถเชื่อมต่อ API ภายนอกได้");
  }
  if (!res.ok) throw new HttpError(502, `API ภายนอกตอบกลับ ${res.status}`);
  const value = (await res.json()) as T;
  cache.set(url, { value, expiresAt: Date.now() + ttlMs });
  return value;
}


interface HeroStatRow {
  hero_id: number;
  wins: number;
  losses: number;
  matches: number;
}

export interface HeroStats {
  winRate: number;
  pickRate: number;
  matches: number;
}

/** อัตราชนะ / อัตราการเลือก ของฮีโร่ (ข้อมูลรวมจาก Deadlock API) */
export async function getHeroStats(gameHeroId: number): Promise<HeroStats | null> {
  const rows = await cachedFetchJson<HeroStatRow[]>(`${DEADLOCK_API}/v1/analytics/hero-stats`, 30 * 60_000);
  const row = rows.find((r) => r.hero_id === gameHeroId);
  if (!row || row.matches === 0) return null;
  const totalPicks = rows.reduce((sum, r) => sum + r.matches, 0);
  return {
    winRate: row.wins / (row.wins + row.losses),
    // 12 ฮีโร่ต่อแมตช์ → pick rate = matches ของฮีโร่ ÷ (จำนวนแมตช์ทั้งหมด)
    pickRate: (row.matches / totalPicks) * 12,
    matches: row.matches,
  };
}
