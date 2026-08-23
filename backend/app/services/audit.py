from uuid import UUID

from app.db.base import AuditEvent
from app.db.session import SessionLocal
from app.schemas.governance import AuditRead
from sqlalchemy import select


def record(session, entity_type: str, entity_id: UUID, event_type: str,
           actor_id: UUID | None = None, payload: dict | None = None) -> None:
    session.add(AuditEvent(entity_type=entity_type, entity_id=entity_id, event_type=event_type,
                           actor_id=actor_id, payload=payload or {}))


def list_events(entity_type: str | None = None, entity_id: UUID | None = None) -> list[AuditRead]:
    with SessionLocal() as session:
        query = select(AuditEvent)
        if entity_type: query = query.where(AuditEvent.entity_type == entity_type)
        if entity_id: query = query.where(AuditEvent.entity_id == entity_id)
        rows = session.scalars(query.order_by(AuditEvent.created_at.desc()).limit(500)).all()
        return [AuditRead.model_validate({column.name: getattr(row, column.name) for column in row.__table__.columns}) for row in rows]
