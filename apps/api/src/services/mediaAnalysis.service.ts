import db from "@repo/database";
import logger from "../config/logger";
import { NotFoundError } from "../lib/errors";
import { loadFile } from "../lib/storage";
import { findMediaById, type MediaAssetInternal } from "../repositories/media.repository";
import {
  applyVisualSeverityToChallenge,
  findAnalysisByMediaId,
  flagChallengeForReview,
  upsertMediaAnalysis,
  type MediaAnalysisRecordWithRaw,
} from "../repositories/mediaAnalysis.repository";
import {
  getImageAnalysisProvider,
  ImageAnalysisError,
  type ImageAnalysisPayload,
  type Severity,
} from "./ai";

// Orchestrates AI analysis of a stored media asset: load the bytes, hand
// them to whichever provider AI_PROVIDER selects, validate, persist, and let
// the result feed the *existing* priority and manual-review mechanisms.
//
// Analysis never fails an upload. A provider outage leaves a "failed" row
// with a reason, which the UI renders as "AI analysis unavailable" and a
// reviewer can retry — a fabricated result would be worse than none.

// How much a photograph is allowed to raise the text-derived priority score
// computed in challenges.service.ts. Deliberately small: the image is one
// signal among several, not a replacement for the existing algorithm.
const SEVERITY_BOOST: Record<Severity, number> = {
  low: 0,
  medium: 4,
  high: 8,
  critical: 12,
};

// Below this, the model is telling us it could not really read the image, so
// its judgement must not move priority or flag a report.
const ACTIONABLE_CONFIDENCE = 0.5;

function severityBoost(payload: ImageAnalysisPayload): number {
  if (!payload.is_civic_issue) return 0;
  if (payload.confidence < ACTIONABLE_CONFIDENCE) return 0;
  return SEVERITY_BOOST[payload.severity];
}

// Groq is not asked to guess at duplicates — section 10 of the brief and
// plain honesty both rule that out. This mirrors the existing exact-hash
// duplicate signal already computed during upload (media.service.ts), so the
// column reflects a real check rather than a model's impression.
function duplicateLikelihood(media: MediaAssetInternal): number {
  return media.authenticity_status === "duplicate_evidence" ? 1 : 0;
}

function reviewReasonFor(payload: ImageAnalysisPayload): string | null {
  if (payload.authenticity_assessment === "potentially_manipulated") {
    return `AI media assessment flagged possible manipulation${
      payload.authenticity_notes ? `: ${payload.authenticity_notes}` : ""
    }`;
  }
  if (!payload.is_civic_issue && payload.confidence >= ACTIONABLE_CONFIDENCE) {
    return "AI media assessment: the evidence does not appear to show a civic issue";
  }
  return null;
}

export interface AnalyzeOptions {
  /** Skip the call and reuse a stored successful analysis if one exists. */
  reuseExisting?: boolean;
}

export async function analyzeMediaAsset(
  mediaId: string,
  options: AnalyzeOptions = {},
): Promise<MediaAnalysisRecordWithRaw> {
  const media = await findMediaById(mediaId);
  if (!media) throw new NotFoundError("Media asset not found");
  return analyzeStoredMedia(media, options);
}

export async function analyzeStoredMedia(
  media: MediaAssetInternal,
  options: AnalyzeOptions = {},
): Promise<MediaAnalysisRecordWithRaw> {
  if (options.reuseExisting) {
    const existing = await findAnalysisByMediaId(media.id);
    if (existing && existing.status === "completed") return existing;
  }

  const provider = getImageAnalysisProvider();
  const providerName = provider?.name ?? "none";
  const modelName = provider?.model ?? "none";

  // Only still images go to the vision model. Audio has its own transcription
  // path; video would need frame extraction, which nothing here does yet.
  if (media.media_type !== "image") {
    return upsertMediaAnalysis({
      mediaAssetId: media.id,
      provider: providerName,
      model: modelName,
      status: "skipped",
      failureReason: "unsupported_media",
      duplicateLikelihood: duplicateLikelihood(media),
    });
  }

  if (!provider) {
    return upsertMediaAnalysis({
      mediaAssetId: media.id,
      provider: providerName,
      model: modelName,
      status: "failed",
      failureReason: "not_configured",
      duplicateLikelihood: duplicateLikelihood(media),
    });
  }

  try {
    const challenge = await db.challenge.findUnique({
      where: { id: media.challenge_id },
      select: { title: true, description: true },
    });
    const content = await loadFile(media.storage_path);

    const result = await provider.analyzeIssueImage({
      content,
      mimeType: media.mime_type || "application/octet-stream",
      challengeTitle: challenge?.title,
      challengeDescription: challenge?.description,
    });
    const payload = result.payload;

    const record = await upsertMediaAnalysis({
      mediaAssetId: media.id,
      provider: result.provider,
      model: result.model,
      status: "completed",
      // The provider is constrained to the app's Domain enum, so this is
      // always a value the rest of the system already understands.
      category: payload.domain,
      severity: payload.severity,
      confidence: payload.confidence,
      priorityScore: Math.round(payload.priority_score),
      authenticity: payload.authenticity_assessment,
      duplicateLikelihood: duplicateLikelihood(media),
      observations: payload.observations,
      normalized: payload as unknown as Record<string, unknown>,
      rawResult: result.raw,
    });

    await applyVisualSeverityToChallenge(media.challenge_id, severityBoost(payload));
    const reviewReason = reviewReasonFor(payload);
    if (reviewReason) await flagChallengeForReview(media.challenge_id, reviewReason);

    return record;
  } catch (error) {
    const reason = error instanceof ImageAnalysisError ? error.reason : "provider_error";
    const message = error instanceof Error ? error.message : String(error);
    logger.warn(
      { mediaId: media.id, provider: providerName, reason, err: message },
      "media image analysis failed",
    );
    return upsertMediaAnalysis({
      mediaAssetId: media.id,
      provider: providerName,
      model: modelName,
      status: "failed",
      failureReason: reason,
      duplicateLikelihood: duplicateLikelihood(media),
      rawResult: { error: message.slice(0, 1000) },
    });
  }
}
