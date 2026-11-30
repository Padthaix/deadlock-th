import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * Client State: ฮีโร่ที่ผู้ใช้กดติดตาม
 * เก็บเฉพาะ id (ไม่เก็บข้อมูลฮีโร่ซ้ำกับ TanStack Query) และบันทึกลง LocalStorage
 */
interface FollowState {
  followedHeroIds: number[];
  toggleFollow: (heroId: number) => void;
  isFollowing: (heroId: number) => boolean;
  clearFollows: () => void;
}

export const useFollowStore = create<FollowState>()(
  persist(
    (set, get) => ({
      followedHeroIds: [],
      toggleFollow: (heroId) =>
        set((state) => ({
          followedHeroIds: state.followedHeroIds.includes(heroId)
            ? state.followedHeroIds.filter((id) => id !== heroId)
            : [...state.followedHeroIds, heroId],
        })),
      isFollowing: (heroId) => get().followedHeroIds.includes(heroId),
      clearFollows: () => set({ followedHeroIds: [] }),
    }),
    { name: "dlth-follows" },
  ),
);
