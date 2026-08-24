import { Router } from "express";
import {
  createOffer,
  offers,
  partners,
  registerPartner,
} from "../controllers/marketplace.controller";
import { requireRoles } from "../middleware/auth";

// Ported from backend/app/api/routes/marketplace.py. Mounted at /api/marketplace.
const router = Router();

router.get("/partners", partners);
router.post("/partners", requireRoles("industry", "admin"), registerPartner);
router.get("/offers", offers);
router.post("/partners/:partnerId/offers", requireRoles("industry", "admin"), createOffer);

export default router;
