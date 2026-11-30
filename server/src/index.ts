import { env } from "./config/env";
import { createApp } from "./app";
import { prisma } from "./lib/prisma";
import { startAutoSync } from "./services/autoSync";

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`🚀 Deadlock TH API พร้อมใช้งานที่ http://localhost:${env.PORT}/api`);
  startAutoSync();
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
