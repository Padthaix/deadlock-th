import { HttpError } from "./httpError";

/** แปลง :id จาก URL เป็นตัวเลข ถ้าไม่ใช่ตัวเลขบวกจะตอบ 400 */
export function parseId(raw: string | undefined, label = "id"): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, `Invalid ${label}`);
  return id;
}
