import { Router } from "express";
import multer from "multer";
import {
  accessChallengeMedia,
  addChallengeMedia,
  analyzeChallengeMedia,
  challengeMedia,
  downloadMediaFile,
  transcribeChallengeMedia,
} from "../controllers/media.controller";
import { requireRoles } from "../middleware/auth";
import { config } from "../config";

const upload = multer({
  storage: multer.memoryStorage(),
  // +1 so an over-limit upload is rejected by our own explicit size check
  // (matching the source's "read maxBytes+1 then compare" pattern) rather
  // than silently truncated by multer.
  limits: { fileSize: config.maxUploadMb * 1024 * 1024 + 1 },
});

// Nested under /api/challenges/:challengeId/media (mergeParams so
// req.params.challengeId is visible here). Ported from the media-related
// endpoints in backend/app/api/routes/challenges.py.
export const challengeMediaRouter = Router({ mergeParams: true });

// No auth on upload — matches the source router, which left this endpoint
// open (flagged in the migration audit as a likely gap even in the source).
challengeMediaRouter.post("/", upload.single("file"), addChallengeMedia);
challengeMediaRouter.get("/", challengeMedia);
challengeMediaRouter.post(
  "/:mediaId/access",
  requireRoles("faculty", "panchayat", "government", "admin"),
  accessChallengeMedia,
);
// Re-runs AI image analysis for one asset. Analysis already runs inline on
// upload; this is the retry path for a failed attempt, so it is restricted to
// the same reviewer roles that act on the result.
challengeMediaRouter.post(
  "/:mediaId/analyze",
  requireRoles("faculty", "panchayat", "government", "admin"),
  analyzeChallengeMedia,
);
challengeMediaRouter.post(
  "/:mediaId/transcribe",
  requireRoles("faculty", "government", "admin"),
  transcribeChallengeMedia,
);

// Standalone signed-file endpoint backing createAccessUrl's returned link —
// replaces Supabase Storage's signed URL redirect target.
export const mediaFileRouter = Router();
mediaFileRouter.get("/:mediaId/file", downloadMediaFile);
