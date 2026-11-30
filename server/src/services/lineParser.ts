import type { ChangeCategory, ChangeType } from "../generated/prisma/client";

export interface NamedEntity {
  id: number;
  name: string;
}

export interface ParsedLine {
  textEn: string;
  category: ChangeCategory;
  changeType: ChangeType;
  heroId: number | null;
  itemId: number | null;
}

/**
 * วิเคราะห์บรรทัดแพตช์ภาษาอังกฤษ 1 บรรทัด
 * - ถ้าขึ้นต้นด้วยชื่อฮีโร่ "Kelvin: ..." → หมวด HERO และผูกกับฮีโร่
 * - ถ้าขึ้นต้นด้วยชื่อไอเทม "Healbane: ..." → หมวด ITEM และผูกกับไอเทม
 * - ประเภท (BUFF/NERF) เดาจากคำว่า increased/reduced (ดู guessType)
 */
export function parseLine(raw: string, heroes: NamedEntity[], items: NamedEntity[]): ParsedLine {
  const textEn = raw.trim();
  const head = textEn.replace(/^[-–•\s]+/, "").split(":")[0]?.trim().toLowerCase() ?? "";

  const hero = heroes.find((h) => h.name.toLowerCase() === head);
  const item = hero ? undefined : items.find((i) => i.name.toLowerCase() === head);

  return {
    textEn,
    category: hero ? "HERO" : item ? "ITEM" : "GENERAL",
    changeType: guessType(textEn),
    heroId: hero?.id ?? null,
    itemId: item?.id ?? null,
  };
}

/** ค่าที่ "ลดลงแล้วดีขึ้น" เช่น คูลดาวน์ลด = บัฟ */
const LOWER_IS_BETTER = /cooldown|cast time|cast delay|charge delay|charge time|delay|windup|wind-up|reload time|cost|penalty|time to spawn|spawn time|channel time/;

/**
 * เดาประเภทการเปลี่ยนแปลงจากถ้อยคำ (ระบบอัตโนมัติไม่มีคนมาติดป้ายให้แล้ว)
 * - increased/reduced → บัฟ/เนิร์ฟ (กลับด้านถ้าเป็นค่าที่ยิ่งน้อยยิ่งดี เช่น cooldown)
 * - เดาไม่ได้ → CHANGE (ปรับเปลี่ยน)
 */
export function guessType(text: string): ChangeType {
  const t = text.toLowerCase();
  if (/\bfix(ed|es)?\b|\bbug/.test(t)) return "FIX";
  if (/^[-\s]*(added|new)\b|: (added|new)\b/.test(t)) return "NEW";
  // ใช้ส่วนหลังชื่อฮีโร่/สกิล เพื่อไม่ให้ชื่อสกิลมีผลต่อการเดา
  const body = t.slice(t.lastIndexOf(" - ") >= 0 ? t.lastIndexOf(" - ") : t.indexOf(":") + 1);
  const up = /\b(increased|increase|increases|raised)\b/.test(body);
  const down = /\b(reduced|reduce|reduces|decreased|decrease|lowered)\b/.test(body);
  if (up === down) return "CHANGE";
  let better = LOWER_IS_BETTER.test(body) ? down : up;
  // "reduced from -25s Cooldown to -20s" = ค่าติดลบ (เช่น ลดคูลดาวน์) น้อยลง → ทิศกลับกัน
  if (/from -\d/.test(body)) better = !better;
  return better ? "BUFF" : "NERF";
}

/**
 * แปลงเนื้อหาประกาศจาก Steam News (BBCode) ให้เหลือเฉพาะบรรทัดการเปลี่ยนแปลง
 * บรรทัดที่นับคือบรรทัดที่ขึ้นต้นด้วย "-" หรือ "•" (ข้อความเล่าเรื่อง/รูปภาพจะถูกข้าม)
 */
export function bbcodeToLines(bbcode: string): string[] {
  return bbcode
    .replace(/\[\/(p|h\d|li|\*|list)\]|\[br\]|\[\*\]/gi, "\n")
    .replace(/\[img[^\]]*\][\s\S]*?\[\/img\]/gi, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\\\[/g, "[")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => /^[-–•]\s*\S/.test(s) && !/^[-–•]{3,}/.test(s))
    .map((s) => `- ${s.replace(/^[-–•]\s*/, "")}`);
}

/** แปลง HTML ของแพตช์ (จาก Steam) ให้เป็นรายการบรรทัดข้อความ */
export function htmlToLines(html: string): string[] {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h\d|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
