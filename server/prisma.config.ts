import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * คอนฟิกของ Prisma CLI (migrate, seed, studio)
 * `prisma generate` ไม่ต้องต่อฐานข้อมูล จึงใส่ค่าสำรองไว้ ให้ build ผ่านแม้ยังไม่มี DATABASE_URL
 */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "postgresql://placeholder:placeholder@localhost:5432/placeholder",
  },
});
