from uuid import UUID

from typing import Annotated

from fastapi import APIRouter, Depends, File, Query, UploadFile, status

from app.schemas.challenge import ChallengeCreate, ChallengeRead, Domain
from app.schemas.media import MediaAccessRead, MediaAssetRead, TranscriptionRead
from app.schemas.auth import AuthUser, UserRole
from app.schemas.challenge import ChallengeReview, ReviewQueueItem
from app.core.security import require_roles
from app.services import challenges as service
from app.services import media as media_service
from app.services import reviews as review_service

router = APIRouter()


@router.get("/review-queue", response_model=list[ReviewQueueItem])
def manual_review_queue(
    user: Annotated[AuthUser, Depends(require_roles(UserRole.government, UserRole.admin))],
) -> list[ReviewQueueItem]:
    return review_service.list_review_queue()


@router.post("/{challenge_id}/review", response_model=ChallengeRead)
def decide_challenge_review(
    challenge_id: UUID,
    payload: ChallengeReview,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.government, UserRole.admin))],
) -> ChallengeRead:
    return review_service.review_challenge(challenge_id, payload, user)


@router.post("/{challenge_id}/media", response_model=MediaAssetRead, status_code=status.HTTP_201_CREATED)
async def add_challenge_media(challenge_id: UUID, file: UploadFile = File(...)) -> MediaAssetRead:
    return await media_service.upload_media(challenge_id, file)


@router.get("/{challenge_id}/media", response_model=list[MediaAssetRead])
def challenge_media(challenge_id: UUID) -> list[MediaAssetRead]:
    return media_service.list_media(challenge_id)


@router.post("/{challenge_id}/media/{media_id}/access", response_model=MediaAccessRead)
async def access_challenge_media(
    challenge_id: UUID, media_id: UUID,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.panchayat, UserRole.government, UserRole.admin))],
) -> MediaAccessRead:
    return await media_service.create_access_url(challenge_id, media_id)


@router.post("/{challenge_id}/media/{media_id}/transcribe", response_model=TranscriptionRead)
def transcribe_challenge_media(
    challenge_id: UUID, media_id: UUID,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.government, UserRole.admin))],
) -> TranscriptionRead:
    return media_service.request_transcription(challenge_id, media_id)


@router.post("", response_model=ChallengeRead, status_code=status.HTTP_201_CREATED)
def submit_challenge(payload: ChallengeCreate) -> ChallengeRead:
    """Submit a citizen, PRI, or ULB challenge for analysis and routing."""
    return service.create_challenge(payload)


@router.get("", response_model=list[ChallengeRead])
def browse_challenges(
    domain: Domain | None = None,
    district: str | None = Query(default=None, min_length=2),
) -> list[ChallengeRead]:
    return service.list_challenges(domain=domain, district=district)


@router.get("/{challenge_id}", response_model=ChallengeRead)
def challenge_detail(challenge_id: UUID) -> ChallengeRead:
    return service.get_challenge(challenge_id)
