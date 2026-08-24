import db from "@repo/database";
import { HttpError, NotFoundError } from "../lib/errors";
import { recordAuditEvent } from "../repositories/audit.repository";
import {
  applyChallengeReview,
  listReviewQueue as listReviewQueueFromRepo,
  type ChallengeRecord,
  type ReviewQueueEntry,
} from "../repositories/challenges.repository";
import type { ChallengeReviewInput } from "../schemas/challenge.schema";

// Ported from backend/app/services/reviews.py.
export async function listReviewQueue(): Promise<ReviewQueueEntry[]> {
  return listReviewQueueFromRepo();
}

export async function reviewChallenge(
  challengeId: string,
  payload: ChallengeReviewInput,
  reviewerId: string,
): Promise<ChallengeRecord> {
  if (payload.decision === "merge_duplicate" && !payload.duplicate_of) {
    throw new HttpError(422, "duplicate_of is required when merging");
  }

  return db.$transaction(async (tx) => {
    const existing = await tx.challenge.findUnique({ where: { id: challengeId } });
    if (!existing) throw new NotFoundError("Challenge not found");

    if (payload.duplicate_of) {
      const target = await tx.challenge.findUnique({ where: { id: payload.duplicate_of } });
      if (!target) throw new NotFoundError("Duplicate target not found");
    }

    const updated = await applyChallengeReview(tx, {
      challengeId,
      decision: payload.decision,
      notes: payload.notes,
      duplicateOf: payload.duplicate_of ?? null,
      reviewerId,
    });

    await recordAuditEvent(tx, {
      entityType: "challenge",
      entityId: challengeId,
      eventType: `review_${payload.decision}`,
      actorId: reviewerId,
      payload: { notes: payload.notes, duplicate_of: payload.duplicate_of ?? null },
    });

    return updated;
  });
}
