import { useState } from "react";
import { Link } from "react-router";
import { Check, X } from "lucide-react";
import { useApproveSuggestion, useRejectSuggestion, useSuggestions } from "../features/suggestions/hooks";
import { errorMessage } from "../lib/api";
import { cleanLine, formatDate } from "../lib/format";
import { toast } from "../stores/useToastStore";
import type { Suggestion, SuggestionStatus } from "../types/api";
import { ErrorAlert } from "./ErrorAlert";
import { TypeMark } from "./TypeMark";

const tabs: { key: SuggestionStatus; label: string }[] = [
  { key: "PENDING", label: "รอตรวจ" },
  { key: "APPROVED", label: "อนุมัติแล้ว" },
  { key: "REJECTED", label: "ไม่อนุมัติ" },
];

/** ผู้ดูแลตรวจคำแปลที่ผู้เล่นเสนอ: อนุมัติ (แก้ถ้อยคำก่อนได้) หรือไม่อนุมัติ */
export function SuggestionReview() {
  const [status, setStatus] = useState<SuggestionStatus>("PENDING");
  const { data, isLoading, isError, error, refetch } = useSuggestions(status);
  const pending = useSuggestions("PENDING").data?.length ?? 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">คำแปลที่ผู้เล่นเสนอ</h2>
          <p className="text-sm text-base-content/65">คำแปลจะขึ้นบนเว็บเมื่อผู้ดูแลกดอนุมัติเท่านั้น</p>
        </div>
        <div role="tablist" className="tabs tabs-box">
          {tabs.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={status === t.key} className={`tab ${status === t.key ? "tab-active" : ""}`} onClick={() => setStatus(t.key)}>
              {t.label}
              {t.key === "PENDING" && pending > 0 && <span className="badge badge-primary badge-sm ml-2">{pending}</span>}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="skeleton h-24 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorAlert error={error} onRetry={() => void refetch()} />
      ) : !data || data.length === 0 ? (
        <p className="text-base-content/60">{status === "PENDING" ? "ยังไม่มีคำแปลรอตรวจ" : "ยังไม่มีรายการ"}</p>
      ) : (
        <ul className="divide-y divide-base-content/10 border-y border-base-content/10">
          {data.map((s) => (
            <SuggestionItem key={s.id} suggestion={s} />
          ))}
        </ul>
      )}
    </section>
  );
}

function SuggestionItem({ suggestion: s }: { suggestion: Suggestion }) {
  const approve = useApproveSuggestion();
  const reject = useRejectSuggestion();
  const [text, setText] = useState(s.textTh);
  const isPending = s.status === "PENDING";
  const busy = approve.isPending || reject.isPending;
  const subject = s.change.hero?.name ?? s.change.item?.name;

  const onApprove = () =>
    approve.mutate(
      { id: s.id, textTh: text.trim() !== s.textTh ? text.trim() : undefined },
      { onSuccess: () => toast.success("อนุมัติแล้ว คำแปลขึ้นบนเว็บแล้ว"), onError: (err) => toast.error(errorMessage(err)) },
    );
  const onReject = () =>
    reject.mutate(s.id, { onSuccess: () => toast.info("ไม่อนุมัติคำแปลนี้"), onError: (err) => toast.error(errorMessage(err)) });

  return (
    <li className="grid grid-cols-[1.25rem_1fr] gap-x-3 py-4">
      <span className="pt-0.5">
        <TypeMark type={s.change.changeType} />
      </span>
      <div className="min-w-0 space-y-2">
        <p className="text-sm text-base-content/60">
          <Link to={`/patches/${s.change.patch.id}`} className="hover:underline" lang="en">
            {s.change.patch.title}
          </Link>
          {subject && <> · {subject}</>} · เสนอโดย <span className="font-medium text-base-content">{s.authorName}</span> · {formatDate(s.createdAt)}
        </p>
        <p lang="en" className="measure text-sm text-base-content/70">
          {cleanLine(s.change.textEn)}
        </p>
        <p className="measure text-sm">
          <span className="text-base-content/50">คำแปลตอนนี้: </span>
          {s.change.textTh?.trim() ? s.change.textTh : <span className="text-warning">ยังไม่มี</span>}
        </p>
        {s.note && <p className="measure text-sm italic text-base-content/70">หมายเหตุ: {s.note}</p>}

        {isPending ? (
          <>
            <textarea className="textarea w-full" aria-label="คำแปลที่เสนอ (แก้ก่อนอนุมัติได้)" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex gap-2">
              <button type="button" className="btn btn-primary btn-sm" disabled={busy || !text.trim()} onClick={onApprove}>
                {approve.isPending ? <span className="loading loading-spinner loading-xs" /> : <Check className="size-4" aria-hidden />} อนุมัติ
              </button>
              <button type="button" className="btn btn-ghost btn-sm text-error" disabled={busy} onClick={onReject}>
                {reject.isPending ? <span className="loading loading-spinner loading-xs" /> : <X className="size-4" aria-hidden />} ไม่อนุมัติ
              </button>
            </div>
          </>
        ) : (
          <p className="measure">
            <span className="text-sm text-base-content/50">คำแปลที่เสนอ: </span>
            {s.textTh}
          </p>
        )}
      </div>
    </li>
  );
}
