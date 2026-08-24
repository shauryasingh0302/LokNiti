import { Router } from "express";
import {
  auditTrail,
  incubationPipeline,
  myNotifications,
  prepareIncubation,
  readNotification,
} from "../controllers/governance.controller";
import { requireAuth, requireRoles } from "../middleware/auth";

// Ported from backend/app/api/routes/governance.py. Mounted at /api/governance.
const router = Router();

router.get("/notifications", requireAuth, myNotifications);
router.post("/notifications/:notificationId/read", requireAuth, readNotification);
router.put(
  "/projects/:projectId/incubation",
  requireRoles("faculty", "admin"),
  prepareIncubation,
);
router.get(
  "/incubation",
  requireRoles("faculty", "industry", "government", "admin"),
  incubationPipeline,
);
router.get("/audit", requireRoles("government", "admin"), auditTrail);

export default router;
