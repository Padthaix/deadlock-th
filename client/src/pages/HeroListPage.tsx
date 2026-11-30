import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useHeroes } from "../features/heroes/hooks";
import { useFollowStore } from "../stores/useFollowStore";
import { FollowButton } from "../components/FollowButton";
import { ErrorAlert } from "../components/ErrorAlert";
import { EmptyState } from "../components/EmptyState";
import { HeroAvatar } from "../components/HeroAvatar";
import { HeroGridSkeleton } from "../components/Skeletons";
import { heroTypeLabel } from "../lib/labels";

export function HeroListPage() {
  const { data, isLoading, isError, error, refetch } = useHeroes();
  const followed = useFollowStore((s) => s.followedHeroIds);
  const clearFollows = useFollowStore((s) => s.clearFollows);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");

  const types = useMemo(() => [...new Set((data ?? []).map((h) => h.heroType).filter((t): t is string => Boolean(t)))].sort(), [data]);
  const heroes = useMemo(
    () => (data ?? []).filter((h) => h.name.toLowerCase().includes(query.trim().toLowerCase()) && (type === "all" || h.heroType === type)),
    [data, query, type],
  );
  const followedNames = (data ?? []).filter((h) => followed.includes(h.id)).map((h) => h.name);

  return (
    <div>
      <h1 className="text-4xl">ฮีโร่</h1>
      <p className="measure mt-2 text-base-content/70">
        กดดาวที่ฮีโร่ที่คุณเล่น แล้วเว็บจะไฮไลต์ให้ในทุกแพตช์ (จำไว้ในเครื่องนี้)
      </p>
      {followedNames.length > 0 && (
        <p className="mt-3 text-sm">
          <span className="text-primary">★ ติดตาม {followedNames.length} ตัว:</span> {followedNames.join(", ")}
          <button type="button" className="ml-3 text-base-content/60 underline hover:text-base-content" onClick={clearFollows}>
            เลิกติดตามทั้งหมด
          </button>
        </p>
      )}

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="sm:w-72">
          <label htmlFor="hero-search" className="text-sm text-base-content/70">
            ค้นหาชื่อ
          </label>
          <input id="hero-search" type="search" className="input mt-1 w-full" placeholder="เช่น Haze" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div role="radiogroup" aria-label="สายฮีโร่" className="flex flex-wrap gap-x-4 gap-y-2 pb-2">
          {["all", ...types].map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={`text-sm underline-offset-[0.5em] decoration-2 ${type === t ? "underline decoration-primary" : "text-base-content/60 hover:text-base-content"}`}
            >
              {t === "all" ? "ทุกสาย" : (heroTypeLabel[t] ?? t)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <HeroGridSkeleton />
        ) : isError ? (
          <ErrorAlert error={error} onRetry={() => void refetch()} />
        ) : heroes.length === 0 ? (
          <EmptyState title={`ไม่มีฮีโร่ชื่อ “${query}”`} />
        ) : (
          <ul className="grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 md:grid-cols-6">
            {heroes.map((h) => (
              <li key={h.id} className="relative">
                <Link to={`/heroes/${h.id}`} className="group flex flex-col items-center text-center">
                  <span className="transition group-hover:scale-105">
                    <HeroAvatar name={h.name} imageUrl={h.imageUrl} colorHex={h.colorHex} size="lg" />
                  </span>
                  <span className="mt-2 font-medium group-hover:text-primary">{h.name}</span>
                  <span className="text-xs text-base-content/55">{h.heroType ? (heroTypeLabel[h.heroType] ?? h.heroType) : ""}</span>
                  {h.changeCount > 0 && (
                    <span className="mt-0.5 text-xs tabular-nums">
                      {h.buffs > 0 && <span className="text-success">▲{h.buffs}</span>}
                      {h.nerfs > 0 && <span className="ml-1.5 text-error">▼{h.nerfs}</span>}
                    </span>
                  )}
                </Link>
                <span className="absolute left-1/2 top-0 translate-x-6">
                  <FollowButton heroId={h.id} heroName={h.name} compact />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
