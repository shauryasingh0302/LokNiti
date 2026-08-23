from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Request, status

from app.core.security import require_roles
from app.schemas.auth import AuthUser, UserRole
from app.schemas.marketplace import PaymentProof, PaymentProofDecision, PledgeCreate, PledgeRead, SchemeMatchRead, TrancheCreate, TrancheDecision, TrancheRead
from app.services import funding as service
from app.services import schemes

router = APIRouter()


@router.post("/projects/{project_id}/pledges", response_model=PledgeRead, status_code=status.HTTP_201_CREATED)
async def create_pledge(project_id: UUID, payload: PledgeCreate,
                        user: Annotated[AuthUser, Depends(require_roles(UserRole.industry, UserRole.admin))]) -> PledgeRead:
    return await service.create_pledge(project_id, payload)


@router.get("/projects/{project_id}/pledges", response_model=list[PledgeRead])
def project_pledges(project_id: UUID) -> list[PledgeRead]:
    return service.list_pledges(project_id)


@router.post("/pledges/{pledge_id}/payment-proof", response_model=PledgeRead)
def submit_payment_proof(pledge_id: UUID, payload: PaymentProof,
                         user: Annotated[AuthUser, Depends(require_roles(UserRole.industry, UserRole.admin))]) -> PledgeRead:
    return service.submit_payment_proof(pledge_id, payload)


@router.post("/pledges/{pledge_id}/payment-proof/decision", response_model=PledgeRead)
def decide_payment_proof(pledge_id: UUID, payload: PaymentProofDecision,
                         user: Annotated[AuthUser, Depends(require_roles(UserRole.admin))]) -> PledgeRead:
    return service.decide_payment_proof(pledge_id, payload.approve)


@router.post("/pledges/{pledge_id}/tranches", response_model=TrancheRead, status_code=status.HTTP_201_CREATED)
def request_tranche(pledge_id: UUID, payload: TrancheCreate,
                    user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.admin))]) -> TrancheRead:
    return service.request_tranche(pledge_id, payload)


@router.get("/pledges/{pledge_id}/tranches", response_model=list[TrancheRead])
def pledge_tranches(pledge_id: UUID) -> list[TrancheRead]:
    return service.list_tranches(pledge_id)


@router.post("/pledges/{pledge_id}/tranches/{tranche_id}/decision", response_model=TrancheRead)
def decide_tranche(pledge_id: UUID, tranche_id: UUID, payload: TrancheDecision,
                   user: Annotated[AuthUser, Depends(require_roles(UserRole.industry, UserRole.admin))]) -> TrancheRead:
    return service.decide_tranche(pledge_id, tranche_id, payload, user)


@router.post("/projects/{project_id}/scheme-matches", response_model=list[SchemeMatchRead])
def run_scheme_match(project_id: UUID,
                     user: Annotated[AuthUser, Depends(require_roles(UserRole.faculty, UserRole.government, UserRole.admin))]) -> list[SchemeMatchRead]:
    return schemes.match_project(project_id)


@router.get("/projects/{project_id}/scheme-matches", response_model=list[SchemeMatchRead])
def project_scheme_matches(project_id: UUID) -> list[SchemeMatchRead]:
    return schemes.list_matches(project_id)


@router.post("/razorpay/webhook")
async def razorpay_webhook(request: Request, x_razorpay_signature: str | None = Header(default=None)) -> dict:
    return service.process_razorpay_webhook(await request.body(), x_razorpay_signature)
