import "dotenv/config";

/** ค่าคอนฟิกที่อ่านจากไฟล์ .env (ผ่าน dotenv) */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const env = {
  DATABASE_URL: required("DATABASE_URL"),
  PORT: Number(process.env.PORT ?? 4000),
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  /** รหัสผู้ดูแล ใช้อนุมัติคำแปลและแก้ข้อมูลโดยตรง (ถ้าไม่ตั้ง จะไม่มีใครแก้ข้อมูลได้) */
  ADMIN_KEY: process.env.ADMIN_KEY?.trim() || null,
  /** ระบบอัปเดตอัตโนมัติ: ดึงแพตช์จาก Steam + แปลอัตโนมัติ (ปิดได้ด้วย AUTO_SYNC=false) */
  AUTO_SYNC: process.env.AUTO_SYNC !== "false",
  /** ดึงแพตช์ย้อนหลังตั้งแต่วันนี้ (ค่าเริ่มต้น: ย้อนหลัง 1 ปีจากวันทำโปรเจกต์) */
  SYNC_SINCE: new Date(process.env.SYNC_SINCE ?? "2025-11-30"),
  SYNC_INTERVAL_MINUTES: Math.max(5, Number(process.env.SYNC_INTERVAL_MINUTES ?? 30)),
} as const;
