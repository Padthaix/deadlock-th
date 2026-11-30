import { Link } from "react-router";
import { BalanceBar } from "./BalanceBar";
import type { PatchSummary } from "../types/api";

const monthFmt = new Intl.DateTimeFormat("th-TH", { month: "short", year: "2-digit" });

/** แพตช์ 1 รายการในหน้ารวม: วันที่ใหญ่ทางซ้าย เนื้อหาทางขวา */
export function PatchRow({ patch }: { patch: PatchSummary }) {
  const d = new Date(patch.publishedAt);
  const untranslated = patch.stats.total - patch.stats.translated;
  return (
    <li>
      <Link to={`/patches/${patch.id}`} className="group grid grid-cols-[4rem_1fr] gap-x-5 border-b border-base-content/10 py-6 sm:grid-cols-[5rem_1fr]">
        <div className="text-right leading-none">
          <span className="block font-serif text-4xl font-bold sm:text-5xl">{d.getDate()}</span>
          <span className="mt-1 block text-sm text-base-content/60">{monthFmt.format(d)}</span>
        </div>
        <div className="min-w-0">
          <h3 className="text-xl group-hover:text-primary sm:text-2xl">{patch.title}</h3>
          {patch.summaryTh && <p className="measure mt-1 text-base-content/75">{patch.summaryTh}</p>}
          <BalanceBar className="mt-3 max-w-md" buffs={patch.stats.buffs} nerfs={patch.stats.nerfs} total={patch.stats.total} />
          <p className="mt-1 text-sm text-base-content/50">
            {untranslated > 0 ? <span className="text-warning">รอแปลอีก {untranslated} บรรทัด</span> : "แปลครบทุกบรรทัด"}
            {patch.status === "DRAFT" && <span className="ml-3 text-warning">ฉบับร่าง</span>}
          </p>
        </div>
      </Link>
    </li>
  );
}
