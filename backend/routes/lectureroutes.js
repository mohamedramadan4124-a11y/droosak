import { Router } from "express";
import { addCodes, deleteLecture, exportCodes, getLectures, getVideo, saveLecture, unlockLecture } from "../controllers/lecturecontroller.js";
import { requireUser, requireAdmin } from "../middleware/clerkauth.js";

const router = Router();
router.get("/", getLectures);
router.post("/", requireUser, requireAdmin, saveLecture);
router.put("/:id", requireUser, requireAdmin, saveLecture);
router.delete("/:id", requireUser, requireAdmin, deleteLecture);
router.get("/:id/codes", requireUser, requireAdmin, exportCodes);
router.post("/:id/codes", requireUser, requireAdmin, addCodes);
router.get("/:id/video", requireUser, getVideo);
router.post("/:id/unlock", requireUser, unlockLecture);

export default router;