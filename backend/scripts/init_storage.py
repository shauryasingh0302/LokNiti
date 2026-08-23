import httpx
from sqlalchemy import text

from app.core.config import get_settings
from app.db.session import engine


def initialize() -> None:
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise RuntimeError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required")
    headers = {"apikey": settings.supabase_service_role_key,
               "Authorization": f"Bearer {settings.supabase_service_role_key}",
               "Content-Type": "application/json"}
    base = f"{settings.supabase_url.rstrip('/')}/storage/v1/bucket"
    with httpx.Client(timeout=30) as client:
        current = client.get(f"{base}/{settings.media_bucket}", headers=headers)
        if current.status_code == 200:
            print(f"Private storage bucket already ready: {settings.media_bucket}")
            return
        response = client.post(base, headers=headers, json={
            "id": settings.media_bucket, "name": settings.media_bucket, "public": False,
            "file_size_limit": settings.max_upload_mb * 1024 * 1024,
            "allowed_mime_types": sorted([
                "image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime",
                "audio/webm", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4", "audio/ogg", "application/pdf",
            ]),
        })
        if response.status_code >= 400:
            if "row-level security" not in response.text:
                raise RuntimeError(f"Storage bucket creation failed ({response.status_code}): {response.text}")
            with engine.begin() as connection:
                connection.execute(text("""
                    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
                    VALUES (:id, :name, false, :limit, :types)
                    ON CONFLICT (id) DO UPDATE SET
                      public = false,
                      file_size_limit = EXCLUDED.file_size_limit,
                      allowed_mime_types = EXCLUDED.allowed_mime_types
                """), {"id": settings.media_bucket, "name": settings.media_bucket,
                         "limit": settings.max_upload_mb * 1024 * 1024,
                         "types": sorted([
                             "image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime",
                             "audio/webm", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4", "audio/ogg", "application/pdf",
                         ])})
    print(f"Private storage bucket ready: {settings.media_bucket}")


if __name__ == "__main__":
    initialize()
