import { changeTypeLabel } from "../lib/labels";
import type { ChangeType } from "../types/api";

const glyph: Record<ChangeType, string> = {
  BUFF: "▲",
  NERF: "▼",
  CHANGE: "◆",
  FIX: "✱",
  NEW: "✚",
};

const color: Record<ChangeType, string> = {
  BUFF: "text-success",
  NERF: "text-error",
  CHANGE: "text-base-content/50",
  FIX: "text-warning",
  NEW: "text-primary",
};

/** สัญลักษณ์ประเภทการเปลี่ยนแปลง (มีป้ายสำหรับ screen reader) */
export function TypeMark({ type, withLabel = false }: { type: ChangeType; withLabel?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 ${color[type]}`} title={changeTypeLabel[type]}>
      <span aria-hidden className="text-[0.8em] leading-none">
        {glyph[type]}
      </span>
      {withLabel ? <span className="text-sm">{changeTypeLabel[type]}</span> : <span className="sr-only">{changeTypeLabel[type]}</span>}
    </span>
  );
}
