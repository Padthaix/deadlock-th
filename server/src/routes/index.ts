import { Router } from "express";
import { patchRouter } from "./patch.routes";
import { changeRouter } from "./change.routes";
import { heroRouter } from "./hero.routes";
import { suggestionRouter } from "./suggestion.routes";
import { listItems } from "../controllers/item.controller";
import { getOverview } from "../controllers/patch.controller";
import { syncNow, syncStatus } from "../controllers/external.controller";
import { requireAdmin } from "../middlewares/requireAdmin";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});
apiRouter.get("/stats", getOverview);
apiRouter.use("/patches", patchRouter);
apiRouter.use("/changes", changeRouter);
apiRouter.use("/heroes", heroRouter);
apiRouter.get("/items", listItems);

// คำแปลที่ผู้ใช้เสนอ (ผู้ดูแลตรวจ)
apiRouter.use("/suggestions", suggestionRouter);
// เช็กว่ารหัสผู้ดูแลถูกต้อง (ใช้ตอนเข้าหน้าทีมแปล)
apiRouter.get("/admin/check", requireAdmin, (_req, res) => {
  res.status(204).end();
});

// ระบบอัปเดตอัตโนมัติ (ดึงแพตช์จาก Steam ทุก 30 นาที + แปลอัตโนมัติ)
apiRouter.get("/sync/status", syncStatus);
apiRouter.post("/sync/run", requireAdmin, syncNow);
