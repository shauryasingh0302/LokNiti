import { z } from "zod";
import { DOMAINS } from "../../schemas/challenge.schema";

// Provider-agnostic contract for image analysis. Groq is the only provider
// wired up today (see groq.provider.ts); anything that consumes an analysis
// depends on this module, never on Groq directly, so the provider can be
// swapped by changing AI_PROVIDER without touching the media/challenge flow.

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

// Deliberately hedged wording. A vision model can describe what an image
// looks like; it is not a forensic deepfake/provenance detector, so the
// values below are assessments, never verdicts.
export const AUTHENTICITY_ASSESSMENTS = [
  "likely_authentic",
  "potentially_manipulated",
  "uncertain",
] as const;
export type AuthenticityAssessment = (typeof AUTHENTICITY_ASSESSMENTS)[number];

// The shape the model is asked to emit. `domain` is constrained to the
// application's existing Domain enum (schemas/challenge.schema.ts) so a
// response can never carry a category string the database would reject;
// `category` is the free-text human label shown alongside it.
export const imageAnalysisPayloadSchema = z.object({
  is_civic_issue: z.boolean(),
  domain: z.enum(DOMAINS),
  category: z.string().min(1).max(100),
  subcategory: z.string().max(100).nullable().default(null),
  description: z.string().max(600),
  severity: z.enum(SEVERITIES),
  priority_score: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  authenticity_assessment: z.enum(AUTHENTICITY_ASSESSMENTS),
  authenticity_notes: z.string().max(400).nullable().default(null),
  observations: z.array(z.string().max(200)).max(8).default([]),
});
export type ImageAnalysisPayload = z.infer<typeof imageAnalysisPayloadSchema>;

export interface ImageAnalysisInput {
  /** Raw image bytes. Never a filesystem path — providers receive data, not paths. */
  content: Buffer;
  mimeType: string;
  /** Reporter-supplied context, used only as a hint; the model grades the image. */
  challengeTitle?: string;
  challengeDescription?: string;
}

export interface ImageAnalysisResult {
  provider: string;
  model: string;
  payload: ImageAnalysisPayload;
  /** Unmodified provider response, kept for admin/debug surfaces. */
  raw: unknown;
}

export interface ImageAnalysisProvider {
  readonly name: string;
  readonly model: string;
  /** True when the provider has the credentials it needs to run. */
  isConfigured(): boolean;
  analyzeIssueImage(input: ImageAnalysisInput): Promise<ImageAnalysisResult>;
}

// Distinguishes "the provider could not produce a usable result" from a
// programming error, so callers can degrade to AI_ANALYSIS_FAILED instead of
// failing the upload. `reason` is persisted for the retry/manual-review flow.
export type AnalysisFailureReason =
  | "not_configured"
  | "unsupported_media"
  | "timeout"
  | "provider_error"
  | "invalid_response";

export class ImageAnalysisError extends Error {
  constructor(
    readonly reason: AnalysisFailureReason,
    message: string,
  ) {
    super(message);
    this.name = "ImageAnalysisError";
  }
}
