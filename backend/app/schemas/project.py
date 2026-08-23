from datetime import date, datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, Field


class ProjectStage(StrEnum):
    proposal = "proposal"
    design = "design"
    procurement = "procurement"
    prototype = "prototype"
    field_pilot = "field_pilot"
    verification = "verification"
    completed = "completed"


class Milestone(BaseModel):
    id: UUID
    name: str
    tranche_percent: int = Field(ge=0, le=100)
    amount_pledged: int = Field(default=0, ge=0)
    due_date: date | None = None
    verified: bool = False
    payment_reference: str | None = None


class ProjectCreate(BaseModel):
    challenge_id: UUID
    title: str = Field(min_length=5, max_length=180)
    institution: str = Field(min_length=2, max_length=180)
    faculty_lead: str = Field(min_length=2, max_length=120)
    student_team: list[str] = Field(min_length=1, max_length=12)
    academic_credits: int = Field(default=4, ge=1, le=40)
    requested_budget: int = Field(default=0, ge=0)


class ProjectRead(ProjectCreate):
    id: UUID
    stage: ProjectStage
    milestones: list[Milestone]
    mentorship_hours: int = 0
    deployment_verified: bool = False
    created_at: datetime
    updated_at: datetime


class StageUpdate(BaseModel):
    stage: ProjectStage


class MilestoneVerification(BaseModel):
    payment_reference: str | None = Field(default=None, max_length=120)


class DeploymentVerification(BaseModel):
    validator_name: str = Field(min_length=2, max_length=120)
    validator_role: str = Field(min_length=2, max_length=80)
    otp: str = Field(pattern=r"^\d{6}$")
    photo_url: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class TaskStatus(StrEnum):
    todo = "todo"
    in_progress = "in_progress"
    blocked = "blocked"
    done = "done"


class TaskCreate(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    assignee: str | None = Field(default=None, max_length=180)
    due_date: date | None = None


class TaskUpdate(BaseModel):
    status: TaskStatus


class TaskRead(TaskCreate):
    id: UUID
    project_id: UUID
    status: TaskStatus
    created_at: datetime


class CreditMappingCreate(BaseModel):
    student_name: str = Field(min_length=2, max_length=120)
    student_identifier: str | None = Field(default=None, max_length=120)
    credits: int = Field(ge=1, le=40)
    learning_hours: int = Field(ge=15, le=1600)
    nep_level: str = Field(default="6", min_length=1, max_length=30)


class CreditMappingRead(CreditMappingCreate):
    id: UUID
    project_id: UUID
    abc_status: str
    abc_reference: str | None
    created_at: datetime


class MessageCreate(BaseModel):
    body: str = Field(min_length=1, max_length=4000)


class MessageRead(MessageCreate):
    id: UUID
    project_id: UUID
    sender_id: UUID | None
    sender_name: str
    created_at: datetime


class PriorArtResult(BaseModel):
    title: str
    authors: list[str] = Field(default_factory=list)
    year: int | None = None
    source: str
    url: str
    identifier: str | None = None


class PriorArtSearchRead(BaseModel):
    id: UUID
    project_id: UUID
    query: str
    results: list[PriorArtResult]
    provider_status: str
    patent_search_url: str
    created_at: datetime


class WorkspaceRead(BaseModel):
    project: ProjectRead
    tasks: list[TaskRead]
    credits: list[CreditMappingRead]
    messages: list[MessageRead]
    prior_art_searches: list[PriorArtSearchRead]
