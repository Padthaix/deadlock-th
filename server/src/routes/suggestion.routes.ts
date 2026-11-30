import { Router } from "express";
import { approveSuggestion, listSuggestions, rejectSuggestion } from "../controllers/suggestion.controller";
import { requireAdmin } from "../middlewares/requireAdmin";

/** ทุก route ในนี้สำหรับผู้ดูแลเท่านั้น (การเสนอคำแปลอยู่ที่ POST /api/changes/:id/suggestions) */
export const suggestionRouter = Router();
suggestionRouter.use(requireAdmin);
suggestionRouter.get("/", listSuggestions);
suggestionRouter.post("/:id/approve", approveSuggestion);
suggestionRouter.post("/:id/reject", rejectSuggestion);
