import { z } from "zod";

// Ported from backend/app/schemas/challenge.py. Wire-format field names are
// kept snake_case (title, reporter_name, media_urls, ...) to preserve the
// source API contract, even though internal TS/Prisma fields are camelCase.
export const DOMAINS = [
  "education",
  "healthcare",
  "agriculture",
  "water_management",
  "sanitation",
  "environment",
  "rural_livelihoods",
  "accessibility",
  "urban_infrastructure",
  "public_service_delivery",
] as const;
export type Domain = (typeof DOMAINS)[number];

export const CHALLENGE_STATUSES = [
  "received",
  "under_review",
  "verified",
  "matched",
  "claimed",
  "resolved",
  "rejected",
  "duplicate",
] as const;
export type ChallengeStatus = (typeof CHALLENGE_STATUSES)[number];

export const REVIEW_DECISIONS = ["approve", "reject", "merge_duplicate"] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export const locationSchema = z.object({
  district: z.string().min(2).max(80),
  locality: z.string().min(2).max(120),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});
export type LocationInput = z.infer<typeof locationSchema>;

export const challengeCreateSchema = z.object({
  title: z.string().min(5).max(160),
  description: z.string().min(10).max(4000),
  language: z.string().max(20).default("hi"),
  reporter_name: z.string().max(100).nullable().optional(),
  reporter_phone: z
    .string()
    .regex(/^[6-9]\d{9}$/)
    .nullable()
    .optional(),
  location: locationSchema,
  media_urls: z.array(z.string()).max(8).default([]),
});
export type ChallengeCreateInput = z.infer<typeof challengeCreateSchema>;

export const browseChallengesQuerySchema = z.object({
  domain: z.enum(DOMAINS).optional(),
  district: z.string().min(2).optional(),
  // Restrict the listing to reports filed by the requesting account. Resolved
  // from the session's reporter_id, never from reporter_name/reporter_phone —
  // those are self-declared free text on an endpoint that also accepts
  // anonymous submissions (see canDelete in challenges.service.ts).
  mine: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const challengeReviewSchema = z.object({
  decision: z.enum(REVIEW_DECISIONS),
  notes: z.string().min(3).max(2000),
  duplicate_of: z.string().nullable().optional(),
});
export type ChallengeReviewInput = z.infer<typeof challengeReviewSchema>;
