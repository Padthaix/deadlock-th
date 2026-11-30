import { errorMessage } from "../lib/api";

interface Props {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}

/** แจ้งข้อผิดพลาดจากเครือข่าย/API พร้อมปุ่มลองใหม่ */
export function ErrorAlert({ error, title = "โหลดข้อมูลไม่สำเร็จ", onRetry }: Props) {
  return (
    <div role="alert" className="border-l-2 border-error bg-error/10 px-4 py-3">
      <p className="font-medium text-error">{title}</p>
      <p className="text-sm text-base-content/80">{errorMessage(error)}</p>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-ghost mt-2 -ml-3 text-primary" onClick={onRetry}>
          ลองโหลดใหม่
        </button>
      )}
    </div>
  );
}
