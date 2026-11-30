import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../lib/api";
import { queryKeys } from "../../lib/queryKeys";
import { useAuthStore } from "../../stores/useAuthStore";
import type { Suggestion, SuggestionInput, SuggestionStatus } from "../../types/api";

/** ผู้ใช้ทั่วไป: เสนอคำแปลให้บรรทัดหนึ่ง (ยังไม่แสดงจนกว่าผู้ดูแลอนุมัติ) */
export function useCreateSuggestion(changeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SuggestionInput) => apiFetch<{ id: number }>(`/changes/${changeId}/suggestions`, { method: "POST", body: input }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.suggestions.all }),
  });
}

/** ผู้ดูแล: รายการคำแปลที่เสนอเข้ามา */
export function useSuggestions(status: SuggestionStatus) {
  return useQuery({
    queryKey: queryKeys.suggestions.list(status),
    queryFn: () => apiFetch<Suggestion[]>(`/suggestions?status=${status}`),
  });
}

/** หลังอนุมัติ/ปฏิเสธ → คำแปลในหน้าแพตช์/ฮีโร่อาจเปลี่ยน ให้ดึงใหม่ทั้งหมด */
function useInvalidateAfterReview() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: queryKeys.suggestions.all });
    void qc.invalidateQueries({ queryKey: queryKeys.patches.all });
    void qc.invalidateQueries({ queryKey: queryKeys.heroes.all });
    void qc.invalidateQueries({ queryKey: queryKeys.overview });
  };
}

export function useApproveSuggestion() {
  const invalidate = useInvalidateAfterReview();
  return useMutation({
    mutationFn: ({ id, textTh }: { id: number; textTh?: string }) =>
      apiFetch<Suggestion>(`/suggestions/${id}/approve`, { method: "POST", body: textTh ? { textTh } : {} }),
    onSuccess: invalidate,
  });
}

export function useRejectSuggestion() {
  const invalidate = useInvalidateAfterReview();
  return useMutation({
    mutationFn: (id: number) => apiFetch<Suggestion>(`/suggestions/${id}/reject`, { method: "POST", body: {} }),
    onSuccess: invalidate,
  });
}

/** เช็กรหัสผู้ดูแลกับ server ก่อนบันทึกไว้ในเครื่อง */
export function useAdminLogin() {
  const setAdminKey = useAuthStore((s) => s.setAdminKey);
  return useMutation({
    mutationFn: (key: string) => apiFetch<void>("/admin/check", { headers: { "x-admin-key": key } }),
    onSuccess: (_data, key) => setAdminKey(key),
  });
}
