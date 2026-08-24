import { Router } from "express";
import { governmentDashboard, publicScorecard } from "../controllers/dashboard.controller";
import { requireRoles } from "../middleware/auth";

// Ported from backend/app/api/routes/dashboard.py. Mounted at /api/dashboard.
const router = Router();

router.get("/public-scorecard", publicScorecard);
router.get("/government", requireRoles("government", "admin"), governmentDashboard);

export default router;
