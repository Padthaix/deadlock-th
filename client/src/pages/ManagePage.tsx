import { useState } from "react";
import { Link } from "react-router";
import { CloudDownload, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useDeletePatch, usePatches } from "../features/patches/hooks";
import { useRunSync, useSyncStatus } from "../features/external/hooks";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorAlert } from "../components/ErrorAlert";
import { EmptyState } from "../components/EmptyState";
import { errorMessage } from "../lib/api";
import { formatDate } from "../lib/format";
import { statusLabel } from "../lib/labels";
import { toast } from "../stores/useToastStore";
import { useAuthStore } from "../stores/useAuthStore";
import { SuggestionReview } from "../components/SuggestionReview";
import type { PatchStatus, PatchSummary } from "../types/api";

/** หน้าจัดการระบบสำหรับทีมแปล: รายการแพตช์ทุกสถานะ + สร้าง/แก้ไข/ลบ + นำเข้าจาก Steam */
export function ManagePage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<PatchStatus | "">("");
  const { data, isLoading, isError, error, refetch } = usePatches({ search: search.trim() || undefined, status: status || undefined });
  const del = useDeletePatch();
  const [toDelete, setToDelete] = useState<PatchSummary | null>(null);
  const logout = useAuthStore((s) => s.logout);

  const confirmDelete = () => {
    if (!toDelete) return;
    del.mutate(toDelete.id, {
      onSuccess: () => {
        toast.success(`ลบ "${toDelete.title}" แล้ว`);
        setToDelete(null);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">จัดการแพตช์</h1>
          <p className="opacity-70">สำหรับผู้ดูแล: ตรวจคำแปลที่ผู้เล่นเสนอ เพิ่ม แก้ไข ลบ และนำเข้าแพตช์ใหม่จาก Steam</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost" onClick={logout}>
            ออกจากระบบผู้ดูแล
          </button>
          <Link to="/manage/patches/new" className="btn btn-primary">
            <Plus className="size-4" aria-hidden /> สร้างแพตช์ใหม่
          </Link>
        </div>
      </header>

      <SuggestionReview />

      <AutoSyncPanel />

      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="input w-full">
            <Search className="size-4 opacity-60" aria-hidden />
            <input type="search" placeholder="ค้นหาแพตช์" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="ค้นหาแพตช์" />
          </label>
          <select className="select sm:w-48" value={status} onChange={(e) => setStatus(e.target.value as PatchStatus | "")} aria-label="กรองสถานะ">
            <option value="">ทุกสถานะ</option>
            <option value="PUBLISHED">{statusLabel.PUBLISHED}</option>
            <option value="DRAFT">{statusLabel.DRAFT}</option>
          </select>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-14 w-full" />
            ))}
          </div>
        ) : isError ? (
          <ErrorAlert error={error} onRetry={() => void refetch()} />
        ) : !data || data.length === 0 ? (
          <EmptyState title="ไม่มีแพตช์">ลองสร้างใหม่หรือนำเข้าจาก Steam</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-box border border-base-content/10">
            <table className="table">
              <thead>
                <tr>
                  <th>แพตช์</th>
                  <th className="hidden sm:table-cell">วันที่</th>
                  <th>สถานะ</th>
                  <th className="hidden md:table-cell">ความคืบหน้าการแปล</th>
                  <th className="text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {data.map((p) => {
                  const pct = p.stats.total ? Math.round((p.stats.translated / p.stats.total) * 100) : 0;
                  return (
                    <tr key={p.id} className="hover:bg-base-200">
                      <td>
                        <Link to={`/patches/${p.id}`} className="font-medium hover:underline">
                          {p.title}
                        </Link>
                      </td>
                      <td className="hidden whitespace-nowrap sm:table-cell">{formatDate(p.publishedAt)}</td>
                      <td>
                        <span className={`badge badge-soft ${p.status === "PUBLISHED" ? "badge-success" : "badge-warning"}`}>{statusLabel[p.status]}</span>
                      </td>
                      <td className="hidden min-w-48 md:table-cell">
                        <div className="flex items-center gap-2">
                          <progress className="progress progress-primary w-28" value={pct} max={100} />
                          <span className="text-xs opacity-70">
                            {p.stats.translated}/{p.stats.total}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Link to={`/manage/patches/${p.id}`} className="btn btn-ghost btn-sm" aria-label={`แก้ไข ${p.title}`}>
                            <Pencil className="size-4" aria-hidden />
                          </Link>
                          <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => setToDelete(p)} aria-label={`ลบ ${p.title}`}>
                            <Trash2 className="size-4" aria-hidden />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={toDelete !== null}
        title="ลบแพตช์นี้?"
        message={`"${toDelete?.title ?? ""}" พร้อมคำแปลและแชททั้งหมดจะถูกลบถาวร`}
        loading={del.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}

const timeFmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" }) : "—");

/** สถานะระบบอัปเดตอัตโนมัติ: ดึงแพตช์จาก Steam ทุก 30 นาที แปลอัตโนมัติ แล้วเผยแพร่เอง */
function AutoSyncPanel() {
  const { data, isError, error, refetch } = useSyncStatus();
  const run = useRunSync();
  const running = data?.running || run.isPending;

  return (
    <section className="border-l-2 border-secondary pl-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CloudDownload className="size-5 text-secondary" aria-hidden /> อัปเดตอัตโนมัติจาก Steam
        </h2>
        <button
          type="button"
          className="btn btn-secondary btn-sm ml-auto"
          disabled={running}
          onClick={() =>
            run.mutate(undefined, {
              onSuccess: (s) => (s.lastError ? toast.error(s.lastError) : toast.success("เช็กแพตช์ใหม่และแปลเสร็จแล้ว")),
              onError: (err) => toast.error(errorMessage(err)),
            })
          }
        >
          {running && <span className="loading loading-spinner loading-xs" />}
          {running ? "กำลังอัปเดต..." : "เช็กตอนนี้"}
        </button>
      </div>
      <p className="measure mt-1 text-sm text-base-content/70">
        ระบบดึงแพตช์จาก Steam ทุก 30 นาที แปลเป็นไทยอัตโนมัติ แล้วขึ้นเว็บเอง ไม่ต้องมีคนกด ผู้ดูแลแก้คำแปลที่ผิดได้ในหน้าแก้ไขแพตช์
      </p>
      {isError ? (
        <ErrorAlert error={error} onRetry={() => void refetch()} />
      ) : (
        data && (
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-base-content/60">อัปเดตล่าสุด</dt>
            <dd>{timeFmt(data.lastSuccessAt ?? data.lastRunAt)}</dd>
            <dt className="text-base-content/60">รอบถัดไป</dt>
            <dd>{data.running ? "กำลังทำงาน" : timeFmt(data.nextRunAt)}</dd>
            <dt className="text-base-content/60">ตั้งแต่เปิดเซิร์ฟเวอร์</dt>
            <dd>
              นำเข้า {data.importedPatches} แพตช์ · แปลอัตโนมัติ {data.translatedLines} บรรทัด
            </dd>
            <dt className="text-base-content/60">รอแปล</dt>
            <dd>{data.pendingLines} บรรทัด</dd>
            {data.lastError && (
              <>
                <dt className="text-error">ปัญหาล่าสุด</dt>
                <dd className="text-error">{data.lastError} (จะลองใหม่รอบหน้าเอง)</dd>
              </>
            )}
          </dl>
        )
      )}
    </section>
  );
}
