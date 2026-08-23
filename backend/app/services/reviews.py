from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select

from app.db.base import ChallengeRecord, UserProfile
from app.db.session import SessionLocal
from app.repositories.postgres import challenge_from_record
from app.schemas.auth import AuthUser
from app.schemas.challenge import ChallengeRead, ChallengeReview, ChallengeStatus, ReviewDecision, ReviewQueueItem
from app.services import audit


def list_review_queue() -> list[ReviewQueueItem]:
    with SessionLocal() as session:
        rows = session.scalars(
            select(ChallengeRecord).where(ChallengeRecord.review_status == "pending")
            .order_by(ChallengeRecord.priority_score.desc(), ChallengeRecord.created_at)
        ).all()
        return [ReviewQueueItem(challenge=challenge_from_record(row), reason=row.review_reason,
                                review_status=row.review_status) for row in rows]


def review_challenge(challenge_id: UUID, payload: ChallengeReview, user: AuthUser) -> ChallengeRead:
    if payload.decision == ReviewDecision.merge_duplicate and not payload.duplicate_of:
        raise HTTPException(status_code=422, detail="duplicate_of is required when merging")
    with SessionLocal.begin() as session:
        row = session.get(ChallengeRecord, challenge_id)
        if not row:
            raise HTTPException(status_code=404, detail="Challenge not found")
        if payload.duplicate_of and not session.get(ChallengeRecord, payload.duplicate_of):
            raise HTTPException(status_code=404, detail="Duplicate target not found")
        profile = session.get(UserProfile, UUID(user.id))
        row.review_notes = payload.notes
        row.reviewed_by = profile.id if profile else None
        row.reviewed_at = datetime.now(UTC)
        row.needs_manual_review = False
        row.review_status = payload.decision.value
        if payload.decision == ReviewDecision.approve:
            row.status = ChallengeStatus.verified.value
        elif payload.decision == ReviewDecision.reject:
            row.status = "rejected"
        else:
            row.duplicate_of = payload.duplicate_of
            row.status = "duplicate"
        audit.record(session, "challenge", challenge_id, f"review_{payload.decision.value}", UUID(user.id),
                     {"notes": payload.notes, "duplicate_of": str(payload.duplicate_of) if payload.duplicate_of else None})
        session.flush()
        result = challenge_from_record(row)
    return result
