from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.security import get_current_user, require_roles
from app.schemas.auth import AuthUser, UserRole
from app.schemas.governance import AuditRead, IncubationCreate, IncubationRead, NotificationRead
from app.services import audit, incubation, notifications

router = APIRouter()


@router.get("/notifications", response_model=list[NotificationRead])
def my_notifications(user: Annotated[AuthUser, Depends(get_current_user)]) -> list[NotificationRead]:
    return notifications.list_for_user(user)


@router.post("/notifications/{notification_id}/read", response_model=NotificationRead)
def read_notification(notification_id: UUID,
                      user: Annotated[AuthUser, Depends(get_current_user)]) -> NotificationRead:
    return notifications.mark_read(notification_id, user)


@router.put("/projects/{project_id}/incubation", response_model=IncubationRead)
def prepare_incubation(project_id: UUID, payload: IncubationCreate,
                       user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.admin))]) -> IncubationRead:
    return incubation.upsert(project_id, payload, user)


@router.get("/incubation", response_model=list[IncubationRead])
def incubation_pipeline(
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.industry, UserRole.government, UserRole.admin))],
) -> list[IncubationRead]:
    return incubation.list_packages()


@router.get("/audit", response_model=list[AuditRead])
def audit_trail(
    user: Annotated[AuthUser, Depends(require_roles(UserRole.government, UserRole.admin))],
    entity_type: str | None = Query(default=None, max_length=40), entity_id: UUID | None = None,
) -> list[AuditRead]:
    return audit.list_events(entity_type, entity_id)
