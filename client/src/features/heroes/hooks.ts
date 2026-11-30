import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { queryKeys } from "../../lib/queryKeys";
import type { HeroDetail, HeroListItem, HeroStatsResponse } from "../../types/api";

export function useHeroes() {
  return useQuery({
    queryKey: queryKeys.heroes.all,
    queryFn: () => apiFetch<HeroListItem[]>("/heroes"),
    staleTime: 5 * 60_000, // รายชื่อฮีโร่แทบไม่เปลี่ยน
  });
}

export function useHero(id: number) {
  return useQuery({
    queryKey: queryKeys.heroes.detail(id),
    queryFn: () => apiFetch<HeroDetail>(`/heroes/${id}`),
    enabled: Number.isInteger(id) && id > 0,
  });
}

/** อัตราชนะจาก Deadlock API (ข้อมูลภายนอก ถ้าเชื่อมต่อไม่ได้จะไม่ retry ซ้ำ ๆ) */
export function useHeroStats(id: number) {
  return useQuery({
    queryKey: queryKeys.heroes.stats(id),
    queryFn: () => apiFetch<HeroStatsResponse>(`/heroes/${id}/stats`),
    enabled: Number.isInteger(id) && id > 0,
    staleTime: 30 * 60_000,
    retry: false,
  });
}
