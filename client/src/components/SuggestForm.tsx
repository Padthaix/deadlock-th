import { useState, type FormEvent } from "react";
import { useCreateSuggestion } from "../features/suggestions/hooks";
import { errorMessage } from "../lib/api";
import { cleanLine } from "../lib/format";
import { useAuthStore } from "../stores/useAuthStore";
import { toast } from "../stores/useToastStore";
import type { Change } from "../types/api";

interface Props {
  change: Change;
  onDone: () => void;
}

/** ฟอร์มเสนอคำแปลใต้บรรทัด: ส่งไปให้ผู้ดูแลตรวจ คำแปลเดิมยังแสดงอยู่จนกว่าจะอนุมัติ */
export function SuggestForm({ change, onDone }: Props) {
  const create = useCreateSuggestion(change.id);
  const savedName = useAuthStore((s) => s.authorName);
  const setAuthorName = useAuthStore((s) => s.setAuthorName);
  const [name, setName] = useState(savedName);
  const [text, setText] = useState(change.textTh ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const authorName = name.trim();
    const textTh = text.trim();
    if (authorName.length < 2) return setError("ใส่ชื่อเล่นหรือชื่อในเกมอย่างน้อย 2 ตัวอักษร");
    if (!textTh) return setError("ใส่คำแปลก่อนส่ง");
    if (textTh === change.textTh?.trim()) return setError("คำแปลยังเหมือนเดิม ลองแก้ก่อนส่ง");

    create.mutate(
      { authorName, textTh, note: note.trim() || null },
      {
        onSuccess: () => {
          setAuthorName(authorName);
          toast.success("ส่งคำแปลแล้ว รอผู้ดูแลอนุมัติก่อนแสดงบนเว็บ");
          onDone();
        },
        onError: (err) => setError(errorMessage(err)),
      },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-2 border-l-2 border-primary/50 pl-4">
      <p lang="en" className="measure text-sm text-base-content/60">
        {cleanLine(change.textEn)}
      </p>
      <textarea
        className="textarea textarea-sm min-h-20 w-full"
        aria-label="คำแปลที่เสนอ"
        placeholder="คำแปลภาษาไทย"
        value={text}
        maxLength={2000}
        autoFocus
        onChange={(e) => {
          setText(e.target.value);
          setError("");
        }}
      />
      <div className="grid gap-2 sm:grid-cols-[12rem_1fr]">
        <input
          className="input input-sm w-full"
          aria-label="ชื่อของคุณ"
          placeholder="ชื่อเล่น / ชื่อในเกม"
          value={name}
          maxLength={40}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
        />
        <input
          className="input input-sm w-full"
          aria-label="หมายเหตุถึงผู้ดูแล"
          placeholder="หมายเหตุถึงผู้ดูแล (ไม่บังคับ)"
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      {error && <p className="text-sm text-error">{error}</p>}
      <div className="flex items-center gap-2">
        <button type="submit" className="btn btn-primary btn-sm" disabled={create.isPending}>
          {create.isPending && <span className="loading loading-spinner loading-xs" />}
          ส่งให้ผู้ดูแลตรวจ
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDone}>
          ยกเลิก
        </button>
      </div>
    </form>
  );
}
