import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { env } from "../config/env";

/** Prisma Client ตัวเดียวใช้ทั้งแอป (Type-safe query) เชื่อม PostgreSQL ผ่าน driver adapter */
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});
