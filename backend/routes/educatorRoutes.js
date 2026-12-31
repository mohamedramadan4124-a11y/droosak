import { Router } from "express";
import { deleteEducator, listEducators, saveEducator } from "../controllers/educatorController.js";
import { requireUser, requireAdmin } from "../middleware/clerkauth.js";

const router = Router();
router.get("/", listEducators);
router.post("/", requireUser, requireAdmin, saveEducator);
router.put("/:id", requireUser, requireAdmin, saveEducator);
router.delete("/:id", requireUser, requireAdmin, deleteEducator);

export default router;