from datetime import UTC, datetime
from uuid import UUID, uuid4

from fastapi import HTTPException, status

from app.repositories import repository
from app.schemas.challenge import ChallengeStatus
from app.schemas.project import Milestone, ProjectCreate, ProjectRead, ProjectStage
from app.schemas.auth import AuthUser
from app.db.base import ProjectRecord
from app.db.session import SessionLocal
from app.services import audit
from app.services.challenges import get_challenge


def create_project(data: ProjectCreate, user: AuthUser | None = None) -> ProjectRead:
    challenge = get_challenge(data.challenge_id)
    if challenge.status not in {ChallengeStatus.verified, ChallengeStatus.matched}:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Only verified challenges can be claimed")
    if any(project.challenge_id == data.challenge_id for project in repository.list_projects()):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Challenge has already been claimed")
    now = datetime.now(UTC)
    project = ProjectRead(
        **data.model_dump(),
        id=uuid4(),
        stage=ProjectStage.proposal,
        milestones=[
            Milestone(id=uuid4(), name="Design approved", tranche_percent=30),
            Milestone(id=uuid4(), name="Prototype completed", tranche_percent=40),
            Milestone(id=uuid4(), name="Field pilot verified", tranche_percent=30),
        ],
        created_at=now,
        updated_at=now,
    )
    challenge.status = ChallengeStatus.claimed
    challenge.updated_at = now
    repository.save_challenge(challenge)
    saved = repository.save_project(project)
    if user:
        with SessionLocal.begin() as session:
            row = session.get(ProjectRecord, project.id)
            row.faculty_owner_id = UUID(user.id)
            row.problem_statement = challenge.description
            audit.record(session, "project", project.id, "challenge_claimed", UUID(user.id),
                         {"challenge_id": str(challenge.id), "institution": data.institution})
    return saved


def get_project(project_id: UUID) -> ProjectRead:
    project = repository.get_project(project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


def list_projects() -> list[ProjectRead]:
    return repository.list_projects()


def update_stage(project_id: UUID, stage: ProjectStage) -> ProjectRead:
    project = get_project(project_id)
    project.stage = stage
    project.updated_at = datetime.now(UTC)
    return repository.save_project(project)


def verify_milestone(project_id: UUID, milestone_id: UUID, payment_reference: str | None) -> ProjectRead:
    project = get_project(project_id)
    milestone = next((item for item in project.milestones if item.id == milestone_id), None)
    if not milestone:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Milestone not found")
    milestone.verified = True
    milestone.payment_reference = payment_reference
    project.updated_at = datetime.now(UTC)
    return repository.save_project(project)
