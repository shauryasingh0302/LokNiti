from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import select

from app.db.base import IndustryOffer, IndustryPartner, ProjectRecord, UserProfile
from app.db.session import SessionLocal
from app.schemas.auth import AuthUser
from app.schemas.marketplace import OfferCreate, OfferRead, PartnerCreate, PartnerRead
from app.services import audit


def _partner(row: IndustryPartner) -> PartnerRead:
    return PartnerRead(id=row.id, name=row.name, sector=row.sector, capabilities=row.capabilities or [],
                       contribution_types=row.contribution_types or [], districts=row.districts or [],
                       website=row.website, verified=row.verified, created_at=row.created_at)


def list_partners(sector: str | None = None) -> list[PartnerRead]:
    with SessionLocal() as session:
        query = select(IndustryPartner).order_by(IndustryPartner.verified.desc(), IndustryPartner.name)
        if sector:
            query = query.where(IndustryPartner.sector.ilike(f"%{sector}%"))
        return [_partner(row) for row in session.scalars(query).all()]


def register_partner(data: PartnerCreate, user: AuthUser) -> PartnerRead:
    with SessionLocal.begin() as session:
        if session.scalar(select(IndustryPartner).where(IndustryPartner.name.ilike(data.name))):
            raise HTTPException(status_code=409, detail="Industry partner already exists")
        row = IndustryPartner(owner_id=UUID(user.id), name=data.name, sector=data.sector,
                              capabilities=data.capabilities,
                              contribution_types=[value.value for value in data.contribution_types],
                              districts=data.districts, website=str(data.website) if data.website else None,
                              verified=user.role.value == "admin")
        session.add(row); session.flush()
        audit.record(session, "industry_partner", row.id, "registered", UUID(user.id), {"sector": row.sector})
        return _partner(row)


def create_offer(partner_id: UUID, data: OfferCreate, user: AuthUser) -> OfferRead:
    with SessionLocal.begin() as session:
        partner = session.get(IndustryPartner, partner_id)
        if not partner:
            raise HTTPException(status_code=404, detail="Industry partner not found")
        if user.role.value != "admin" and partner.owner_id != UUID(user.id):
            raise HTTPException(status_code=403, detail="Only the partner owner can create offers")
        if not session.get(ProjectRecord, data.project_id):
            raise HTTPException(status_code=404, detail="Project not found")
        row = IndustryOffer(partner_id=partner_id, project_id=data.project_id,
                            offer_type=data.offer_type.value, title=data.title, details=data.details,
                            amount=data.amount, mentorship_hours=data.mentorship_hours, status="offered")
        session.add(row); session.flush()
        audit.record(session, "industry_offer", row.id, "created", UUID(user.id),
                     {"project_id": str(data.project_id), "offer_type": data.offer_type.value})
        return OfferRead(**data.model_dump(), id=row.id, partner_id=partner_id,
                         partner_name=partner.name, status=row.status, created_at=row.created_at)


def list_offers(project_id: UUID | None = None) -> list[OfferRead]:
    with SessionLocal() as session:
        query = select(IndustryOffer, IndustryPartner.name).join(IndustryPartner)
        if project_id:
            query = query.where(IndustryOffer.project_id == project_id)
        rows = session.execute(query.order_by(IndustryOffer.created_at.desc())).all()
        return [OfferRead(id=row.id, partner_id=row.partner_id, partner_name=name,
                          project_id=row.project_id, offer_type=row.offer_type, title=row.title,
                          details=row.details, amount=row.amount, mentorship_hours=row.mentorship_hours,
                          status=row.status, created_at=row.created_at) for row, name in rows]
