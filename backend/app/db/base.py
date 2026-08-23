from datetime import date, datetime
from uuid import UUID, uuid4

from sqlalchemy import JSON, Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class UserProfile(Base, TimestampMixin):
    __tablename__ = "user_profiles"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    auth_user_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), unique=True)
    role: Mapped[str] = mapped_column(String(40), index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str | None] = mapped_column(String(255), unique=True)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True)
    district: Mapped[str | None] = mapped_column(String(80), index=True)
    institution: Mapped[str | None] = mapped_column(String(180), index=True)


class ChallengeRecord(Base, TimestampMixin):
    __tablename__ = "challenges"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    reference: Mapped[str] = mapped_column(String(24), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text)
    language: Mapped[str] = mapped_column(String(20), default="hi")
    reporter_name: Mapped[str | None] = mapped_column(String(100))
    reporter_phone: Mapped[str | None] = mapped_column(String(20))
    district: Mapped[str] = mapped_column(String(80), index=True)
    locality: Mapped[str] = mapped_column(String(120), index=True)
    latitude: Mapped[float | None] = mapped_column(Float)
    longitude: Mapped[float | None] = mapped_column(Float)
    media_urls: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(30), index=True)
    domain: Mapped[str] = mapped_column(String(50), index=True)
    priority_score: Mapped[int] = mapped_column(Integer, index=True)
    confidence: Mapped[float] = mapped_column(Float)
    duplicate_of: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("challenges.id"))
    needs_manual_review: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    review_reason: Mapped[str | None] = mapped_column(Text)
    review_status: Mapped[str] = mapped_column(String(30), default="not_required", index=True)
    review_notes: Mapped[str | None] = mapped_column(Text)
    reviewed_by: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id"))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class MediaAsset(Base, TimestampMixin):
    __tablename__ = "media_assets"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    challenge_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("challenges.id", ondelete="CASCADE"), index=True)
    storage_path: Mapped[str] = mapped_column(Text)
    media_type: Mapped[str] = mapped_column(String(30))
    content_hash: Mapped[str | None] = mapped_column(String(128), index=True)
    exif_data: Mapped[dict] = mapped_column(JSON, default=dict)
    authenticity_status: Mapped[str] = mapped_column(String(30), default="pending")
    original_filename: Mapped[str | None] = mapped_column(String(255))
    mime_type: Mapped[str | None] = mapped_column(String(120))
    size_bytes: Mapped[int] = mapped_column(Integer, default=0)
    transcription_status: Mapped[str] = mapped_column(String(40), default="not_requested")
    transcript: Mapped[str | None] = mapped_column(Text)
    transcript_language: Mapped[str | None] = mapped_column(String(20))


class ProjectRecord(Base, TimestampMixin):
    __tablename__ = "projects"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    challenge_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("challenges.id"), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(180))
    institution: Mapped[str] = mapped_column(String(180), index=True)
    faculty_lead: Mapped[str] = mapped_column(String(120))
    student_team: Mapped[list] = mapped_column(JSON, default=list)
    academic_credits: Mapped[int] = mapped_column(Integer)
    requested_budget: Mapped[int] = mapped_column(Integer, default=0)
    stage: Mapped[str] = mapped_column(String(30), index=True)
    mentorship_hours: Mapped[int] = mapped_column(Integer, default=0)
    deployment_verified: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    faculty_owner_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id"), index=True)
    problem_statement: Mapped[str | None] = mapped_column(Text)


class ProjectTask(Base, TimestampMixin):
    __tablename__ = "project_tasks"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(180))
    description: Mapped[str | None] = mapped_column(Text)
    assignee: Mapped[str | None] = mapped_column(String(180), index=True)
    status: Mapped[str] = mapped_column(String(30), default="todo", index=True)
    due_date: Mapped[date | None] = mapped_column(Date)


class AcademicCreditRecord(Base, TimestampMixin):
    __tablename__ = "academic_credit_records"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    student_name: Mapped[str] = mapped_column(String(120), index=True)
    student_identifier: Mapped[str | None] = mapped_column(String(120), index=True)
    credits: Mapped[int] = mapped_column(Integer)
    learning_hours: Mapped[int] = mapped_column(Integer)
    nep_level: Mapped[str] = mapped_column(String(30))
    abc_status: Mapped[str] = mapped_column(String(30), default="mapped", index=True)
    abc_reference: Mapped[str | None] = mapped_column(String(120), unique=True)


class PriorArtSearch(Base, TimestampMixin):
    __tablename__ = "prior_art_searches"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    query: Mapped[str] = mapped_column(Text)
    results: Mapped[list] = mapped_column(JSON, default=list)
    provider_status: Mapped[str] = mapped_column(String(40))


class MilestoneRecord(Base, TimestampMixin):
    __tablename__ = "milestones"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(160))
    tranche_percent: Mapped[int] = mapped_column(Integer)
    amount_pledged: Mapped[int] = mapped_column(Integer, default=0)
    due_date: Mapped[date | None] = mapped_column(Date)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    payment_reference: Mapped[str | None] = mapped_column(String(120))


class IndustryContribution(Base, TimestampMixin):
    __tablename__ = "industry_contributions"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    partner_name: Mapped[str] = mapped_column(String(180))
    contribution_type: Mapped[str] = mapped_column(String(40), index=True)
    amount: Mapped[int] = mapped_column(Integer, default=0)
    mentorship_hours: Mapped[int] = mapped_column(Integer, default=0)
    details: Mapped[dict] = mapped_column(JSON, default=dict)


class IndustryPartner(Base, TimestampMixin):
    __tablename__ = "industry_partners"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    owner_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id"), index=True)
    name: Mapped[str] = mapped_column(String(180), unique=True, index=True)
    sector: Mapped[str] = mapped_column(String(100), index=True)
    capabilities: Mapped[list] = mapped_column(JSON, default=list)
    contribution_types: Mapped[list] = mapped_column(JSON, default=list)
    districts: Mapped[list] = mapped_column(JSON, default=list)
    website: Mapped[str | None] = mapped_column(Text)
    verified: Mapped[bool] = mapped_column(Boolean, default=False, index=True)


class IndustryOffer(Base, TimestampMixin):
    __tablename__ = "industry_offers"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    partner_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("industry_partners.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    offer_type: Mapped[str] = mapped_column(String(40), index=True)
    title: Mapped[str] = mapped_column(String(180))
    details: Mapped[str] = mapped_column(Text)
    amount: Mapped[int] = mapped_column(Integer, default=0)
    mentorship_hours: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(30), default="offered", index=True)


class FundingPledge(Base, TimestampMixin):
    __tablename__ = "funding_pledges"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    partner_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("industry_partners.id"), index=True)
    pledger_name: Mapped[str] = mapped_column(String(180))
    pledger_email: Mapped[str | None] = mapped_column(String(255))
    amount: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(30), default="pledged", index=True)
    payment_link_id: Mapped[str | None] = mapped_column(String(120), unique=True)
    payment_link_url: Mapped[str | None] = mapped_column(Text)
    paid_amount: Mapped[int] = mapped_column(Integer, default=0)
    proof_reference: Mapped[str | None] = mapped_column(String(180))


class TrancheRelease(Base, TimestampMixin):
    __tablename__ = "tranche_releases"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    pledge_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("funding_pledges.id", ondelete="CASCADE"), index=True)
    milestone_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("milestones.id", ondelete="CASCADE"), index=True)
    amount: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(30), default="requested", index=True)
    proof_reference: Mapped[str | None] = mapped_column(String(180))
    approved_by: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id"))


class ProjectSchemeMatch(Base, TimestampMixin):
    __tablename__ = "project_scheme_matches"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    scheme_code: Mapped[str] = mapped_column(String(80), index=True)
    scheme_name: Mapped[str] = mapped_column(String(240))
    ministry: Mapped[str] = mapped_column(String(180))
    match_score: Mapped[int] = mapped_column(Integer)
    rationale: Mapped[str] = mapped_column(Text)
    source_url: Mapped[str] = mapped_column(Text)


class DeploymentVerificationRecord(Base, TimestampMixin):
    __tablename__ = "deployment_verifications"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    validator_name: Mapped[str] = mapped_column(String(120))
    validator_role: Mapped[str] = mapped_column(String(80))
    photo_url: Mapped[str] = mapped_column(Text)
    latitude: Mapped[float] = mapped_column(Float)
    longitude: Mapped[float] = mapped_column(Float)
    otp_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    media_asset_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("media_assets.id"))
    distance_from_challenge_km: Mapped[float | None] = mapped_column(Float)
    notes: Mapped[str | None] = mapped_column(Text)


class VerificationOtp(Base):
    __tablename__ = "verification_otps"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    requested_by: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id"), index=True)
    code_hash: Mapped[str] = mapped_column(String(128))
    salt: Mapped[str] = mapped_column(String(64))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    consumed: Mapped[bool] = mapped_column(Boolean, default=False)
    delivery_status: Mapped[str] = mapped_column(String(40), default="local_delivery")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class NotificationRecord(Base, TimestampMixin):
    __tablename__ = "notifications"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    user_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id", ondelete="CASCADE"), index=True)
    channel: Mapped[str] = mapped_column(String(20))
    event_type: Mapped[str] = mapped_column(String(60), index=True)
    title: Mapped[str] = mapped_column(String(180))
    body: Mapped[str] = mapped_column(Text)
    read: Mapped[bool] = mapped_column(Boolean, default=False)
    delivery_status: Mapped[str] = mapped_column(String(40), default="in_app")


class IncubationPackage(Base, TimestampMixin):
    __tablename__ = "incubation_packages"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), unique=True, index=True)
    venture_name: Mapped[str] = mapped_column(String(180))
    executive_summary: Mapped[str] = mapped_column(Text)
    readiness_level: Mapped[int] = mapped_column(Integer)
    intellectual_property_status: Mapped[str] = mapped_column(String(80))
    funding_required: Mapped[int] = mapped_column(Integer, default=0)
    target_incubator: Mapped[str | None] = mapped_column(String(180))
    status: Mapped[str] = mapped_column(String(40), default="draft", index=True)
    submitted_by: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id"))


class ProjectMessage(Base, TimestampMixin):
    __tablename__ = "project_messages"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    project_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    sender_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), ForeignKey("user_profiles.id"))
    body: Mapped[str] = mapped_column(Text)


class AuditEvent(Base):
    __tablename__ = "audit_events"
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    entity_type: Mapped[str] = mapped_column(String(40), index=True)
    entity_id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), index=True)
    event_type: Mapped[str] = mapped_column(String(60), index=True)
    actor_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True))
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
