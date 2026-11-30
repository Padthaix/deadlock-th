import type { ReactNode } from "react";
import type { ChangeType } from "../types/api";

/**
 * แสดงตัวเลขก่อน/หลังในบรรทัดแพตช์ให้อ่านง่าย
 * "ลดจาก 70 เหลือ 65"  →  ~~70~~ 65   (ตัวเลขใหม่ใส่สีตามประเภทบัฟ/เนิร์ฟ)
 * รองรับทั้งคำแปลไทย (จาก … เป็น/เหลือ …) และต้นฉบับอังกฤษ (from … to …)
 */
const VALUE = String.raw`[+\-−]?\d[\d.,]*\s*(?:%|วิ|ม\.|เท่า|s|m|x)?`;
const PATTERN = new RegExp(
  String.raw`(จาก|from)\s*(${VALUE})\s*(เป็น|เหลือ|to)\s*(${VALUE})`,
  "gi",
);

function toneOf(type: ChangeType): "tone-buff" | "tone-nerf" | "tone-neutral" {
  if (type === "BUFF") return "tone-buff";
  if (type === "NERF") return "tone-nerf";
  return "tone-neutral";
}

export function DiffText({ text, type }: { text: string; type: ChangeType }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(PATTERN)) {
    const [whole, , from, , to] = m;
    const start = m.index ?? 0;
    const before = text.slice(last, start);
    // ตัดคำว่า "จาก/from" ออกแล้วเหลือช่องว่างหนึ่งช่องก่อนตัวเลขเดิม
    parts.push(before.endsWith(" ") || before === "" ? before : `${before} `);
    parts.push(
      <span key={start} className="whitespace-nowrap">
        <span className="diff-old" aria-label={`เดิม ${from.trim()}`}>
          {from.trim()}
        </span>
        <span aria-hidden className="mx-1 opacity-50">
          ⟶
        </span>
        <span className="diff-new">{to.trim()}</span>
      </span>,
    );
    last = start + whole.length;
  }
  parts.push(text.slice(last));
  return <span className={toneOf(type)}>{parts}</span>;
}
