import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { usePatch } from "../features/patches/hooks";
import { useFollowStore } from "../stores/useFollowStore";
import { BalanceBar } from "../components/BalanceBar";
import { ChangeRow } from "../components/ChangeRow";
import { ErrorAlert } from "../components/ErrorAlert";
import { EmptyState } from "../components/EmptyState";
import { HeroAvatar } from "../components/HeroAvatar";
import { ChangeListSkeleton } from "../components/Skeletons";
import { ApiError } from "../lib/api";
import { formatDate } from "../lib/format";
import type { Change, HeroRef } from "../types/api";
import { NotFoundPage } from "./NotFoundPage";

type Filter = "ALL" | "BUFF" | "NERF" | "MINE";

const filters: { key: Filter; label: string }[] = [
  { key: "ALL", label: "ทั้งหมด" },
  { key: "BUFF", label: "▲ บัฟ" },
  { key: "NERF", label: "▼ เนิร์ฟ" },
  { key: "MINE", label: "★ ฮีโร่ที่ติดตาม" },
];

/** Dynamic Detail Page: /patches/:id */
export function PatchDetailPage() {
  const id = Number(useParams().id);
  const { data: patch, isLoading, isError, error, refetch } = usePatch(id);
  const followed = useFollowStore((s) => s.followedHeroIds);
  // ตัวกรองเป็น UI state เฉพาะหน้านี้ ใช้ useState พอ
  const [filter, setFilter] = useState<Filter>("ALL");

  const filtered = useMemo(() => {
    if (!patch) return [];
    return patch.changes.filter((c) => {
      if (filter === "BUFF" || filter === "NERF") return c.changeType === filter;
      if (filter === "MINE") return c.heroId !== null && followed.includes(c.heroId);
      return true;
    });
  }, [patch, filter, followed]);

  const groups = useMemo(() => groupChanges(filtered), [filtered]);
  const roster = useMemo(() => groups.filter((g) => g.hero).map((g) => g.hero as HeroRef), [groups]);

  if (!Number.isInteger(id) || id <= 0 || (error instanceof ApiError && error.status === 404)) {
    return <NotFoundPage message="ไม่พบแพตช์นี้ อาจถูกลบไปแล้ว" />;
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-12 w-2/3" />
        <div className="skeleton h-5 w-1/2" />
        <ChangeListSkeleton />
      </div>
    );
  }
  if (isError || !patch) return <ErrorAlert error={error} onRetry={() => void refetch()} />;

  return (
    <div>
      <Link to="/patches" className="text-sm text-base-content/60 hover:text-base-content">
        แพตช์ทั้งหมด
      </Link>
      <header className="mt-4 max-w-3xl">
        <p className="text-base-content/60">
          {formatDate(patch.publishedAt)}
          {patch.status === "DRAFT" && <span className="ml-3 text-warning">ฉบับร่าง ยังไม่เผยแพร่</span>}
        </p>
        <h1 className="mt-1 text-4xl sm:text-5xl" lang="en">
          {patch.title}
        </h1>
        {patch.summaryTh && <p className="measure mt-4 text-lg leading-relaxed">{patch.summaryTh}</p>}
        <BalanceBar className="mt-5 max-w-lg" buffs={patch.stats.buffs} nerfs={patch.stats.nerfs} total={patch.stats.total} />
        <p className="mt-3 text-sm text-base-content/60">
          {patch.sourceUrl && (
            <a href={patch.sourceUrl} target="_blank" rel="noreferrer" className="text-link mr-5">
              อ่านต้นฉบับบน Steam
            </a>
          )}
          <Link to={`/manage/patches/${patch.id}`} className="text-link">
            ช่วยแก้คำแปล
          </Link>
        </p>
      </header>

      <div className="mt-10 max-w-3xl">
          <div role="radiogroup" aria-label="กรองรายการ" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-base-content/10 pb-3">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                role="radio"
                aria-checked={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={`text-sm underline-offset-[0.5em] decoration-2 ${filter === f.key ? "text-base-content underline decoration-primary" : "text-base-content/60 hover:text-base-content"}`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {roster.length > 1 && (
            <nav aria-label="ข้ามไปที่ฮีโร่" className="mt-4 flex flex-wrap gap-2">
              {roster.map((h) => (
                <a key={h.id} href={`#hero-${h.id}`} title={h.name} className="rounded-full transition hover:scale-110">
                  <HeroAvatar name={h.name} imageUrl={h.imageUrl} colorHex={h.colorHex} size="sm" />
                </a>
              ))}
            </nav>
          )}

          {filter === "MINE" && followed.length === 0 ? (
            <div className="mt-6">
              <EmptyState title="ยังไม่ได้ติดตามฮีโร่ตัวไหน">
                <Link to="/heroes" className="text-link">
                  เลือกฮีโร่ที่ติดตาม
                </Link>
              </EmptyState>
            </div>
          ) : filtered.length === 0 ? (
            <div className="mt-6">
              <EmptyState title="ไม่มีบรรทัดที่ตรงกับตัวกรองนี้" />
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.key} id={g.hero ? `hero-${g.hero.id}` : undefined} className="mt-8 scroll-mt-6">
                <h2 className="flex items-center gap-3 text-xl">
                  {g.hero && <HeroAvatar name={g.hero.name} imageUrl={g.hero.imageUrl} colorHex={g.hero.colorHex} size="sm" />}
                  {g.hero ? (
                    <Link to={`/heroes/${g.hero.id}`} className="hover:underline">
                      {g.title}
                    </Link>
                  ) : (
                    g.title
                  )}
                  {g.hero && followed.includes(g.hero.id) && <span className="text-sm text-primary">★ ติดตามอยู่</span>}
                </h2>
                <ul className="mt-1 divide-y divide-base-content/10">
                  {g.items.map((c) => (
                    <ChangeRow key={c.id} change={c} />
                  ))}
                </ul>
              </section>
            ))
          )}
      </div>
    </div>
  );
}

interface Group {
  key: string;
  title: string;
  hero?: HeroRef;
  items: Change[];
}

/** จัดกลุ่ม: ระบบทั่วไป → ไอเทม → ฮีโร่ (แยกตามชื่อ เรียงตามตัวอักษร) */
function groupChanges(changes: Change[]): Group[] {
  const groups: Group[] = [];
  const general = changes.filter((c) => c.category === "GENERAL");
  if (general.length) groups.push({ key: "GENERAL", title: "ระบบและแมพ", items: general });
  const items = changes.filter((c) => c.category === "ITEM");
  if (items.length) groups.push({ key: "ITEM", title: "ไอเทม", items });

  const byHero = new Map<number, Group>();
  const noHero: Change[] = [];
  for (const c of changes.filter((x) => x.category === "HERO")) {
    if (!c.hero) {
      noHero.push(c);
      continue;
    }
    const g = byHero.get(c.hero.id) ?? { key: `hero-${c.hero.id}`, title: c.hero.name, hero: c.hero, items: [] };
    g.items.push(c);
    byHero.set(c.hero.id, g);
  }
  groups.push(...[...byHero.values()].sort((a, b) => a.title.localeCompare(b.title)));
  if (noHero.length) groups.push({ key: "HERO-other", title: "ฮีโร่อื่น ๆ", items: noHero });
  return groups;
}
