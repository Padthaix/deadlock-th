import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { useHero, useHeroStats } from "../features/heroes/hooks";
import { FollowButton } from "../components/FollowButton";
import { HeroAvatar } from "../components/HeroAvatar";
import { DiffText } from "../components/DiffText";
import { TypeMark } from "../components/TypeMark";
import { ErrorAlert } from "../components/ErrorAlert";
import { EmptyState } from "../components/EmptyState";
import { ChangeListSkeleton } from "../components/Skeletons";
import { ApiError } from "../lib/api";
import { cleanLine, formatDate, formatNumber, formatPercent } from "../lib/format";
import { heroTypeLabel } from "../lib/labels";
import { useSettingsStore } from "../stores/useSettingsStore";
import type { HeroChange } from "../types/api";
import { NotFoundPage } from "./NotFoundPage";

const strip = (text: string, name: string) => (text.startsWith(`${name}:`) ? text.slice(name.length + 1).trim() : text);

/** Dynamic Detail Page: /heroes/:id — ประวัติการเปลี่ยนแปลงของฮีโร่ทุกแพตช์ */
export function HeroDetailPage() {
  const id = Number(useParams().id);
  const { data: hero, isLoading, isError, error, refetch } = useHero(id);
  const showOriginal = useSettingsStore((s) => s.showOriginal);

  const byPatch = useMemo(() => {
    const map = new Map<number, { patch: HeroChange["patch"]; changes: HeroChange[] }>();
    for (const c of hero?.changes ?? []) {
      const entry = map.get(c.patch.id) ?? { patch: c.patch, changes: [] };
      entry.changes.push(c);
      map.set(c.patch.id, entry);
    }
    return [...map.values()];
  }, [hero]);

  if (!Number.isInteger(id) || id <= 0 || (error instanceof ApiError && error.status === 404)) {
    return <NotFoundPage message="ไม่พบฮีโร่นี้" />;
  }
  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="skeleton size-28 rounded-full" />
        <div className="skeleton h-10 w-48" />
        <ChangeListSkeleton />
      </div>
    );
  }
  if (isError || !hero) return <ErrorAlert error={error} onRetry={() => void refetch()} />;

  return (
    <div>
      <Link to="/heroes" className="text-sm text-base-content/60 hover:text-base-content">
        ฮีโร่ทั้งหมด
      </Link>
      <header className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
        <HeroAvatar name={hero.name} imageUrl={hero.imageUrl} colorHex={hero.colorHex} size="xl" />
        <div className="flex-1">
          <h1 className="display">{hero.name}</h1>
          <p className="mt-1 text-base-content/70">
            {hero.heroType ? (heroTypeLabel[hero.heroType] ?? hero.heroType) : "ฮีโร่"}, ความยาก {hero.complexity} จาก 4
          </p>
          {hero.roleEn && (
            <p lang="en" className="mt-1 font-serif text-lg italic text-base-content/80">
              “{hero.roleEn}”
            </p>
          )}
        </div>
        <FollowButton heroId={hero.id} heroName={hero.name} />
      </header>

      <HeroStats heroId={hero.id} />

      <section className="mt-12" aria-labelledby="history-title">
        <h2 id="history-title" className="text-2xl">
          โดนปรับอะไรมาบ้าง
        </h2>
        {byPatch.length === 0 ? (
          <div className="mt-4">
            <EmptyState title={`ยังไม่มีแพตช์ที่ปรับ ${hero.name} ในฐานข้อมูล`} />
          </div>
        ) : (
          byPatch.map(({ patch, changes }) => (
            <article key={patch.id} className="mt-8 grid gap-x-8 sm:grid-cols-[9rem_1fr]">
              <div>
                <p className="font-medium">{formatDate(patch.publishedAt)}</p>
                <Link to={`/patches/${patch.id}`} className="text-link text-sm" lang="en">
                  {patch.title}
                </Link>
              </div>
              <ul className="divide-y divide-base-content/10">
                {changes.map((c) => (
                  <li key={c.id} className="grid grid-cols-[1.25rem_1fr] gap-x-3 py-3">
                    <span className="pt-0.5">
                      <TypeMark type={c.changeType} />
                    </span>
                    <div>
                      <p className="measure">{c.textTh ? <DiffText text={strip(c.textTh, hero.name)} type={c.changeType} /> : strip(cleanLine(c.textEn), hero.name)}</p>
                      {c.textTh && showOriginal && (
                        <p lang="en" className="measure mt-1 text-sm text-base-content/55">
                          {strip(cleanLine(c.textEn), hero.name)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

/** สถิติจาก Deadlock API (ข้อมูลภายนอก) ถ้าเชื่อมต่อไม่ได้ก็แค่แจ้ง ไม่ทำให้หน้าพัง */
function HeroStats({ heroId }: { heroId: number }) {
  const { data, isLoading, isError } = useHeroStats(heroId);
  const s = data?.stats;
  return (
    <dl className="mt-10 grid max-w-2xl grid-cols-3 gap-6 border-y border-base-content/10 py-5">
      <Stat label="อัตราชนะ" value={s ? formatPercent(s.winRate) : undefined} loading={isLoading} />
      <Stat label="อัตราการเลือก" value={s ? formatPercent(s.pickRate) : undefined} loading={isLoading} />
      <Stat label="แมตช์ที่นำมาคิด" value={s ? formatNumber(s.matches) : undefined} loading={isLoading} />
      <p className="col-span-3 -mt-2 text-xs text-base-content/50">
        {isError ? "ตอนนี้ดึงสถิติจาก Deadlock API ไม่ได้" : "สถิติรวมทุกแรงก์จาก deadlock-api.com"}
      </p>
    </dl>
  );
}

function Stat({ label, value, loading }: { label: string; value?: string; loading: boolean }) {
  return (
    <div>
      <dt className="text-sm text-base-content/60">{label}</dt>
      <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums sm:text-3xl">
        {loading ? <span className="skeleton inline-block h-7 w-20" /> : (value ?? "—")}
      </dd>
    </div>
  );
}
