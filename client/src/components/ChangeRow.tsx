import { useState } from "react";
import { Link } from "react-router";
import { cleanLine } from "../lib/format";
import { useSettingsStore } from "../stores/useSettingsStore";
import type { Change } from "../types/api";
import { DiffText } from "./DiffText";
import { HeroAvatar } from "./HeroAvatar";
import { SuggestForm } from "./SuggestForm";
import { TypeMark } from "./TypeMark";

/** ตัดชื่อฮีโร่/ไอเทมที่ซ้ำกับหัวข้อกลุ่มออก เช่น "Warden: Last Stand - ..." → "Last Stand - ..." */
function stripSubject(text: string, subject?: string): string {
  if (!subject) return text;
  const prefix = `${subject}:`;
  return text.startsWith(prefix) ? text.slice(prefix.length).trim() : text;
}

interface Props {
  change: Change;
  /** แสดงรูป/ชื่อฮีโร่ในบรรทัด (ใช้ในหน้าที่ไม่ได้จัดกลุ่มตามฮีโร่) */
  showSubject?: boolean;
  highlight?: boolean;
}

/** บรรทัดการเปลี่ยนแปลง 1 บรรทัด แบบบันทึกเรียงลงมา ไม่ใช่การ์ด */
export function ChangeRow({ change, showSubject = false, highlight = false }: Props) {
  const showOriginal = useSettingsStore((s) => s.showOriginal);
  const [suggesting, setSuggesting] = useState(false);
  const subject = change.hero?.name ?? change.item?.name;
  const hasThai = Boolean(change.textTh?.trim());
  const thai = stripSubject(change.textTh ?? "", subject);
  const en = stripSubject(cleanLine(change.textEn), subject);

  return (
    <li className={`grid grid-cols-[1.25rem_1fr] gap-x-3 py-3 ${highlight ? "-mx-3 rounded-box bg-primary/10 px-3" : ""}`}>
      <span className="pt-0.5">
        <TypeMark type={change.changeType} />
      </span>
      <div className="min-w-0">
        {showSubject && change.hero && (
          <Link to={`/heroes/${change.hero.id}`} className="mb-1 inline-flex items-center gap-2 font-medium hover:underline">
            <HeroAvatar name={change.hero.name} imageUrl={change.hero.imageUrl} colorHex={change.hero.colorHex} size="xs" />
            {change.hero.name}
          </Link>
        )}
        <p className="measure">
          {hasThai ? <DiffText text={thai} type={change.changeType} /> : <span lang="en">{en}</span>}
          {!hasThai && <span className="ml-2 text-sm text-warning">(ยังไม่มีคำแปล)</span>}
        {hasThai && change.machineTranslated && (
          <span className="ml-2 text-xs text-base-content/45" title="แปลโดยระบบอัตโนมัติ อาจมีคำที่ไม่ตรงศัพท์เกม เปิด 'ต้นฉบับอังกฤษ' ที่แถบบนเพื่อเทียบได้">
            แปลอัตโนมัติ
          </span>
        )}
        </p>
        {hasThai && showOriginal && (
          <p lang="en" className="measure mt-1 text-sm text-base-content/55">
            {en}
          </p>
        )}
        {suggesting ? (
          <SuggestForm change={change} onDone={() => setSuggesting(false)} />
        ) : (
          <button type="button" className="mt-1 text-xs text-base-content/45 hover:text-primary" onClick={() => setSuggesting(true)}>
            {hasThai ? "เสนอคำแปลที่ดีกว่า" : "เสนอคำแปล"}
          </button>
        )}
      </div>
    </li>
  );
}
