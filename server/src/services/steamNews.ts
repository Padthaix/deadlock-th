import { bbcodeToLines } from "./lineParser";

/**
 * ดึงประกาศของ Deadlock จาก Steam News (ISteamNews/GetNewsForApp ไม่ต้องใช้ API key)
 * ใช้เฉพาะ feed ประกาศทางการของ Valve (steam_community_announcements) ไม่เอาข่าวจากเว็บข่าวเกม
 */

export const DEADLOCK_APP_ID = 1422450;
const NEWS_URL = "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/";
const PAGE_SIZE = 100;

interface SteamNewsItem {
  gid: string;
  title: string;
  url: string;
  contents: string;
  feedname: string;
  date: number; // unix seconds
}

export interface SteamPatchPost {
  gid: string;
  title: string;
  publishedAt: Date;
  /** ลิงก์หน้าประกาศบน Steam */
  sourceUrl: string;
  lines: string[];
}

async function fetchPage(endDate?: number): Promise<SteamNewsItem[]> {
  const params = new URLSearchParams({
    appid: String(DEADLOCK_APP_ID),
    count: String(PAGE_SIZE),
    maxlength: "0", // เอาเนื้อหาเต็ม
    feeds: "steam_community_announcements",
    format: "json",
  });
  if (endDate) params.set("enddate", String(endDate));
  const res = await fetch(`${NEWS_URL}?${params}`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Steam News ตอบกลับ ${res.status}`);
  const data = (await res.json()) as { appnews?: { newsitems?: SteamNewsItem[] } };
  return data.appnews?.newsitems ?? [];
}

/**
 * ประกาศทั้งหมดตั้งแต่วันที่ `since` จนถึงล่าสุด ที่มีรายการเปลี่ยนแปลงอย่างน้อย 1 บรรทัด
 * (โพสต์โปรโมตฮีโร่/อีเวนต์ที่ไม่มีบรรทัดแพตช์จะถูกข้าม) เรียงจากเก่าไปใหม่
 */
export async function fetchPatchPostsSince(since: Date): Promise<SteamPatchPost[]> {
  const sinceSec = Math.floor(since.getTime() / 1000);
  const items = new Map<string, SteamNewsItem>();
  let endDate: number | undefined;

  // ไล่หน้าย้อนหลังไปเรื่อย ๆ จนเลยวันที่ since
  for (let page = 0; page < 20; page++) {
    const batch = await fetchPage(endDate);
    if (batch.length === 0) break;
    for (const item of batch) if (item.feedname === "steam_community_announcements") items.set(item.gid, item);
    const oldest = Math.min(...batch.map((b) => b.date));
    if (oldest < sinceSec || batch.length < PAGE_SIZE) break;
    endDate = oldest - 1;
  }

  return [...items.values()]
    .filter((item) => item.date >= sinceSec)
    .map((item) => ({
      gid: item.gid,
      title: item.title.trim(),
      publishedAt: new Date(item.date * 1000),
      // ลิงก์ของ Steam News ที่ redirect ไปหน้าประกาศจริง (gid ของ News API ไม่ใช่เลขเดียวกับหน้า store)
      sourceUrl: item.url,
      lines: bbcodeToLines(item.contents),
    }))
    .filter((post) => post.lines.length > 0)
    .sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime());
}
