import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { queryKeys } from "../../lib/queryKeys";
import type { Item } from "../../types/api";

export function useItems() {
  return useQuery({
    queryKey: queryKeys.items,
    queryFn: () => apiFetch<Item[]>("/items"),
    staleTime: Infinity,
  });
}
