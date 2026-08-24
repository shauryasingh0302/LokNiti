import { Router } from "express";
import {
  browseChallenges,
  challengeDetail,
  submitChallenge,
} from "../controllers/challenges.controller";
import { decideChallengeReview, manualReviewQueue } from "../controllers/reviews.controller";
import { requireRoles } from "../middleware/auth";
import { challengeMediaRouter } from "./media.routes";

// Ported from backend/app/api/routes/challenges.py. Mounted at /api/challenges
// (apps/api's existing convention drops FastAPI's "/api/v1" version prefix,
// matching how /api/health and /api/auth are already mounted here).
const router = Router();

router.post("/", submitChallenge);
router.get("/", browseChallenges);
// Literal "/review-queue" must be registered before the "/:challengeId"
// param route below, or Express would match it as challengeId="review-queue".
router.get("/review-queue", requireRoles("government", "admin"), manualReviewQueue);
router.post("/:challengeId/review", requireRoles("government", "admin"), decideChallengeReview);
router.use("/:challengeId/media", challengeMediaRouter);
router.get("/:challengeId", challengeDetail);

export default router;
