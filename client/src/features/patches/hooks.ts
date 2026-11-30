import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { queryKeys } from "../../lib/queryKeys";
import type { Change, ChangeInput, Overview, PatchDetail, PatchInput, PatchStatus, PatchSummary } from "../../types/api";

/** รายการแพตช์ (ค้นหา/กรองฝั่ง server) */
export function usePatches(filters: { search?: string; status?: PatchStatus } = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.status) params.set("status", filters.status);
  const qs = params.toString();
  return useQuery({
    queryKey: queryKeys.patches.list(filters),
    queryFn: () => apiFetch<PatchSummary[]>(`/patches${qs ? `?${qs}` : ""}`),
    placeholderData: (prev) => prev,
  });
}

export function usePatch(id: number) {
  return useQuery({
    queryKey: queryKeys.patches.detail(id),
    queryFn: () => apiFetch<PatchDetail>(`/patches/${id}`),
    enabled: Number.isInteger(id) && id > 0,
  });
}

export function useOverview() {
  return useQuery({ queryKey: queryKeys.overview, queryFn: () => apiFetch<Overview>("/stats") });
}

/** หลังแก้ข้อมูล → invalidate ให้ทุกหน้าที่ใช้ข้อมูลนี้ดึงใหม่ (Zero-Refresh) */
function useInvalidatePatchData() {
  const qc = useQueryClient();
  return (patchId?: number) => {
    void qc.invalidateQueries({ queryKey: queryKeys.patches.all });
    void qc.invalidateQueries({ queryKey: queryKeys.heroes.all });
    void qc.invalidateQueries({ queryKey: queryKeys.overview });
    if (patchId) void qc.invalidateQueries({ queryKey: queryKeys.patches.detail(patchId) });
  };
}

export function useCreatePatch() {
  const invalidate = useInvalidatePatchData();
  return useMutation({
    mutationFn: (input: PatchInput) => apiFetch<PatchSummary>("/patches", { method: "POST", body: input }),
    onSuccess: () => invalidate(),
  });
}

export function useUpdatePatch(id: number) {
  const invalidate = useInvalidatePatchData();
  return useMutation({
    mutationFn: (input: Partial<PatchInput>) => apiFetch<PatchSummary>(`/patches/${id}`, { method: "PATCH", body: input }),
    onSuccess: () => invalidate(id),
  });
}

export function useDeletePatch() {
  const invalidate = useInvalidatePatchData();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/patches/${id}`, { method: "DELETE" }),
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: queryKeys.patches.detail(id) });
      invalidate();
    },
  });
}

export function useCreateChange(patchId: number) {
  const invalidate = useInvalidatePatchData();
  return useMutation({
    mutationFn: (input: ChangeInput) => apiFetch<Change>(`/patches/${patchId}/changes`, { method: "POST", body: input }),
    onSuccess: () => invalidate(patchId),
  });
}

export function useUpdateChange(patchId: number) {
  const invalidate = useInvalidatePatchData();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<ChangeInput> }) =>
      apiFetch<Change>(`/changes/${id}`, { method: "PATCH", body: input }),
    onSuccess: () => invalidate(patchId),
  });
}

export function useDeleteChange(patchId: number) {
  const invalidate = useInvalidatePatchData();
  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/changes/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidate(patchId),
  });
}
