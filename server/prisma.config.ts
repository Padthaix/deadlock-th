import "dotenv/config";
import { defineConfig, env } from "prisma/config";

/** คอนฟิกของ Prisma CLI (migrate, seed, studio) */
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
