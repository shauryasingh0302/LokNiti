from collections import Counter

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.repositories import repository
from app.core.security import require_roles
from app.schemas.auth import UserRole
from app.schemas.challenge import ChallengeStatus
from app.schemas.project import ProjectStage
from app.schemas.governance import GovernmentDashboard
from app.db.base import ChallengeRecord, FundingPledge, ProjectRecord, TrancheRelease
from app.db.session import SessionLocal
from sqlalchemy import func, select

router = APIRouter()


class ImpactSummary(BaseModel):
    challenges_reported: int
    verified_solutions: int
    active_student_teams: int
    funds_pledged: int
    resolution_rate: float
    challenges_by_domain: dict[str, int]
    projects_by_stage: dict[str, int]


@router.get("/public-scorecard", response_model=ImpactSummary)
def public_scorecard() -> ImpactSummary:
    challenges = repository.list_challenges()
    projects = repository.list_projects()
    resolved = sum(item.status == ChallengeStatus.resolved for item in challenges)
    funds = sum(
        milestone.amount_pledged
        for project in projects
        for milestone in project.milestones
    )
    return ImpactSummary(
        challenges_reported=len(challenges),
        verified_solutions=resolved,
        active_student_teams=sum(project.stage != ProjectStage.completed for project in projects),
        funds_pledged=funds,
        resolution_rate=round((resolved / len(challenges) * 100), 1) if challenges else 0,
        challenges_by_domain=dict(Counter(item.analysis.domain.value for item in challenges)),
        projects_by_stage=dict(Counter(item.stage.value for item in projects)),
    )


@router.get("/government", response_model=GovernmentDashboard,
            dependencies=[Depends(require_roles(UserRole.government, UserRole.admin))])
def government_dashboard() -> GovernmentDashboard:
    with SessionLocal() as session:
        challenges = session.scalars(select(ChallengeRecord)).all()
        projects = session.scalars(select(ProjectRecord)).all()
        pledges = session.scalars(select(FundingPledge)).all()
        released = session.scalar(select(func.count()).select_from(TrancheRelease).where(TrancheRelease.status == "released")) or 0
        return GovernmentDashboard(
            challenges_reported=len(challenges),
            verified_solutions=sum(row.status == "resolved" for row in challenges),
            active_projects=sum(row.stage != "completed" for row in projects),
            pending_reviews=sum(row.review_status == "pending" for row in challenges),
            pending_verifications=sum(row.stage == "verification" and not row.deployment_verified for row in projects),
            pledged_amount=sum(row.amount for row in pledges), paid_amount=sum(row.paid_amount for row in pledges),
            released_tranches=released,
            challenges_by_domain=dict(Counter(row.domain for row in challenges)),
            challenges_by_district=dict(Counter(row.district for row in challenges)),
            projects_by_stage=dict(Counter(row.stage for row in projects)),
            funding_by_status=dict(Counter(row.status for row in pledges)),
        )
