import db, { Prisma } from "@repo/database";
import type { ChallengeCreateInput } from "../schemas/challenge.schema";

// Mirrors backend/app/repositories/postgres.py's challenge_from_record: the
// FastAPI backend's ChallengeRead nests flat DB columns into location/analysis
// objects, and that response shape is preserved here as the API contract.
export interface ChallengeRecord {
  id: string;
  reference: string;
  title: string;
  description: string;
  language: string;
  reporter_name: string | null;
  reporter_phone: string | null;
  /**
   * Owning account, or null for anonymous/legacy reports. Internal only —
   * services strip this before responding (it is identity, not report data);
   * they expose the derived `can_delete` flag instead.
   */
  reporter_id: string | null;
  location: {
    district: string;
    locality: string;
    latitude: number | null;
    longitude: number | null;
  };
  media_urls: string[];
  status: string;
  analysis: {
    domain: string;
    priority_score: number;
    confidence: number;
    duplicate_of: string | null;
    needs_manual_review: boolean;
  };
  created_at: Date;
  updated_at: Date;
}

type ChallengeRow = Awaited<ReturnType<typeof db.challenge.findFirstOrThrow>>;

function toChallengeRecord(row: ChallengeRow): ChallengeRecord {
  return {
    id: row.id,
    reference: row.reference,
    title: row.title,
    description: row.description,
    language: row.language,
    reporter_name: row.reporterName,
    reporter_phone: row.reporterPhone,
    reporter_id: row.reporterId,
    location: {
      district: row.district,
      locality: row.locality,
      latitude: row.latitude,
      longitude: row.longitude,
    },
    media_urls: (row.mediaUrls as string[] | null) ?? [],
    status: row.status,
    analysis: {
      domain: row.domain,
      priority_score: row.priorityScore,
      confidence: row.confidence,
      duplicate_of: row.duplicateOfId,
      needs_manual_review: row.needsManualReview,
    },
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  };
}

export async function listAllChallenges(): Promise<ChallengeRecord[]> {
  const rows = await db.challenge.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map(toChallengeRecord);
}

export async function listChallenges(filters: {
  domain?: string;
  district?: string;
  reporterId?: string;
}): Promise<ChallengeRecord[]> {
  const rows = await db.challenge.findMany({
    where: {
      ...(filters.domain ? { domain: filters.domain } : {}),
      ...(filters.district
        ? { district: { equals: filters.district, mode: "insensitive" } }
        : {}),
      ...(filters.reporterId ? { reporterId: filters.reporterId } : {}),
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toChallengeRecord);
}

export async function findChallengeById(id: string): Promise<ChallengeRecord | null> {
  const row = await db.challenge.findUnique({ where: { id } });
  return row ? toChallengeRecord(row) : null;
}

export interface CreateChallengeParams {
  id: string;
  reference: string;
  status: string;
  /** Signed-in submitter, or null when the report is filed anonymously. */
  reporterId: string | null;
  input: ChallengeCreateInput;
  analysis: {
    domain: string;
    priorityScore: number;
    confidence: number;
    duplicateOfId: string | null;
    needsManualReview: boolean;
  };
}

// Replicates save_challenge's review_status/review_reason side effects from
// backend/app/repositories/postgres.py: a challenge flagged for manual review
// starts life with review_status "pending" and an explanatory reason.
export async function createChallengeRecord(
  params: CreateChallengeParams,
): Promise<ChallengeRecord> {
  const { input, analysis } = params;
  const reviewStatus = analysis.needsManualReview ? "pending" : "not_required";
  const reviewReason = analysis.duplicateOfId
    ? `Possible duplicate of ${analysis.duplicateOfId}`
    : analysis.needsManualReview
      ? "Low-confidence automated categorization"
      : null;

  const row = await db.challenge.create({
    data: {
      id: params.id,
      reference: params.reference,
      title: input.title,
      description: input.description,
      language: input.language,
      reporterId: params.reporterId,
      reporterName: input.reporter_name ?? null,
      reporterPhone: input.reporter_phone ?? null,
      district: input.location.district,
      locality: input.location.locality,
      latitude: input.location.latitude ?? null,
      longitude: input.location.longitude ?? null,
      mediaUrls: input.media_urls,
      status: params.status,
      domain: analysis.domain,
      priorityScore: analysis.priorityScore,
      confidence: analysis.confidence,
      duplicateOfId: analysis.duplicateOfId,
      needsManualReview: analysis.needsManualReview,
      reviewStatus,
      reviewReason,
    },
  });
  return toChallengeRecord(row);
}

// Ported from backend/app/services/reviews.py.
export interface ReviewQueueEntry {
  challenge: ChallengeRecord;
  reason: string | null;
  review_status: string;
}

export async function listReviewQueue(): Promise<ReviewQueueEntry[]> {
  const rows = await db.challenge.findMany({
    where: { reviewStatus: "pending" },
    orderBy: [{ priorityScore: "desc" }, { createdAt: "asc" }],
  });
  return rows.map((row) => ({
    challenge: toChallengeRecord(row),
    reason: row.reviewReason,
    review_status: row.reviewStatus,
  }));
}

export interface ApplyReviewParams {
  challengeId: string;
  decision: string;
  notes: string;
  duplicateOf: string | null;
  reviewerId: string;
}

// review_status is deliberately set to the raw decision string ("approve" /
// "reject" / "merge_duplicate"), matching backend/app/services/reviews.py's
// `row.review_status = payload.decision.value` — not the resulting challenge
// status ("verified" / "rejected" / "duplicate"), which is stored separately.
export async function applyChallengeReview(
  tx: Prisma.TransactionClient,
  params: ApplyReviewParams,
): Promise<ChallengeRecord> {
  const status =
    params.decision === "approve" ? "verified" : params.decision === "reject" ? "rejected" : "duplicate";
  const row = await tx.challenge.update({
    where: { id: params.challengeId },
    data: {
      reviewNotes: params.notes,
      reviewedById: params.reviewerId,
      reviewedAt: new Date(),
      needsManualReview: false,
      reviewStatus: params.decision,
      status,
      ...(params.decision === "merge_duplicate" ? { duplicateOfId: params.duplicateOf } : {}),
    },
  });
  return toChallengeRecord(row);
}

// Everything a deletion decision needs, without loading the whole record.
export interface ChallengeDeletionContext {
  id: string;
  reference: string;
  title: string;
  reporterId: string | null;
  /** Set once a faculty team has claimed the report and opened a project. */
  projectId: string | null;
  /** storage_path of every uploaded evidence file, for cleanup after delete. */
  storagePaths: string[];
}

export async function findChallengeForDeletion(
  id: string,
): Promise<ChallengeDeletionContext | null> {
  const row = await db.challenge.findUnique({
    where: { id },
    select: {
      id: true,
      reference: true,
      title: true,
      reporterId: true,
      project: { select: { id: true } },
      mediaAssets: { select: { storagePath: true } },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference,
    title: row.title,
    reporterId: row.reporterId,
    projectId: row.project?.id ?? null,
    storagePaths: row.mediaAssets.map((asset) => asset.storagePath),
  };
}

// Media assets (and their AI analyses) and supports are removed by ON DELETE
// CASCADE. The self-referential duplicate_of FK is not cascading, so any
// report previously merged into this one is detached first — otherwise the
// delete fails on a foreign key violation. Those reports stay, unlinked.
export async function deleteChallengeRecord(
  tx: Prisma.TransactionClient,
  challengeId: string,
): Promise<void> {
  await tx.challenge.updateMany({
    where: { duplicateOfId: challengeId },
    data: { duplicateOfId: null },
  });
  await tx.challenge.delete({ where: { id: challengeId } });
}
