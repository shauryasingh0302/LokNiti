from __future__ import annotations

import hashlib
import re
from io import BytesIO
from pathlib import Path
from uuid import UUID, uuid4

import httpx
from fastapi import HTTPException, UploadFile
from sqlalchemy import select

try:
    from PIL import ExifTags, Image, UnidentifiedImageError
except ImportError:  # Keeps the API available before optional image tooling is installed.
    ExifTags = Image = None
    UnidentifiedImageError = OSError

from app.core.config import get_settings
from app.db.base import ChallengeRecord, MediaAsset
from app.db.session import SessionLocal
from app.schemas.media import MediaAccessRead, MediaAssetRead, TranscriptionRead

settings = get_settings()

ALLOWED_MIME_TYPES = {
    "image/jpeg", "image/png", "image/webp",
    "video/mp4", "video/webm", "video/quicktime",
    "audio/webm", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4", "audio/ogg",
    "application/pdf",
}


def _storage_headers(content_type: str | None = None) -> dict[str, str]:
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise HTTPException(status_code=503, detail="Supabase Storage is not configured")
    headers = {"apikey": settings.supabase_service_role_key,
               "Authorization": f"Bearer {settings.supabase_service_role_key}"}
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def _safe_filename(filename: str | None) -> str:
    source = Path(filename or "upload.bin").name
    return (re.sub(r"[^A-Za-z0-9._-]+", "-", source).strip(".-") or "upload.bin")[:180]


def _media_kind(mime_type: str) -> str:
    return next((kind for kind in ("image", "video", "audio") if mime_type.startswith(f"{kind}/")), "document")


def _json_value(value: object) -> object:
    if isinstance(value, bytes):
        return value.hex()
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    if isinstance(value, (list, tuple)):
        return [_json_value(item) for item in value]
    return str(value)


def extract_exif(content: bytes, mime_type: str) -> dict:
    if Image is None or ExifTags is None or mime_type not in {"image/jpeg", "image/webp"}:
        return {}
    try:
        with Image.open(BytesIO(content)) as image:
            return {ExifTags.TAGS.get(key, str(key)): _json_value(value) for key, value in image.getexif().items()}
    except (UnidentifiedImageError, OSError, ValueError):
        return {}


def _to_schema(row: MediaAsset) -> MediaAssetRead:
    return MediaAssetRead.model_validate({column.name: getattr(row, column.name) for column in row.__table__.columns})


def _authenticity_assessment(content: bytes, mime_type: str, exif_data: dict, content_hash: str) -> tuple[str, str | None]:
    with SessionLocal() as session:
        known = session.scalar(select(MediaAsset).where(MediaAsset.content_hash == content_hash))
    if known:
        return "duplicate_evidence", f"Identical evidence already exists on challenge {known.challenge_id}"
    if mime_type.startswith("video/"):
        return "manual_review", "Video requires frame-level authenticity analysis"
    if mime_type.startswith("image/"):
        if Image is None:
            return "manual_review", "Image forensics dependency is not installed"
        try:
            with Image.open(BytesIO(content)) as image:
                image.verify()
        except (UnidentifiedImageError, OSError, ValueError):
            return "suspicious", "Image structure could not be verified"
        editing_software = str(exif_data.get("Software", "")).casefold()
        if any(tool in editing_software for tool in ("photoshop", "gimp", "lightroom")):
            return "manual_review", f"EXIF reports editing software: {exif_data.get('Software')}"
        return "basic_checks_passed", None
    return "basic_checks_passed", None


async def upload_media(challenge_id: UUID, upload: UploadFile) -> MediaAssetRead:
    mime_type = (upload.content_type or "application/octet-stream").lower()
    if mime_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=415, detail="Unsupported file type")
    content = await upload.read(settings.max_upload_mb * 1024 * 1024 + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty")
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File exceeds the {settings.max_upload_mb} MB limit")

    asset_id = uuid4()
    filename = _safe_filename(upload.filename)
    storage_path = f"{challenge_id}/{asset_id}-{filename}"
    storage_url = f"{settings.supabase_url.rstrip('/')}/storage/v1/object/{settings.media_bucket}/{storage_path}"
    headers = _storage_headers(mime_type)
    headers["x-upsert"] = "false"
    with SessionLocal() as session:
        if not session.get(ChallengeRecord, challenge_id):
            raise HTTPException(status_code=404, detail="Challenge not found")
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(storage_url, headers=headers, content=content)
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Media storage failed: {response.text[:180]}")

    kind = _media_kind(mime_type)
    content_hash = hashlib.sha256(content).hexdigest()
    exif_data = extract_exif(content, mime_type)
    authenticity_status, review_reason = _authenticity_assessment(content, mime_type, exif_data, content_hash)
    row = MediaAsset(id=asset_id, challenge_id=challenge_id, storage_path=storage_path,
                     original_filename=filename, mime_type=mime_type, media_type=kind,
                     size_bytes=len(content), content_hash=content_hash,
                     exif_data=exif_data, authenticity_status=authenticity_status,
                     transcription_status="awaiting_provider" if kind == "audio" else "not_requested")
    with SessionLocal.begin() as session:
        challenge = session.get(ChallengeRecord, challenge_id)
        session.add(row)
        challenge.media_urls = [*(challenge.media_urls or []), storage_path]
        if review_reason:
            challenge.needs_manual_review = True
            challenge.review_status = "pending"
            challenge.review_reason = review_reason
    return _to_schema(row)


def list_media(challenge_id: UUID) -> list[MediaAssetRead]:
    with SessionLocal() as session:
        if not session.get(ChallengeRecord, challenge_id):
            raise HTTPException(status_code=404, detail="Challenge not found")
        rows = session.scalars(select(MediaAsset).where(MediaAsset.challenge_id == challenge_id).order_by(MediaAsset.created_at)).all()
        return [_to_schema(row) for row in rows]


async def create_access_url(challenge_id: UUID, media_id: UUID) -> MediaAccessRead:
    with SessionLocal() as session:
        row = session.get(MediaAsset, media_id)
        if not row or row.challenge_id != challenge_id:
            raise HTTPException(status_code=404, detail="Media asset not found")
        path = row.storage_path
    expires_in = 300
    url = f"{settings.supabase_url.rstrip('/')}/storage/v1/object/sign/{settings.media_bucket}/{path}"
    async with httpx.AsyncClient(timeout=20) as client:
        response = await client.post(url, headers=_storage_headers("application/json"), json={"expiresIn": expires_in})
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail="Could not create private media link")
    signed = response.json().get("signedURL") or response.json().get("signedUrl")
    if not signed:
        raise HTTPException(status_code=502, detail="Storage returned no signed URL")
    if signed.startswith("/"):
        signed = f"{settings.supabase_url.rstrip('/')}/storage/v1{signed}"
    return MediaAccessRead(url=signed, expires_in=expires_in)


def request_transcription(challenge_id: UUID, media_id: UUID) -> TranscriptionRead:
    with SessionLocal.begin() as session:
        row = session.get(MediaAsset, media_id)
        if not row or row.challenge_id != challenge_id:
            raise HTTPException(status_code=404, detail="Media asset not found")
        if row.media_type != "audio":
            raise HTTPException(status_code=400, detail="Only audio recordings can be transcribed")
        if settings.transcription_provider == "none":
            row.transcription_status = "awaiting_provider"
            return TranscriptionRead(media_id=row.id, status=row.transcription_status, transcript=row.transcript,
                                     language=row.transcript_language,
                                     message="Audio is stored safely. Configure Bhashini or Whisper credentials to generate text.")
        row.transcription_status = "queued"
        return TranscriptionRead(media_id=row.id, status="queued", transcript=row.transcript,
                                 language=row.transcript_language, message="Transcription has been queued.")
