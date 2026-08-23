from uuid import UUID
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status

from app.core.security import require_roles
from app.schemas.auth import AuthUser, UserRole
from app.schemas.project import (
    MilestoneVerification,
    ProjectCreate,
    ProjectRead,
    ProjectStage,
    StageUpdate,
    CreditMappingCreate, CreditMappingRead, MessageCreate, MessageRead,
    PriorArtSearchRead, TaskCreate, TaskRead, TaskUpdate, WorkspaceRead,
)
from app.schemas.governance import FieldVerificationCreate, OtpRequestRead
from app.services import projects as service
from app.services import workspaces as workspace_service
from app.services import verification as verification_service

router = APIRouter()


@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.admin))],
) -> ProjectRead:
    return service.create_project(payload, user)


@router.get("", response_model=list[ProjectRead])
def browse_projects() -> list[ProjectRead]:
    return service.list_projects()


@router.get("/{project_id}", response_model=ProjectRead)
def project_detail(project_id: UUID) -> ProjectRead:
    return service.get_project(project_id)


@router.get("/{project_id}/workspace", response_model=WorkspaceRead)
def project_workspace(
    project_id: UUID,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.student, UserRole.admin))],
) -> WorkspaceRead:
    return workspace_service.get_workspace(project_id)


@router.post("/{project_id}/tasks", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def add_project_task(
    project_id: UUID, payload: TaskCreate,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.student, UserRole.admin))],
) -> TaskRead:
    return workspace_service.create_task(project_id, payload)


@router.patch("/{project_id}/tasks/{task_id}", response_model=TaskRead)
def change_task_status(
    project_id: UUID, task_id: UUID, payload: TaskUpdate,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.student, UserRole.admin))],
) -> TaskRead:
    return workspace_service.update_task(project_id, task_id, payload.status)


@router.post("/{project_id}/credits", response_model=CreditMappingRead, status_code=status.HTTP_201_CREATED)
def create_credit_mapping(
    project_id: UUID, payload: CreditMappingCreate,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.admin))],
) -> CreditMappingRead:
    return workspace_service.map_credits(project_id, payload)


@router.post("/{project_id}/messages", response_model=MessageRead, status_code=status.HTTP_201_CREATED)
def add_project_message(
    project_id: UUID, payload: MessageCreate,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.student, UserRole.admin))],
) -> MessageRead:
    return workspace_service.post_message(project_id, payload, user)


@router.get("/{project_id}/prior-art", response_model=PriorArtSearchRead)
async def run_prior_art_search(
    project_id: UUID,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.student, UserRole.admin))],
    query: str = Query(min_length=3, max_length=300),
) -> PriorArtSearchRead:
    return await workspace_service.search_prior_art(project_id, query)


@router.patch("/{project_id}/stage", response_model=ProjectRead,
              dependencies=[Depends(require_roles(UserRole.faculty, UserRole.student, UserRole.admin))])
def change_project_stage(project_id: UUID, payload: StageUpdate) -> ProjectRead:
    return service.update_stage(project_id, payload.stage)


@router.post("/{project_id}/milestones/{milestone_id}/verify", response_model=ProjectRead,
             dependencies=[Depends(require_roles(UserRole.faculty, UserRole.industry, UserRole.admin))])
def verify_milestone(
    project_id: UUID,
    milestone_id: UUID,
    payload: MilestoneVerification,
) -> ProjectRead:
    return service.verify_milestone(project_id, milestone_id, payload.payment_reference)


@router.post("/{project_id}/deployment/otp", response_model=OtpRequestRead)
def request_deployment_otp(
    project_id: UUID,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.panchayat, UserRole.admin))],
) -> OtpRequestRead:
    return verification_service.request_otp(project_id, user)


@router.post("/{project_id}/deployment/verify", response_model=ProjectRead)
def verify_deployment(
    project_id: UUID, payload: FieldVerificationCreate,
    user: Annotated[AuthUser, Depends(require_roles(UserRole.panchayat, UserRole.admin))],
) -> ProjectRead:
    return verification_service.verify_deployment(project_id, payload, user)
