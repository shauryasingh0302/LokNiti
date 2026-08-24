import express, { Router } from "express";
import {
  createPledge,
  decidePaymentProof,
  decideTranche,
  pledgeTranches,
  projectPledges,
  razorpayWebhook,
  requestTranche,
  submitPaymentProof,
} from "../controllers/funding.controller";
import {
  projectSchemeMatches,
  runSchemeMatch,
} from "../controllers/schemes.controller";
import { requireRoles } from "../middleware/auth";

// Ported from backend/app/api/routes/funding.py. Mounted at /api/funding.
const router = Router();

router.post(
  "/projects/:projectId/pledges",
  requireRoles("industry", "admin"),
  createPledge,
);
router.get("/projects/:projectId/pledges", projectPledges);
router.post(
  "/pledges/:pledgeId/payment-proof",
  requireRoles("industry", "admin"),
  submitPaymentProof,
);
router.post(
  "/pledges/:pledgeId/payment-proof/decision",
  requireRoles("admin"),
  decidePaymentProof,
);
router.post(
  "/pledges/:pledgeId/tranches",
  requireRoles("faculty", "admin"),
  requestTranche,
);
router.get("/pledges/:pledgeId/tranches", pledgeTranches);
router.post(
  "/pledges/:pledgeId/tranches/:trancheId/decision",
  requireRoles("industry", "admin"),
  decideTranche,
);
router.post(
  "/projects/:projectId/scheme-matches",
  requireRoles("faculty", "government", "admin"),
  runSchemeMatch,
);
router.get("/projects/:projectId/scheme-matches", projectSchemeMatches);

export default router;

// Mounted separately, BEFORE express.json() in app.ts — Razorpay's webhook
// signature is an HMAC over the raw request body, which express.json() would
// otherwise have already consumed and reserialized (changing the bytes).
export const razorpayWebhookRouter = Router();
razorpayWebhookRouter.post(
  "/razorpay/webhook",
  express.raw({ type: "*/*" }),
  razorpayWebhook,
);
