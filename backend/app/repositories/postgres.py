from uuid import UUID

from sqlalchemy import delete, select

from app.db.base import ChallengeRecord, MilestoneRecord, ProjectRecord
from app.db.session import SessionLocal
from app.schemas.challenge import AIAnalysis, ChallengeRead, Location
from app.schemas.project import Milestone, ProjectRead


def challenge_from_record(row: ChallengeRecord) -> ChallengeRead:
    return ChallengeRead(
        id=row.id, reference=row.reference, title=row.title, description=row.description,
        language=row.language, reporter_name=row.reporter_name, reporter_phone=row.reporter_phone,
        location=Location(district=row.district, locality=row.locality, latitude=row.latitude, longitude=row.longitude),
        media_urls=row.media_urls or [], status=row.status,
        analysis=AIAnalysis(domain=row.domain, priority_score=row.priority_score, confidence=row.confidence,
                            duplicate_of=row.duplicate_of, needs_manual_review=row.needs_manual_review),
        created_at=row.created_at, updated_at=row.updated_at,
    )


def project_from_record(row: ProjectRecord, milestones: list[MilestoneRecord]) -> ProjectRead:
    return ProjectRead(
        id=row.id, challenge_id=row.challenge_id, title=row.title, institution=row.institution,
        faculty_lead=row.faculty_lead, student_team=row.student_team or [],
        academic_credits=row.academic_credits, requested_budget=row.requested_budget,
        stage=row.stage, mentorship_hours=row.mentorship_hours,
        deployment_verified=row.deployment_verified, created_at=row.created_at, updated_at=row.updated_at,
        milestones=[Milestone(id=m.id, name=m.name, tranche_percent=m.tranche_percent,
                              amount_pledged=m.amount_pledged, due_date=m.due_date,
                              verified=m.verified, payment_reference=m.payment_reference) for m in milestones],
    )


class PostgresRepository:
    def save_challenge(self, challenge: ChallengeRead) -> ChallengeRead:
        with SessionLocal.begin() as session:
            row = session.get(ChallengeRecord, challenge.id) or ChallengeRecord(id=challenge.id)
            row.reference, row.title, row.description = challenge.reference, challenge.title, challenge.description
            row.language, row.reporter_name, row.reporter_phone = challenge.language, challenge.reporter_name, challenge.reporter_phone
            row.district, row.locality = challenge.location.district, challenge.location.locality
            row.latitude, row.longitude, row.media_urls = challenge.location.latitude, challenge.location.longitude, challenge.media_urls
            row.status, row.domain = challenge.status.value, challenge.analysis.domain.value
            row.priority_score, row.confidence = challenge.analysis.priority_score, challenge.analysis.confidence
            row.duplicate_of, row.needs_manual_review = challenge.analysis.duplicate_of, challenge.analysis.needs_manual_review
            row.review_status = "pending" if challenge.analysis.needs_manual_review and row.review_status in (None, "not_required") else (row.review_status or "not_required")
            if challenge.analysis.duplicate_of:
                row.review_reason = f"Possible duplicate of {challenge.analysis.duplicate_of}"
            elif challenge.analysis.needs_manual_review and not row.review_reason:
                row.review_reason = "Low-confidence automated categorization"
            row.created_at, row.updated_at = challenge.created_at, challenge.updated_at
            session.add(row)
        return challenge

    def get_challenge(self, challenge_id: UUID) -> ChallengeRead | None:
        with SessionLocal() as session:
            row = session.get(ChallengeRecord, challenge_id)
            return challenge_from_record(row) if row else None

    def list_challenges(self) -> list[ChallengeRead]:
        with SessionLocal() as session:
            rows = session.scalars(select(ChallengeRecord).order_by(ChallengeRecord.created_at.desc())).all()
            return [challenge_from_record(row) for row in rows]

    def save_project(self, project: ProjectRead) -> ProjectRead:
        with SessionLocal.begin() as session:
            row = session.get(ProjectRecord, project.id) or ProjectRecord(id=project.id)
            row.challenge_id, row.title, row.institution = project.challenge_id, project.title, project.institution
            row.faculty_lead, row.student_team = project.faculty_lead, project.student_team
            row.academic_credits, row.requested_budget = project.academic_credits, project.requested_budget
            row.stage, row.mentorship_hours = project.stage.value, project.mentorship_hours
            row.deployment_verified, row.created_at, row.updated_at = project.deployment_verified, project.created_at, project.updated_at
            session.add(row)
            session.flush()
            session.execute(delete(MilestoneRecord).where(MilestoneRecord.project_id == project.id))
            session.add_all([MilestoneRecord(
                id=m.id, project_id=project.id, name=m.name, tranche_percent=m.tranche_percent,
                amount_pledged=m.amount_pledged, due_date=m.due_date, verified=m.verified,
                payment_reference=m.payment_reference,
            ) for m in project.milestones])
        return project

    def get_project(self, project_id: UUID) -> ProjectRead | None:
        with SessionLocal() as session:
            row = session.get(ProjectRecord, project_id)
            if not row:
                return None
            milestones = session.scalars(select(MilestoneRecord).where(MilestoneRecord.project_id == project_id)).all()
            return project_from_record(row, list(milestones))

    def list_projects(self) -> list[ProjectRead]:
        with SessionLocal() as session:
            rows = session.scalars(select(ProjectRecord).order_by(ProjectRecord.created_at.desc())).all()
            result = []
            for row in rows:
                milestones = session.scalars(select(MilestoneRecord).where(MilestoneRecord.project_id == row.id)).all()
                result.append(project_from_record(row, list(milestones)))
            return result
