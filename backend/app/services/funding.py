from uuid import UUID
import hashlib
import hmac
import json

import httpx
from fastapi import HTTPException
from sqlalchemy import func, select

from app.core.config import get_settings
from app.db.base import FundingPledge, MilestoneRecord, ProjectRecord, TrancheRelease, UserProfile
from app.db.session import SessionLocal
from app.schemas.auth import AuthUser
from app.schemas.marketplace import PaymentProof, PledgeCreate, PledgeRead, TrancheCreate, TrancheDecision, TrancheRead
from app.services import audit

settings = get_settings()


def _pledge(row: FundingPledge) -> PledgeRead:
    return PledgeRead(id=row.id, project_id=row.project_id, partner_id=row.partner_id,
                      pledger_name=row.pledger_name, pledger_email=row.pledger_email,
                      amount=row.amount, paid_amount=row.paid_amount, status=row.status,
                      payment_link_url=row.payment_link_url, proof_reference=row.proof_reference, created_at=row.created_at)


def _tranche(row: TrancheRelease) -> TrancheRead:
    return TrancheRead(id=row.id, pledge_id=row.pledge_id, milestone_id=row.milestone_id,
                       amount=row.amount, status=row.status, proof_reference=row.proof_reference,
                       created_at=row.created_at)


async def create_pledge(project_id: UUID, data: PledgeCreate) -> PledgeRead:
    with SessionLocal.begin() as session:
        project = session.get(ProjectRecord, project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        row = FundingPledge(project_id=project_id, partner_id=data.partner_id,
                            pledger_name=data.pledger_name, pledger_email=str(data.pledger_email) if data.pledger_email else None,
                            amount=data.amount, paid_amount=0, status="pledged")
        session.add(row); session.flush()
        audit.record(session, "funding_pledge", row.id, "created", None,
                     {"project_id": str(project_id), "amount": data.amount})
        pledge_id, project_title = row.id, project.title
    if data.create_payment_link:
        if not settings.razorpay_key_id or not settings.razorpay_key_secret:
            with SessionLocal.begin() as session:
                row = session.get(FundingPledge, pledge_id); row.status = "awaiting_payment_configuration"
        else:
            payload = {"amount": data.amount * 100, "currency": "INR", "accept_partial": False,
                       "reference_id": f"LN-{str(pledge_id)[:8]}",
                       "description": f"LokNiti project pledge: {project_title}",
                       "notes": {"project_id": str(project_id), "pledge_id": str(pledge_id)}}
            async with httpx.AsyncClient(timeout=20, auth=(settings.razorpay_key_id, settings.razorpay_key_secret)) as client:
                response = await client.post("https://api.razorpay.com/v1/payment_links", json=payload)
            with SessionLocal.begin() as session:
                row = session.get(FundingPledge, pledge_id)
                if response.status_code < 300:
                    result = response.json(); row.payment_link_id = result.get("id"); row.payment_link_url = result.get("short_url"); row.status = "payment_link_issued"
                else:
                    row.status = "payment_link_failed"
    with SessionLocal() as session:
        return _pledge(session.get(FundingPledge, pledge_id))


def list_pledges(project_id: UUID) -> list[PledgeRead]:
    with SessionLocal() as session:
        return [_pledge(row) for row in session.scalars(select(FundingPledge).where(FundingPledge.project_id == project_id).order_by(FundingPledge.created_at.desc())).all()]


def submit_payment_proof(pledge_id: UUID, data: PaymentProof) -> PledgeRead:
    with SessionLocal.begin() as session:
        row = session.get(FundingPledge, pledge_id)
        if not row:
            raise HTTPException(status_code=404, detail="Pledge not found")
        if data.paid_amount > row.amount:
            raise HTTPException(status_code=422, detail="Paid amount cannot exceed pledge")
        row.proof_reference = data.reference; row.paid_amount = data.paid_amount; row.status = "proof_submitted"
        audit.record(session, "funding_pledge", row.id, "payment_proof_submitted", None,
                     {"amount": data.paid_amount, "reference": data.reference})
        session.flush(); return _pledge(row)


def decide_payment_proof(pledge_id: UUID, approve: bool) -> PledgeRead:
    with SessionLocal.begin() as session:
        row = session.get(FundingPledge, pledge_id)
        if not row:
            raise HTTPException(status_code=404, detail="Pledge not found")
        row.status = "funded" if approve else "proof_rejected"
        if not approve: row.paid_amount = 0
        audit.record(session, "funding_pledge", row.id, "payment_proof_approved" if approve else "payment_proof_rejected")
        session.flush(); return _pledge(row)


def process_razorpay_webhook(body: bytes, signature: str | None) -> dict:
    if not settings.razorpay_webhook_secret:
        raise HTTPException(status_code=503, detail="Razorpay webhook is not configured")
    expected = hmac.new(settings.razorpay_webhook_secret.encode(), body, hashlib.sha256).hexdigest()
    if not signature or not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=401, detail="Invalid Razorpay webhook signature")
    payload = json.loads(body)
    event = payload.get("event", "")
    entity = payload.get("payload", {}).get("payment_link", {}).get("entity", {})
    link_id = entity.get("id")
    if link_id and event in {"payment_link.paid", "payment_link.partially_paid"}:
        with SessionLocal.begin() as session:
            row = session.scalar(select(FundingPledge).where(FundingPledge.payment_link_id == link_id))
            if row:
                row.paid_amount = int(entity.get("amount_paid", 0)) // 100
                row.status = "funded" if event == "payment_link.paid" else "partially_funded"
    return {"received": True, "event": event}


def request_tranche(pledge_id: UUID, data: TrancheCreate) -> TrancheRead:
    with SessionLocal.begin() as session:
        pledge = session.get(FundingPledge, pledge_id)
        milestone = session.get(MilestoneRecord, data.milestone_id)
        if not pledge or not milestone or milestone.project_id != pledge.project_id:
            raise HTTPException(status_code=404, detail="Pledge or milestone not found")
        committed = session.scalar(select(func.coalesce(func.sum(TrancheRelease.amount), 0)).where(
            TrancheRelease.pledge_id == pledge_id, TrancheRelease.status != "rejected"))
        if committed + data.amount > pledge.amount:
            raise HTTPException(status_code=409, detail="Tranches cannot exceed the pledged amount")
        row = TrancheRelease(pledge_id=pledge_id, milestone_id=data.milestone_id,
                             amount=data.amount, status="requested")
        session.add(row); session.flush(); return _tranche(row)


def decide_tranche(pledge_id: UUID, tranche_id: UUID, data: TrancheDecision, user: AuthUser) -> TrancheRead:
    with SessionLocal.begin() as session:
        row = session.get(TrancheRelease, tranche_id)
        if not row or row.pledge_id != pledge_id:
            raise HTTPException(status_code=404, detail="Tranche not found")
        milestone = session.get(MilestoneRecord, row.milestone_id)
        if data.approve and not milestone.verified:
            raise HTTPException(status_code=409, detail="Milestone must be verified before tranche approval")
        row.status = "released" if data.approve else "rejected"
        row.proof_reference = data.proof_reference
        row.approved_by = UUID(user.id)
        audit.record(session, "tranche_release", row.id, row.status, UUID(user.id),
                     {"pledge_id": str(pledge_id), "amount": row.amount})
        session.flush(); return _tranche(row)


def list_tranches(pledge_id: UUID) -> list[TrancheRead]:
    with SessionLocal() as session:
        return [_tranche(row) for row in session.scalars(select(TrancheRelease).where(TrancheRelease.pledge_id == pledge_id).order_by(TrancheRelease.created_at)).all()]
