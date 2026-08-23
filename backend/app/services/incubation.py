from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select

from app.db.base import IncubationPackage, ProjectRecord
from app.db.session import SessionLocal
from app.schemas.auth import AuthUser
from app.schemas.governance import IncubationCreate, IncubationRead
from app.services import audit


def _read(row: IncubationPackage) -> IncubationRead:
    return IncubationRead(id=row.id, project_id=row.project_id, venture_name=row.venture_name,
                          executive_summary=row.executive_summary, readiness_level=row.readiness_level,
                          intellectual_property_status=row.intellectual_property_status,
                          funding_required=row.funding_required, target_incubator=row.target_incubator,
                          submit=row.status == "submitted", status=row.status, submitted_by=row.submitted_by,
                          created_at=row.created_at, updated_at=row.updated_at)


def upsert(project_id: UUID, data: IncubationCreate, user: AuthUser) -> IncubationRead:
    with SessionLocal.begin() as session:
        project = session.get(ProjectRecord, project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        row = session.scalar(select(IncubationPackage).where(IncubationPackage.project_id == project_id))
        if not row:
            row = IncubationPackage(project_id=project_id); session.add(row)
        row.venture_name=data.venture_name; row.executive_summary=data.executive_summary
        row.readiness_level=data.readiness_level; row.intellectual_property_status=data.intellectual_property_status
        row.funding_required=data.funding_required; row.target_incubator=data.target_incubator
        row.status="submitted" if data.submit else "draft"; row.submitted_by=UUID(user.id)
        session.flush(); audit.record(session, "incubation_package", row.id, "submitted" if data.submit else "saved",
                                      UUID(user.id), {"project_id": str(project_id), "readiness_level": data.readiness_level})
        return _read(row)


def list_packages() -> list[IncubationRead]:
    with SessionLocal() as session:
        return [_read(row) for row in session.scalars(select(IncubationPackage).order_by(IncubationPackage.created_at.desc())).all()]
