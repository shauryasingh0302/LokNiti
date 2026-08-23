from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class OtpRequestRead(BaseModel):
    otp_id: UUID
    expires_at: datetime
    delivery_status: str
    development_code: str | None = None


class FieldVerificationCreate(BaseModel):
    otp_id: UUID
    otp: str = Field(pattern=r"^\d{6}$")
    media_asset_id: UUID
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    notes: str | None = Field(default=None, max_length=2000)


class NotificationRead(BaseModel):
    id: UUID
    channel: str
    event_type: str
    title: str
    body: str
    read: bool
    delivery_status: str
    created_at: datetime


class IncubationCreate(BaseModel):
    venture_name: str = Field(min_length=3, max_length=180)
    executive_summary: str = Field(min_length=20, max_length=5000)
    readiness_level: int = Field(ge=1, le=9)
    intellectual_property_status: str = Field(min_length=2, max_length=80)
    funding_required: int = Field(default=0, ge=0)
    target_incubator: str | None = Field(default=None, max_length=180)
    submit: bool = False


class IncubationRead(IncubationCreate):
    id: UUID
    project_id: UUID
    status: str
    submitted_by: UUID | None
    created_at: datetime
    updated_at: datetime


class AuditRead(BaseModel):
    id: UUID
    entity_type: str
    entity_id: UUID
    event_type: str
    actor_id: UUID | None
    payload: dict
    created_at: datetime


class GovernmentDashboard(BaseModel):
    challenges_reported: int
    verified_solutions: int
    active_projects: int
    pending_reviews: int
    pending_verifications: int
    pledged_amount: int
    paid_amount: int
    released_tranches: int
    challenges_by_domain: dict[str, int]
    challenges_by_district: dict[str, int]
    projects_by_stage: dict[str, int]
    funding_by_status: dict[str, int]
