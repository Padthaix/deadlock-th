import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, Eye, Plus, Save, Trash2 } from "lucide-react";
import { useCreateChange, useCreatePatch, useDeleteChange, usePatch, useUpdateChange, useUpdatePatch } from "../features/patches/hooks";
import { useHeroes } from "../features/heroes/hooks";
import { useItems } from "../features/items/hooks";
import { TypeMark } from "../components/TypeMark";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorAlert } from "../components/ErrorAlert";
import { ChangeListSkeleton } from "../components/Skeletons";
import { ApiError, errorMessage } from "../lib/api";
import { cleanLine, toDateInput } from "../lib/format";
import { CHANGE_TYPES, changeTypeLabel, statusLabel } from "../lib/labels";
import { toast } from "../stores/useToastStore";
import type { Change, ChangeInput, ChangeType, HeroListItem, Item, PatchDetail, PatchInput, PatchStatus } from "../types/api";
import { NotFoundPage } from "./NotFoundPage";

/** /manage/patches/new (สร้าง) และ /manage/patches/:id (แก้ไข + แปลทีละบรรทัด) */
export function PatchEditorPage() {
  const params = useParams();
  const isNew = params.id === undefined;
  const id = Number(params.id);
  const patch = usePatch(isNew ? 0 : id);

  if (!isNew && (!Number.isInteger(id) || id <= 0 || (patch.error instanceof ApiError && patch.error.status === 404))) {
    return <NotFoundPage message="ไม่พบแพตช์ที่จะแก้ไข" />;
  }

  return (
    <div className="space-y-6">
      <Link to="/manage" className="btn btn-ghost btn-sm">
        <ArrowLeft className="size-4" aria-hidden /> กลับหน้าจัดการ
      </Link>
      <h1 className="text-3xl font-bold">{isNew ? "สร้างแพตช์ใหม่" : "แก้ไขแพตช์ / แปลทีละบรรทัด"}</h1>

      {isNew ? (
        <PatchForm />
      ) : patch.isLoading ? (
        <ChangeListSkeleton rows={4} />
      ) : patch.isError || !patch.data ? (
        <ErrorAlert error={patch.error} onRetry={() => void patch.refetch()} />
      ) : (
        <>
          <PatchForm patch={patch.data} />
          <ChangesEditor patch={patch.data} />
        </>
      )}
    </div>
  );
}

/* ----------------------------- ฟอร์มข้อมูลแพตช์ ----------------------------- */

interface FormErrors {
  title?: string;
  publishedAt?: string;
  sourceUrl?: string;
}

function validatePatch(v: PatchInput): FormErrors {
  const errors: FormErrors = {};
  if (v.title.trim().length < 3) errors.title = "ชื่อแพตช์ต้องยาวอย่างน้อย 3 ตัวอักษร";
  if (!v.publishedAt) errors.publishedAt = "กรุณาเลือกวันที่";
  if (v.sourceUrl && !/^https?:\/\/\S+$/.test(v.sourceUrl)) errors.sourceUrl = "ลิงก์ต้องขึ้นต้นด้วย http:// หรือ https://";
  return errors;
}

function PatchForm({ patch }: { patch?: PatchDetail }) {
  const navigate = useNavigate();
  const create = useCreatePatch();
  const update = useUpdatePatch(patch?.id ?? 0);
  const [values, setValues] = useState<PatchInput>(() => ({
    title: patch?.title ?? "",
    publishedAt: patch ? toDateInput(patch.publishedAt) : new Date().toISOString().slice(0, 10),
    sourceUrl: patch?.sourceUrl ?? "",
    summaryTh: patch?.summaryTh ?? "",
    status: patch?.status ?? "DRAFT",
  }));
  const [errors, setErrors] = useState<FormErrors>({});
  const pending = create.isPending || update.isPending;

  const set = <K extends keyof PatchInput>(key: K, value: PatchInput[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validatePatch(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload: PatchInput = {
      ...values,
      title: values.title.trim(),
      sourceUrl: values.sourceUrl?.trim() || null,
      summaryTh: values.summaryTh?.trim() || null,
    };
    if (patch) {
      update.mutate(payload, {
        onSuccess: () => toast.success("บันทึกข้อมูลแพตช์แล้ว"),
        onError: (err) => toast.error(errorMessage(err)),
      });
    } else {
      create.mutate(payload, {
        onSuccess: (created) => {
          toast.success("สร้างแพตช์แล้ว เพิ่มบรรทัดการเปลี่ยนแปลงต่อได้เลย");
          void navigate(`/manage/patches/${created.id}`, { replace: true });
        },
        onError: (err) => toast.error(errorMessage(err)),
      });
    }
  };

  return (
    <form onSubmit={submit} noValidate className="card border border-base-content/10 bg-base-200">
      <div className="card-body grid gap-4 md:grid-cols-2">
        <fieldset className="fieldset md:col-span-2">
          <legend className="fieldset-legend">ชื่อแพตช์ *</legend>
          <input
            className={`input w-full ${errors.title ? "input-error" : ""}`}
            value={values.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="เช่น Minor Update - 12-01-2026"
            maxLength={150}
          />
          {errors.title && <p className="label text-error">{errors.title}</p>}
        </fieldset>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">วันที่ออกแพตช์ *</legend>
          <input
            type="date"
            className={`input w-full ${errors.publishedAt ? "input-error" : ""}`}
            value={values.publishedAt}
            onChange={(e) => set("publishedAt", e.target.value)}
          />
          {errors.publishedAt && <p className="label text-error">{errors.publishedAt}</p>}
        </fieldset>

        <fieldset className="fieldset">
          <legend className="fieldset-legend">สถานะ</legend>
          <select className="select w-full" value={values.status} onChange={(e) => set("status", e.target.value as PatchStatus)}>
            <option value="DRAFT">{statusLabel.DRAFT} (ยังไม่แสดงในหน้าแพตช์)</option>
            <option value="PUBLISHED">{statusLabel.PUBLISHED}</option>
          </select>
        </fieldset>

        <fieldset className="fieldset md:col-span-2">
          <legend className="fieldset-legend">ลิงก์ต้นฉบับ (Steam / ฟอรัม)</legend>
          <input
            type="url"
            className={`input w-full ${errors.sourceUrl ? "input-error" : ""}`}
            value={values.sourceUrl ?? ""}
            onChange={(e) => set("sourceUrl", e.target.value)}
            placeholder="https://store.steampowered.com/news/app/1422450/..."
          />
          {errors.sourceUrl && <p className="label text-error">{errors.sourceUrl}</p>}
        </fieldset>

        <fieldset className="fieldset md:col-span-2">
          <legend className="fieldset-legend">สรุปภาษาไทย</legend>
          <textarea
            className="textarea h-24 w-full"
            value={values.summaryTh ?? ""}
            onChange={(e) => set("summaryTh", e.target.value)}
            placeholder="สรุปสั้น ๆ ว่าแพตช์นี้เปลี่ยนอะไรสำคัญบ้าง"
            maxLength={2000}
          />
        </fieldset>

        <div className="flex flex-wrap justify-end gap-2 md:col-span-2">
          {patch && (
            <Link to={`/patches/${patch.id}`} className="btn btn-ghost">
              <Eye className="size-4" aria-hidden /> ดูหน้าแพตช์
            </Link>
          )}
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? <span className="loading loading-spinner loading-sm" /> : <Save className="size-4" aria-hidden />}
            {patch ? "บันทึก" : "สร้างแพตช์"}
          </button>
        </div>
      </div>
    </form>
  );
}

/* -------------------------- แก้ไข/แปลบรรทัดในแพตช์ -------------------------- */

type RowFilter = "all" | "untranslated";

function ChangesEditor({ patch }: { patch: PatchDetail }) {
  const heroes = useHeroes();
  const items = useItems();
  const [filter, setFilter] = useState<RowFilter>("all");
  const rows = filter === "all" ? patch.changes : patch.changes.filter((c) => !c.textTh?.trim());
  const pct = patch.stats.total ? Math.round((patch.stats.translated / patch.stats.total) * 100) : 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">บรรทัดการเปลี่ยนแปลง ({patch.changes.length})</h2>
          <div className="mt-1 flex items-center gap-2 text-sm opacity-80">
            <progress className="progress progress-primary w-40" value={pct} max={100} />
            แปลแล้ว {patch.stats.translated}/{patch.stats.total}
          </div>
        </div>
        <div role="tablist" className="tabs tabs-box">
          <button type="button" role="tab" className={`tab ${filter === "all" ? "tab-active" : ""}`} onClick={() => setFilter("all")}>
            ทั้งหมด
          </button>
          <button type="button" role="tab" className={`tab ${filter === "untranslated" ? "tab-active" : ""}`} onClick={() => setFilter("untranslated")}>
            ยังไม่แปล ({patch.stats.total - patch.stats.translated})
          </button>
        </div>
      </div>

      <ul className="space-y-3">
        {rows.map((c, idx) => (
          <ChangeEditorRow key={`${c.id}-${c.updatedAt}`} index={idx + 1} change={c} patchId={patch.id} heroes={heroes.data ?? []} items={items.data ?? []} />
        ))}
      </ul>
      {rows.length === 0 && <p className="rounded-box bg-base-200 p-4 text-center text-sm opacity-70">แปลครบทุกบรรทัดแล้ว 🎉</p>}

      <NewChangeForm patchId={patch.id} heroes={heroes.data ?? []} items={items.data ?? []} />
    </section>
  );
}

interface RowProps {
  change: Change;
  index: number;
  patchId: number;
  heroes: HeroListItem[];
  items: Item[];
}

function ChangeEditorRow({ change, index, patchId, heroes, items }: RowProps) {
  const update = useUpdateChange(patchId);
  const remove = useDeleteChange(patchId);
  // key ของแถวผูกกับ updatedAt → ถ้า server มีข้อมูลใหม่ แถวนี้จะถูกสร้างใหม่และฟอร์มรีเซ็ตเอง
  const [draft, setDraft] = useState(() => toDraft(change));
  const [confirming, setConfirming] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(toDraft(change)), [draft, change]);

  const save = () => {
    if (!draft.textEn.trim()) {
      toast.error("ข้อความต้นฉบับห้ามว่าง");
      return;
    }
    update.mutate(
      { id: change.id, input: fromDraft(draft) },
      { onSuccess: () => toast.success(`บันทึกบรรทัดที่ ${index} แล้ว`), onError: (err) => toast.error(errorMessage(err)) },
    );
  };

  return (
    <li className={`rounded-box border bg-base-200 p-4 ${dirty ? "border-warning/70" : "border-base-content/10"}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <span className="badge badge-ghost">#{index}</span>
        <TypeMark type={draft.changeType} withLabel />
        {dirty && <span className="badge badge-warning badge-soft badge-sm">ยังไม่บันทึก</span>}
        <div className="ml-auto flex gap-1">
          <button type="button" className="btn btn-primary btn-sm" disabled={!dirty || update.isPending} onClick={save}>
            {update.isPending ? <span className="loading loading-spinner loading-xs" /> : <Save className="size-4" aria-hidden />} บันทึก
          </button>
          <button type="button" className="btn btn-ghost btn-sm text-error" onClick={() => setConfirming(true)} aria-label={`ลบบรรทัดที่ ${index}`}>
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <p lang="en" className="mb-2 rounded bg-base-300/60 p-2 text-sm opacity-80">
        {cleanLine(change.textEn)}
      </p>
      <textarea
        className="textarea mb-2 min-h-16 w-full"
        placeholder="คำแปลภาษาไทย"
        aria-label={`คำแปลบรรทัดที่ ${index}`}
        value={draft.textTh}
        onChange={(e) => setDraft({ ...draft, textTh: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
        }}
      />
      <MetaFields draft={draft} setDraft={setDraft} heroes={heroes} items={items} />
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer opacity-70">แก้ข้อความต้นฉบับ</summary>
        <textarea className="textarea mt-2 w-full" lang="en" value={draft.textEn} onChange={(e) => setDraft({ ...draft, textEn: e.target.value })} />
      </details>

      <ConfirmDialog
        open={confirming}
        title={`ลบบรรทัดที่ ${index}?`}
        message={cleanLine(change.textEn)}
        loading={remove.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          remove.mutate(change.id, {
            onSuccess: () => {
              setConfirming(false);
              toast.success("ลบบรรทัดแล้ว");
            },
            onError: (err) => toast.error(errorMessage(err)),
          })
        }
      />
    </li>
  );
}

function NewChangeForm({ patchId, heroes, items }: { patchId: number; heroes: HeroListItem[]; items: Item[] }) {
  const create = useCreateChange(patchId);
  const empty: Draft = { textEn: "", textTh: "", changeType: "CHANGE", heroId: "", itemId: "" };
  const [draft, setDraft] = useState<Draft>(empty);
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.textEn.trim()) {
      setError("ต้องใส่ข้อความต้นฉบับภาษาอังกฤษ");
      return;
    }
    create.mutate(fromDraft(draft), {
      onSuccess: () => {
        setDraft(empty);
        toast.success("เพิ่มบรรทัดแล้ว");
      },
      onError: (err) => toast.error(errorMessage(err)),
    });
  };

  return (
    <form onSubmit={submit} noValidate className="rounded-box border border-dashed border-primary/50 p-4">
      <h3 className="mb-3 flex items-center gap-2 font-semibold">
        <Plus className="size-4" aria-hidden /> เพิ่มบรรทัดใหม่
      </h3>
      <textarea
        lang="en"
        className={`textarea mb-2 w-full ${error ? "textarea-error" : ""}`}
        placeholder="ต้นฉบับภาษาอังกฤษ เช่น - Haze: Bullet damage increased from 3 to 3.2"
        value={draft.textEn}
        onChange={(e) => {
          setDraft({ ...draft, textEn: e.target.value });
          setError("");
        }}
      />
      {error && <p className="mb-2 text-sm text-error">{error}</p>}
      <textarea className="textarea mb-2 w-full" placeholder="คำแปลภาษาไทย (ใส่ทีหลังได้)" value={draft.textTh} onChange={(e) => setDraft({ ...draft, textTh: e.target.value })} />
      <MetaFields draft={draft} setDraft={setDraft} heroes={heroes} items={items} />
      <div className="mt-3 flex justify-end">
        <button type="submit" className="btn btn-primary" disabled={create.isPending}>
          {create.isPending ? <span className="loading loading-spinner loading-sm" /> : <Plus className="size-4" aria-hidden />} เพิ่มบรรทัด
        </button>
      </div>
    </form>
  );
}

/* ------------------------------ ส่วนช่วยฟอร์ม ------------------------------ */

interface Draft {
  textEn: string;
  textTh: string;
  changeType: ChangeType;
  heroId: string;
  itemId: string;
}

const toDraft = (c: Change): Draft => ({
  textEn: c.textEn,
  textTh: c.textTh ?? "",
  changeType: c.changeType,
  heroId: c.heroId ? String(c.heroId) : "",
  itemId: c.itemId ? String(c.itemId) : "",
});

const fromDraft = (d: Draft): ChangeInput => {
  const heroId = d.heroId ? Number(d.heroId) : null;
  const itemId = heroId ? null : d.itemId ? Number(d.itemId) : null;
  return {
    textEn: d.textEn.trim(),
    textTh: d.textTh.trim() || null,
    changeType: d.changeType,
    heroId,
    itemId,
    category: heroId ? "HERO" : itemId ? "ITEM" : "GENERAL",
  };
};

function MetaFields({ draft, setDraft, heroes, items }: { draft: Draft; setDraft: (d: Draft) => void; heroes: HeroListItem[]; items: Item[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      <select
        className="select select-sm w-full"
        aria-label="ประเภทการเปลี่ยนแปลง"
        value={draft.changeType}
        onChange={(e) => setDraft({ ...draft, changeType: e.target.value as ChangeType })}
      >
        {CHANGE_TYPES.map((t) => (
          <option key={t} value={t}>
            {changeTypeLabel[t]} ({t})
          </option>
        ))}
      </select>
      <select
        className="select select-sm w-full"
        aria-label="ฮีโร่ที่เกี่ยวข้อง"
        value={draft.heroId}
        onChange={(e) => setDraft({ ...draft, heroId: e.target.value, itemId: e.target.value ? "" : draft.itemId })}
      >
        <option value="">— ไม่ผูกกับฮีโร่ —</option>
        {heroes.map((h) => (
          <option key={h.id} value={h.id}>
            {h.name}
          </option>
        ))}
      </select>
      <select
        className="select select-sm w-full"
        aria-label="ไอเทมที่เกี่ยวข้อง"
        value={draft.itemId}
        disabled={Boolean(draft.heroId)}
        onChange={(e) => setDraft({ ...draft, itemId: e.target.value })}
      >
        <option value="">— ไม่ผูกกับไอเทม —</option>
        {items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name} (T{i.tier} {i.slot.toLowerCase()})
          </option>
        ))}
      </select>
    </div>
  );
}
