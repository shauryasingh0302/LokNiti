from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, HttpUrl


class OfferType(StrEnum):
    funding = "funding"
    mentorship = "mentorship"
    lab_access = "lab_access"
    equipment = "equipment"
    co_development = "co_development"


class PartnerCreate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    sector: str = Field(min_length=2, max_length=100)
    capabilities: list[str] = Field(default_factory=list, max_length=20)
    contribution_types: list[OfferType] = Field(default_factory=list, max_length=10)
    districts: list[str] = Field(default_factory=list, max_length=30)
    website: HttpUrl | None = None


class PartnerRead(PartnerCreate):
    id: UUID
    verified: bool
    created_at: datetime


class OfferCreate(BaseModel):
    project_id: UUID
    offer_type: OfferType
    title: str = Field(min_length=3, max_length=180)
    details: str = Field(min_length=3, max_length=3000)
    amount: int = Field(default=0, ge=0)
    mentorship_hours: int = Field(default=0, ge=0, le=10000)


class OfferRead(OfferCreate):
    id: UUID
    partner_id: UUID
    partner_name: str
    status: str
    created_at: datetime


class PledgeCreate(BaseModel):
    amount: int = Field(gt=0, le=100_000_000)
    pledger_name: str = Field(min_length=2, max_length=180)
    pledger_email: EmailStr | None = None
    partner_id: UUID | None = None
    create_payment_link: bool = False


class PledgeRead(BaseModel):
    id: UUID
    project_id: UUID
    partner_id: UUID | None
    pledger_name: str
    pledger_email: str | None
    amount: int
    paid_amount: int
    status: str
    payment_link_url: str | None
    proof_reference: str | None = None
    created_at: datetime


class TrancheCreate(BaseModel):
    milestone_id: UUID
    amount: int = Field(gt=0)


class PaymentProof(BaseModel):
    reference: str = Field(min_length=3, max_length=180)
    paid_amount: int = Field(gt=0)


class PaymentProofDecision(BaseModel):
    approve: bool


class TrancheDecision(BaseModel):
    approve: bool
    proof_reference: str | None = Field(default=None, max_length=180)


class TrancheRead(BaseModel):
    id: UUID
    pledge_id: UUID
    milestone_id: UUID
    amount: int
    status: str
    proof_reference: str | None
    created_at: datetime


class SchemeMatchRead(BaseModel):
    id: UUID
    project_id: UUID
    scheme_code: str
    scheme_name: str
    ministry: str
    match_score: int
    rationale: str
    source_url: str
    created_at: datetime
