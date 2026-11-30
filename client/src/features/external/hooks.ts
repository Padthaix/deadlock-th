import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { queryKeys } from "../../lib/queryKeys";
import type { SyncStatus } from "../../types/api";

/** สถานะระบบอัปเดตอัตโนมัติ (ระหว่างกำลังทำงานจะเช็กถี่ขึ้น) */
export function useSyncStatus() {
  return useQuery({
    queryKey: queryKeys.syncStatus,
    queryFn: () => apiFetch<SyncStatus>("/sync/status"),
    refetchInterval: (q) => (q.state.data?.running ? 3_000 : 60_000),
  });
}

/** ผู้ดูแลสั่งเช็กแพตช์ใหม่ทันที */
export function useRunSync() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<SyncStatus>("/sync/run", { method: "POST", body: {} }),
    onSuccess: (data) => {
      qc.setQueryData(queryKeys.syncStatus, data);
      void qc.invalidateQueries({ queryKey: queryKeys.patches.all });
      void qc.invalidateQueries({ queryKey: queryKeys.heroes.all });
      void qc.invalidateQueries({ queryKey: queryKeys.items });
      void qc.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
}
