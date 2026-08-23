from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.core.security import require_roles
from app.schemas.auth import AuthUser, UserRole
from app.schemas.marketplace import OfferCreate, OfferRead, PartnerCreate, PartnerRead
from app.services import marketplace as service

router = APIRouter()


@router.get("/partners", response_model=list[PartnerRead])
def partners(sector: str | None = Query(default=None, max_length=100)) -> list[PartnerRead]:
    return service.list_partners(sector)


@router.post("/partners", response_model=PartnerRead, status_code=status.HTTP_201_CREATED)
def register_partner(payload: PartnerCreate,
                     user: Annotated[AuthUser, Depends(require_roles(UserRole.industry, UserRole.admin))]) -> PartnerRead:
    return service.register_partner(payload, user)


@router.get("/offers", response_model=list[OfferRead])
def offers(project_id: UUID | None = None) -> list[OfferRead]:
    return service.list_offers(project_id)


@router.post("/partners/{partner_id}/offers", response_model=OfferRead, status_code=status.HTTP_201_CREATED)
def create_offer(partner_id: UUID, payload: OfferCreate,
                 user: Annotated[AuthUser, Depends(require_roles(UserRole.industry, UserRole.admin))]) -> OfferRead:
    return service.create_offer(partner_id, payload, user)
