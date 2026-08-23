from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class MediaAssetRead(BaseModel):
    id: UUID
    challenge_id: UUID
    original_filename: str | None
    mime_type: str | None
    media_type: str
    size_bytes: int
    content_hash: str | None
    exif_data: dict
    authenticity_status: str
    transcription_status: str
    transcript: str | None
    transcript_language: str | None
    created_at: datetime


class MediaAccessRead(BaseModel):
    url: str
    expires_in: int


class TranscriptionRead(BaseModel):
    media_id: UUID
    status: str
    transcript: str | None
    language: str | None
    message: str | None = None
