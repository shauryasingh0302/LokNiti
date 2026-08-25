import { Router } from "express";
import {
  browseChallenges,
  challengeDetail,
  deleteChallenge,
  submitChallenge,
  supportChallenge,
  unsupportChallenge,
} from "../controllers/challenges.controller";
import { decideChallengeReview, manualReviewQueue } from "../controllers/reviews.controller";
import { requireAuth, requireRoles } from "../middleware/auth";
import { challengeMediaRouter } from "./media.routes";

const router = Router();

router.post("/", submitChallenge);
router.get("/", browseChallenges);
router.get("/review-queue", requireRoles("government", "admin"), manualReviewQueue);
router.post("/:challengeId/review", requireRoles("government", "admin"), decideChallengeReview);
router.use("/:challengeId/media", challengeMediaRouter);

// Support/Upvote endpoints
router.post("/:challengeId/support", requireAuth, supportChallenge);
router.delete("/:challengeId/support", requireAuth, unsupportChallenge);

router.get("/:challengeId", challengeDetail);
router.delete("/:challengeId", requireAuth, deleteChallenge);

export default router;
