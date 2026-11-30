import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { env } from "../config/env";
import { HttpError } from "../utils/httpError";

/** เทียบรหัสแบบใช้เวลาคงที่ (เดารหัสจากเวลาตอบกลับไม่ได้) */
function sameKey(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * อนุญาตเฉพาะผู้ดูแลที่ส่งรหัส ADMIN_KEY มาใน header "x-admin-key"
 * ใช้กับทุก route ที่แก้ข้อมูลโดยตรง (แพตช์ / บรรทัด / อนุมัติคำแปล / นำเข้า)
 */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!env.ADMIN_KEY) {
    next(new HttpError(503, "เซิร์ฟเวอร์ยังไม่ได้ตั้งรหัสผู้ดูแล (ADMIN_KEY ใน server/.env)"));
    return;
  }
  const given = req.get("x-admin-key") ?? "";
  if (!given || !sameKey(given, env.ADMIN_KEY)) {
    next(new HttpError(401, "รหัสผู้ดูแลไม่ถูกต้อง"));
    return;
  }
  next();
};
