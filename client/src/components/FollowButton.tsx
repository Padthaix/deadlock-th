import { useFollowStore } from "../stores/useFollowStore";

/** ปุ่มติดตามฮีโร่ (Client State ใน Zustand) */
export function FollowButton({ heroId, heroName, compact = false }: { heroId: number; heroName?: string; compact?: boolean }) {
  const following = useFollowStore((s) => s.followedHeroIds.includes(heroId));
  const toggle = useFollowStore((s) => s.toggleFollow);
  const label = following ? `เลิกติดตาม${heroName ? ` ${heroName}` : ""}` : `ติดตาม${heroName ? ` ${heroName}` : ""}`;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(heroId);
      }}
      aria-pressed={following}
      aria-label={label}
      title={label}
      className={
        compact
          ? `flex size-7 items-center justify-center rounded-full border text-sm ${following ? "border-primary bg-primary text-primary-content" : "border-base-content/30 bg-base-100/80 text-base-content/70 hover:border-primary hover:text-primary"}`
          : `btn btn-sm ${following ? "btn-primary" : "btn-outline border-base-content/30"}`
      }
    >
      <span aria-hidden>{following ? "★" : "☆"}</span>
      {!compact && (following ? "กำลังติดตาม" : "ติดตาม")}
    </button>
  );
}
