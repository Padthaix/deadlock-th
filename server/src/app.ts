import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { apiRouter } from "./routes";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

/** หน้าเว็บที่ build แล้ว (client/dist) ใช้ตอน deploy ให้ API กับเว็บอยู่โดเมนเดียวกัน */
const CLIENT_DIST = path.resolve(process.cwd(), "../client/dist");

export function createApp() {
  const app = express();

  // Essential middlewares
  app.use(cors({ origin: env.CLIENT_ORIGIN }));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", apiRouter);

  // production: เสิร์ฟหน้าเว็บ และส่ง index.html ให้ทุก path ที่ไม่ใช่ /api (React Router จัดการต่อ)
  if (existsSync(path.join(CLIENT_DIST, "index.html"))) {
    app.use(express.static(CLIENT_DIST, { maxAge: "1h" }));
    app.get(/^\/(?!api(\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, "index.html"));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
