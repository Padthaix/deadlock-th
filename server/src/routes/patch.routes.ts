import { Router } from "express";
import { createPatch, deletePatch, getPatch, listPatches, updatePatch } from "../controllers/patch.controller";
import { createChange } from "../controllers/change.controller";
import { requireAdmin } from "../middlewares/requireAdmin";

export const patchRouter = Router();

patchRouter.get("/", listPatches);
patchRouter.get("/:id", getPatch);

// แก้ข้อมูลโดยตรงได้เฉพาะผู้ดูแล
patchRouter.post("/", requireAdmin, createPatch);
patchRouter.patch("/:id", requireAdmin, updatePatch);
patchRouter.delete("/:id", requireAdmin, deletePatch);

// บรรทัดการเปลี่ยนแปลงในแพตช์
patchRouter.post("/:patchId/changes", requireAdmin, createChange);
