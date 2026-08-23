from datetime import UTC, datetime, timedelta
import hashlib
import hmac
from math import asin, cos, radians, sin, sqrt
import secrets
from uuid import UUID

from fastapi import HTTPException

from app.core.config import get_settings
from app.db.base import ChallengeRecord, DeploymentVerificationRecord, MediaAsset, ProjectRecord, VerificationOtp
from app.db.session import SessionLocal
from app.repositories import repository
from app.schemas.auth import AuthUser
from app.schemas.challenge import ChallengeStatus
from app.schemas.governance import FieldVerificationCreate, OtpRequestRead
from app.schemas.project import ProjectRead, ProjectStage
from app.services import audit, notifications

settings = get_settings()


def _hash(code: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", code.encode(), bytes.fromhex(salt), 120_000).hex()


def _distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    lat1, lon1, lat2, lon2 = map(radians, (lat1, lon1, lat2, lon2))
    return 12742 * asin(sqrt(sin((lat2-lat1)/2)**2 + cos(lat1)*cos(lat2)*sin((lon2-lon1)/2)**2))


def request_otp(project_id: UUID, user: AuthUser) -> OtpRequestRead:
    code = f"{secrets.randbelow(1_000_000):06d}"
    salt = secrets.token_hex(16)
    expires_at = datetime.now(UTC) + timedelta(minutes=10)
    with SessionLocal.begin() as session:
        project = session.get(ProjectRecord, project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        row = VerificationOtp(project_id=project_id, requested_by=UUID(user.id), code_hash=_hash(code, salt),
                              salt=salt, expires_at=expires_at, attempts=0, consumed=False,
                              delivery_status="local_delivery" if settings.app_env == "development" else "awaiting_sms_provider")
        session.add(row); session.flush()
        audit.record(session, "project", project_id, "verification_otp_requested", UUID(user.id),
                     {"otp_id": str(row.id), "delivery_status": row.delivery_status})
        return OtpRequestRead(otp_id=row.id, expires_at=expires_at, delivery_status=row.delivery_status,
                              development_code=code if settings.app_env == "development" else None)


def verify_deployment(project_id: UUID, data: FieldVerificationCreate, user: AuthUser) -> ProjectRead:
    now = datetime.now(UTC)
    with SessionLocal.begin() as session:
        project = session.get(ProjectRecord, project_id)
        otp = session.get(VerificationOtp, data.otp_id)
        if not project or not otp or otp.project_id != project_id or otp.requested_by != UUID(user.id):
            raise HTTPException(status_code=404, detail="Verification request not found")
        if otp.consumed or otp.expires_at < now:
            raise HTTPException(status_code=410, detail="Verification code has expired")
        if otp.attempts >= 5:
            raise HTTPException(status_code=429, detail="Too many verification attempts")
        otp.attempts += 1
        if not hmac.compare_digest(_hash(data.otp, otp.salt), otp.code_hash):
            session.commit()
            raise HTTPException(status_code=400, detail="Incorrect verification code")
        media = session.get(MediaAsset, data.media_asset_id)
        if not media or media.challenge_id != project.challenge_id or media.media_type != "image":
            raise HTTPException(status_code=422, detail="A challenge-linked verification photo is required")
        if media.authenticity_status in {"suspicious", "duplicate_evidence"}:
            raise HTTPException(status_code=409, detail="Verification photo failed authenticity checks")
        challenge = session.get(ChallengeRecord, project.challenge_id)
        distance = None
        if challenge.latitude is not None and challenge.longitude is not None:
            distance = _distance(challenge.latitude, challenge.longitude, data.latitude, data.longitude)
            if distance > 2:
                raise HTTPException(status_code=409, detail=f"Verification is {distance:.1f} km from the challenge location")
        otp.consumed = True
        row = DeploymentVerificationRecord(project_id=project_id, validator_name=user.full_name,
                                           validator_role=user.role.value, photo_url=media.storage_path,
                                           media_asset_id=media.id, latitude=data.latitude, longitude=data.longitude,
                                           distance_from_challenge_km=distance, notes=data.notes, otp_verified=True)
        session.add(row)
        session.flush()
        project.deployment_verified = True; project.stage = ProjectStage.completed.value
        challenge.status = ChallengeStatus.resolved.value
        audit.record(session, "project", project_id, "deployment_verified", UUID(user.id),
                     {"verification_id": str(row.id), "media_hash": media.content_hash,
                      "distance_km": round(distance, 3) if distance is not None else None})
        notifications.create(session, project.faculty_owner_id, "deployment_verified", "Deployment verified",
                             f"{project.title} was verified in the field by {user.full_name}.")
    return repository.get_project(project_id)
