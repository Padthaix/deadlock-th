import { asyncHandler } from "../utils/asyncHandler";
import { getSyncStatus, runAutoSync } from "../services/autoSync";

/** GET /api/sync/status — สถานะระบบอัปเดตอัตโนมัติ (ดึงแพตช์จาก Steam + แปลอัตโนมัติ) */
export const syncStatus = asyncHandler(async (_req, res) => {
  res.json(getSyncStatus());
});

/** POST /api/sync/run — (ผู้ดูแล) สั่งให้เช็กแพตช์ใหม่ตอนนี้เลย ไม่ต้องรอรอบถัดไป */
export const syncNow = asyncHandler(async (_req, res) => {
  res.json(await runAutoSync());
});
