/** แถบสัดส่วนบัฟ/เนิร์ฟของแพตช์ (ส่วนที่เหลือคือปรับ/แก้บั๊ก) */
export function BalanceBar({ buffs, nerfs, total, className = "" }: { buffs: number; nerfs: number; total: number; className?: string }) {
  if (total === 0) return null;
  const b = (buffs / total) * 100;
  const n = (nerfs / total) * 100;
  return (
    <div className={className}>
      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-base-content/10" role="img" aria-label={`บัฟ ${buffs} เนิร์ฟ ${nerfs} จาก ${total} บรรทัด`}>
        <span className="bg-success" style={{ width: `${b}%` }} />
        <span className="bg-error" style={{ width: `${n}%` }} />
      </div>
      <p className="mt-1.5 text-sm text-base-content/70">
        <span className="text-success">▲ บัฟ {buffs}</span>
        <span className="mx-3 text-error">▼ เนิร์ฟ {nerfs}</span>
        <span>ปรับอื่น ๆ {total - buffs - nerfs}</span>
      </p>
    </div>
  );
}
