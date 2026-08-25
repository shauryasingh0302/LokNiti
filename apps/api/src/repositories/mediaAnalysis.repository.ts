import db, { Prisma } from "@repo/database";

// Wire shape for a persisted AI analysis of one media asset. snake_case to
// match the rest of the media API (see media.repository.ts).
export interface MediaAnalysisRecord {
  media_id: string;
  provider: string;
  model: string;
  /** "completed" | "failed" | "skipped" */
  status: string;
  /** Domain enum value from schemas/challenge.schema.ts, not free text. */
  category: string | null;
  severity: string | null;
  confidence: number | null;
  priority_score: number | null;
  /** "likely_authentic" | "potentially_manipulated" | "uncertain" */
  authenticity: string | null;
  duplicate_likelihood: number | null;
  failure_reason: string | null;
  observations: string[];
  is_civic_issue: boolean | null;
  summary: string | null;
  subcategory: string | null;
  analyzed_at: Date;
}

// Everything above plus the untouched provider response. Only surfaced to
// reviewer roles (see media.service.ts); citizens get MediaAnalysisRecord.
export interface MediaAnalysisRecordWithRaw extends MediaAnalysisRecord {
  raw_result: unknown;
}

type AnalysisRow = Awaited<ReturnType<typeof db.mediaAnalysis.findFirstOrThrow>>;

// is_civic_issue / summary / subcategory have no dedicated columns — they
// live in raw_result.normalized, written by upsertMediaAnalysis below.
function normalizedField<T>(row: AnalysisRow, key: string): T | null {
  const raw = row.rawResult as Record<string, unknown> | null;
  const normalized = raw?.["normalized"] as Record<string, unknown> | undefined;
  const value = normalized?.[key];
  return value === undefined ? null : (value as T);
}

function toRecord(row: AnalysisRow): MediaAnalysisRecord {
  return {
    media_id: row.mediaAssetId,
    provider: row.provider,
    model: row.model,
    status: row.status,
    category: row.category,
    severity: row.severity,
    confidence: row.confidence,
    priority_score: row.priorityScore,
    authenticity: row.authenticity,
    duplicate_likelihood: row.duplicateLikelihood,
    failure_reason: row.failureReason,
    observations: Array.isArray(row.observations) ? (row.observations as string[]) : [],
    is_civic_issue: normalizedField<boolean>(row, "is_civic_issue"),
    summary: normalizedField<string>(row, "description"),
    subcategory: normalizedField<string>(row, "subcategory"),
    analyzed_at: row.analyzedAt,
  };
}

function toRecordWithRaw(row: AnalysisRow): MediaAnalysisRecordWithRaw {
  return { ...toRecord(row), raw_result: row.rawResult };
}

export interface UpsertMediaAnalysisParams {
  mediaAssetId: string;
  provider: string;
  model: string;
  status: string;
  category?: string | null;
  severity?: string | null;
  confidence?: number | null;
  priorityScore?: number | null;
  authenticity?: string | null;
  duplicateLikelihood?: number | null;
  failureReason?: string | null;
  observations?: string[];
  rawResult?: unknown;
  /** Validated provider payload, stored under raw_result.normalized. */
  normalized?: Record<string, unknown> | null;
}

// One analysis row per media asset (media_asset_id is unique), so a retry
// overwrites the previous attempt rather than accumulating history.
export async function upsertMediaAnalysis(
  params: UpsertMediaAnalysisParams,
): Promise<MediaAnalysisRecordWithRaw> {
  const data = {
    provider: params.provider,
    model: params.model,
    status: params.status,
    category: params.category ?? null,
    severity: params.severity ?? null,
    confidence: params.confidence ?? null,
    priorityScore: params.priorityScore ?? null,
    authenticity: params.authenticity ?? null,
    duplicateLikelihood: params.duplicateLikelihood ?? null,
    failureReason: params.failureReason ?? null,
    observations: (params.observations ?? []) as Prisma.InputJsonValue,
    rawResult: {
      ...(params.normalized ? { normalized: params.normalized } : {}),
      ...(params.rawResult === undefined ? {} : { provider_response: params.rawResult }),
    } as Prisma.InputJsonValue,
  };

  const row = await db.mediaAnalysis.upsert({
    where: { mediaAssetId: params.mediaAssetId },
    create: { mediaAssetId: params.mediaAssetId, ...data },
    update: data,
  });
  return toRecordWithRaw(row);
}

export async function findAnalysisByMediaId(
  mediaAssetId: string,
): Promise<MediaAnalysisRecordWithRaw | null> {
  const row = await db.mediaAnalysis.findUnique({ where: { mediaAssetId } });
  return row ? toRecordWithRaw(row) : null;
}

export async function listAnalysesByMediaIds(
  mediaAssetIds: string[],
): Promise<Map<string, MediaAnalysisRecordWithRaw>> {
  if (mediaAssetIds.length === 0) return new Map();
  const rows = await db.mediaAnalysis.findMany({
    where: { mediaAssetId: { in: mediaAssetIds } },
  });
  return new Map(rows.map((row) => [row.mediaAssetId, toRecordWithRaw(row)]));
}

// Groq's visual severity feeds the existing priority score rather than
// replacing it: services/challenges.service.ts already computed the score
// from the report text at creation time, and this only raises it when the
// photograph shows something worse than the text implied. Bounded and
// idempotent-ish (it never lowers an existing score).
export async function applyVisualSeverityToChallenge(
  challengeId: string,
  boost: number,
): Promise<void> {
  if (boost <= 0) return;
  const challenge = await db.challenge.findUnique({
    where: { id: challengeId },
    select: { priorityScore: true },
  });
  if (!challenge) return;
  const next = Math.min(100, challenge.priorityScore + boost);
  if (next === challenge.priorityScore) return;
  await db.challenge.update({ where: { id: challengeId }, data: { priorityScore: next } });
}

// Reuses the existing manual-review mechanism (needs_manual_review /
// review_status / review_reason) instead of introducing a parallel one.
export async function flagChallengeForReview(
  challengeId: string,
  reason: string,
): Promise<void> {
  await db.challenge.update({
    where: { id: challengeId },
    data: { needsManualReview: true, reviewStatus: "pending", reviewReason: reason },
  });
}
