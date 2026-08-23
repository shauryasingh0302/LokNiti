from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, Field


class Domain(StrEnum):
    education = "education"
    healthcare = "healthcare"
    agriculture = "agriculture"
    water_management = "water_management"
    sanitation = "sanitation"
    environment = "environment"
    rural_livelihoods = "rural_livelihoods"
    accessibility = "accessibility"
    urban_infrastructure = "urban_infrastructure"
    public_service_delivery = "public_service_delivery"


class ChallengeStatus(StrEnum):
    received = "received"
    under_review = "under_review"
    verified = "verified"
    matched = "matched"
    claimed = "claimed"
    resolved = "resolved"
    rejected = "rejected"
    duplicate = "duplicate"


class Location(BaseModel):
    district: str = Field(min_length=2, max_length=80)
    locality: str = Field(min_length=2, max_length=120)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class ChallengeCreate(BaseModel):
    title: str = Field(min_length=5, max_length=160)
    description: str = Field(min_length=10, max_length=4000)
    language: str = Field(default="hi", max_length=20)
    reporter_name: str | None = Field(default=None, max_length=100)
    reporter_phone: str | None = Field(default=None, pattern=r"^[6-9]\d{9}$")
    location: Location
    media_urls: list[str] = Field(default_factory=list, max_length=8)


class AIAnalysis(BaseModel):
    domain: Domain
    priority_score: int = Field(ge=0, le=100)
    confidence: float = Field(ge=0, le=1)
    duplicate_of: UUID | None = None
    needs_manual_review: bool = False


class ReviewDecision(StrEnum):
    approve = "approve"
    reject = "reject"
    merge_duplicate = "merge_duplicate"


class ChallengeReview(BaseModel):
    decision: ReviewDecision
    notes: str = Field(min_length=3, max_length=2000)
    duplicate_of: UUID | None = None


class ReviewQueueItem(BaseModel):
    challenge: "ChallengeRead"
    reason: str | None = None
    review_status: str


class ChallengeRead(ChallengeCreate):
    id: UUID
    reference: str
    status: ChallengeStatus
    analysis: AIAnalysis
    created_at: datetime
    updated_at: datetime
