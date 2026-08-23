from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select

from app.db.base import NotificationRecord
from app.db.session import SessionLocal
from app.schemas.auth import AuthUser
from app.schemas.governance import NotificationRead


def create(session, user_id: UUID | None, event_type: str, title: str, body: str,
           channel: str = "in_app") -> None:
    session.add(NotificationRecord(user_id=user_id, channel=channel, event_type=event_type,
                                   title=title, body=body, read=False,
                                   delivery_status="in_app" if channel == "in_app" else "awaiting_provider"))


def _read(row: NotificationRecord) -> NotificationRead:
    return NotificationRead.model_validate({column.name: getattr(row, column.name) for column in row.__table__.columns})


def list_for_user(user: AuthUser) -> list[NotificationRead]:
    with SessionLocal() as session:
        rows = session.scalars(select(NotificationRecord).where(NotificationRecord.user_id == UUID(user.id)).order_by(NotificationRecord.created_at.desc())).all()
        return [_read(row) for row in rows]


def mark_read(notification_id: UUID, user: AuthUser) -> NotificationRead:
    with SessionLocal.begin() as session:
        row = session.get(NotificationRecord, notification_id)
        if not row or row.user_id != UUID(user.id):
            raise HTTPException(status_code=404, detail="Notification not found")
        row.read = True; session.flush(); return _read(row)
