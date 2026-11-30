import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useToastStore } from "../stores/useToastStore";

const styles = { success: "alert-success", error: "alert-error", info: "alert-info" } as const;
const icons = { success: CheckCircle2, error: XCircle, info: Info } as const;

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div className="toast toast-end toast-bottom z-50" aria-live="polite">
      {toasts.map((t) => {
        const Icon = icons[t.kind];
        return (
          <button key={t.id} type="button" onClick={() => dismiss(t.id)} className={`alert ${styles[t.kind]} text-left`}>
            <Icon className="size-5" aria-hidden />
            <span>{t.message}</span>
          </button>
        );
      })}
    </div>
  );
}
