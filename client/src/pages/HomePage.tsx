import { useMemo } from "react";
import { Link } from "react-router";
import { useOverview, usePatch, usePatches } from "../features/patches/hooks";
import { useFollowStore } from "../stores/useFollowStore";
import { BalanceBar } from "../components/BalanceBar";
import { ChangeRow } from "../components/ChangeRow";
import { ErrorAlert } from "../components/ErrorAlert";
import { HeroAvatar } from "../components/HeroAvatar";
import { PatchRow } from "../components/PatchRow";
import { ChangeListSkeleton, PatchListSkeleton } from "../components/Skeletons";
import { formatNumber } from "../lib/format";
import type { Change, HeroRef } from "../types/api";

const longDate = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long" });
const yearFmt = new Intl.DateTimeFormat("th-TH", { year: "numeric" });

export function HomePage() {
  const patches = usePatches({ status: "PUBLISHED" });
  const latestSummary = patches.data?.[0];
  const latest = usePatch(latestSummary?.id ?? 0);
  const overview = useOverview();

  return (
    <div className="space-y-16">
      <p className="measure text-base-content/70">
        แพตช์โน้ต Deadlock แปลไทยทีละบรรทัดโดยชุมชนผู้เล่น
        {overview.data && ` ตอนนี้แปลไปแล้ว ${formatNumber(overview.data.translated)} บรรทัดจาก ${formatNumber(overview.data.patches)} แพตช์`}
      </p>

      {patches.isError ? (
        <ErrorAlert error={patches.error} onRetry={() => void patches.refetch()} />
      ) : !latestSummary ? (
        patches.isLoading ? (
          <div className="space-y-4">
            <div className="skeleton h-16 w-2/3" />
            <div className="skeleton h-5 w-1/2" />
          </div>
        ) : (
          <p>ยังไม่มีแพตช์ที่เผยแพร่ ไปที่หน้าทีมแปลเพื่อเพิ่มแพตช์แรก</p>
        )
      ) : (
        <section aria-labelledby="latest-title" className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <div>
            <p className="text-base-content/60">แพตช์ล่าสุด {yearFmt.format(new Date(latestSummary.publishedAt))}</p>
            <h1 id="latest-title" className="display mt-1">
              {longDate.format(new Date(latestSummary.publishedAt))}
            </h1>
            <p className="mt-2 text-lg text-base-content/70" lang="en">
              {latestSummary.title}
            </p>
            {latestSummary.summaryTh && <p className="measure mt-6 text-xl leading-relaxed">{latestSummary.summaryTh}</p>}
            <BalanceBar className="mt-6 max-w-lg" buffs={latestSummary.stats.buffs} nerfs={latestSummary.stats.nerfs} total={latestSummary.stats.total} />
            <Link to={`/patches/${latestSummary.id}`} className="btn btn-primary mt-8">
              อ่านแพตช์นี้ทั้ง {latestSummary.stats.total} บรรทัด
            </Link>
          </div>
          <AffectedHeroes changes={latest.data?.changes} loading={latest.isLoading} />
        </section>
      )}

      <FollowedSection changes={latest.data?.changes} loading={latest.isLoading} patchTitle={latestSummary?.title} />

      {patches.data && patches.data.length > 1 && (
        <section aria-labelledby="older-title">
          <h2 id="older-title" className="text-2xl">
            แพตช์ก่อนหน้า
          </h2>
          <ul className="mt-2">
            {patches.data.slice(1, 6).map((p) => (
              <PatchRow key={p.id} patch={p} />
            ))}
          </ul>
          <Link to="/patches" className="text-link mt-4 inline-block">
            ดูแพตช์ทั้งหมด
          </Link>
        </section>
      )}
      {patches.isLoading && <PatchListSkeleton count={2} />}
    </div>
  );
}

interface HeroTally {
  hero: HeroRef;
  buffs: number;
  nerfs: number;
  other: number;
}

/** รายชื่อฮีโร่ที่โดนปรับในแพตช์ล่าสุด เรียงตามจำนวนบรรทัด */
function AffectedHeroes({ changes, loading }: { changes?: Change[]; loading: boolean }) {
  const tallies = useMemo(() => {
    const map = new Map<number, HeroTally>();
    for (const c of changes ?? []) {
      if (!c.hero) continue;
      const t = map.get(c.hero.id) ?? { hero: c.hero, buffs: 0, nerfs: 0, other: 0 };
      if (c.changeType === "BUFF") t.buffs++;
      else if (c.changeType === "NERF") t.nerfs++;
      else t.other++;
      map.set(c.hero.id, t);
    }
    return [...map.values()].sort((a, b) => b.buffs + b.nerfs + b.other - (a.buffs + a.nerfs + a.other));
  }, [changes]);

  return (
    <aside aria-label="ฮีโร่ที่โดนปรับในแพตช์นี้" className="lg:border-l lg:border-base-content/10 lg:pl-8">
      <h2 className="text-lg">ฮีโร่ที่โดนปรับ</h2>
      {loading ? (
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-10 w-full" />
          ))}
        </div>
      ) : tallies.length === 0 ? (
        <p className="mt-3 text-base-content/60">แพตช์นี้ปรับแต่ระบบ ไม่ได้แตะฮีโร่ตัวไหน</p>
      ) : (
        <ul className="mt-3">
          {tallies.map((t) => (
            <li key={t.hero.id}>
              <Link to={`/heroes/${t.hero.id}`} className="flex items-center gap-3 py-2 hover:text-primary">
                <HeroAvatar name={t.hero.name} imageUrl={t.hero.imageUrl} colorHex={t.hero.colorHex} size="sm" />
                <span className="flex-1 font-medium">{t.hero.name}</span>
                <span className="text-sm tabular-nums">
                  {t.buffs > 0 && <span className="text-success">▲{t.buffs}</span>}
                  {t.nerfs > 0 && <span className="ml-2 text-error">▼{t.nerfs}</span>}
                  {t.other > 0 && <span className="ml-2 text-base-content/50">◆{t.other}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** ใช้ followedHeroIds (Zustand) กรองบรรทัดจากแพตช์ล่าสุด (TanStack Query) */
function FollowedSection({ changes, loading, patchTitle }: { changes?: Change[]; loading: boolean; patchTitle?: string }) {
  const followed = useFollowStore((s) => s.followedHeroIds);

  if (followed.length === 0) {
    return (
      <section className="border-y border-base-content/10 py-6">
        <h2 className="text-xl">ติดตามฮีโร่ที่คุณเล่น</h2>
        <p className="measure mt-1 text-base-content/70">
          กดดาวที่ฮีโร่ แล้วหน้านี้จะสรุปให้ว่าแพตช์ล่าสุดเปลี่ยนอะไรกับตัวที่คุณเล่นบ้าง
        </p>
        <Link to="/heroes" className="text-link mt-3 inline-block">
          เลือกฮีโร่ที่ติดตาม
        </Link>
      </section>
    );
  }

  const mine = (changes ?? []).filter((c) => c.heroId !== null && followed.includes(c.heroId));
  return (
    <section aria-labelledby="mine-title">
      <h2 id="mine-title" className="text-2xl">
        ฮีโร่ของคุณในแพตช์ล่าสุด
      </h2>
      {patchTitle && (
        <p className="text-sm text-base-content/60" lang="en">
          {patchTitle}
        </p>
      )}
      {loading ? (
        <ChangeListSkeleton rows={3} />
      ) : mine.length > 0 ? (
        <ul className="mt-2 divide-y divide-base-content/10">
          {mine.map((c) => (
            <ChangeRow key={c.id} change={c} showSubject />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-base-content/70">แพตช์ล่าสุดไม่ได้แตะฮีโร่ที่คุณติดตาม ใช้ต่อได้ตามเดิม</p>
      )}
    </section>
  );
}
