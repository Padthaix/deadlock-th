import { Router } from "express";
import { deleteChange, updateChange } from "../controllers/change.controller";
import { createSuggestion } from "../controllers/suggestion.controller";
import { requireAdmin } from "../middlewares/requireAdmin";

export const changeRouter = Router();
// ผู้ใช้ทั่วไป: เสนอคำแปล (รอผู้ดูแลอนุมัติ)
changeRouter.post("/:id/suggestions", createSuggestion);
// ผู้ดูแล: แก้/ลบบรรทัดโดยตรง
changeRouter.patch("/:id", requireAdmin, updateChange);
changeRouter.delete("/:id", requireAdmin, deleteChange);
