/** ตัวช่วยเรียก REST API ของ server พร้อมแปลง error ให้อ่านง่าย */
import { useAuthStore } from "../stores/useAuthStore";

const BASE_URL: string = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

interface ErrorBody {
  error?: string;
  details?: unknown;
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

export async function apiFetch<T>(
  path: string,
  options: { method?: Method; body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  // ผู้ดูแลที่ใส่รหัสไว้แล้ว → แนบรหัสไปทุกคำขอ (server เช็กเฉพาะ route ที่แก้ข้อมูล)
  const adminKey = useAuthStore.getState().adminKey;
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers: {
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(adminKey ? { "x-admin-key": adminKey } : {}),
        ...options.headers,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบว่า API กำลังทำงานอยู่");
  }

  if (res.status === 204) return undefined as T;

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    // รหัสผู้ดูแลถูกเปลี่ยนที่ server → ออกจากโหมดผู้ดูแล ให้ใส่รหัสใหม่
    if (res.status === 401 && adminKey) useAuthStore.getState().logout();
    const body = (data ?? {}) as ErrorBody;
    throw new ApiError(res.status, body.error ?? `เกิดข้อผิดพลาด (${res.status})`, body.details);
  }
  return data as T;
}

/** ดึงข้อความ validation แรก (ถ้ามี) มาแสดงใต้ฟอร์ม */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (Array.isArray(error.details) && error.details.length > 0) {
      const first = error.details[0] as { message?: string };
      if (first.message) return `${error.message}: ${first.message}`;
    }
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ";
}
