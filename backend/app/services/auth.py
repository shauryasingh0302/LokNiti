from uuid import UUID

import httpx
from fastapi import HTTPException, status
from sqlalchemy import select

from app.core.config import get_settings
from app.db.base import UserProfile
from app.db.session import SessionLocal
from app.schemas.auth import AuthResponse, AuthUser, SignInRequest, SignUpRequest, UserRole

settings = get_settings()


def _auth_request(path: str, payload: dict, params: dict | None = None) -> dict:
    response = httpx.post(
        f"{settings.supabase_url}/auth/v1/{path}",
        params=params,
        json=payload,
        headers={"apikey": settings.supabase_anon_key, "Content-Type": "application/json"},
        timeout=15,
    )
    if response.status_code >= 400:
        detail = response.json().get("msg") or response.json().get("error_description") or "Authentication failed"
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)
    return response.json()


def get_or_create_profile(auth_user: dict) -> AuthUser:
    auth_id = UUID(auth_user["id"])
    metadata = auth_user.get("user_metadata") or {}
    with SessionLocal.begin() as session:
        profile = session.scalar(select(UserProfile).where(UserProfile.auth_user_id == auth_id))
        if not profile:
            role_value = metadata.get("role", UserRole.citizen.value)
            if role_value not in {role.value for role in UserRole}:
                role_value = UserRole.citizen.value
            profile = UserProfile(
                auth_user_id=auth_id, role=role_value,
                full_name=metadata.get("full_name") or auth_user.get("email") or "LokNiti user",
                email=auth_user.get("email"), phone=auth_user.get("phone"),
                district=metadata.get("district"), institution=metadata.get("institution"),
            )
            session.add(profile)
            session.flush()
        return AuthUser(id=str(profile.id), email=profile.email, full_name=profile.full_name,
                        role=profile.role, district=profile.district, institution=profile.institution)


def sign_up(data: SignUpRequest) -> AuthResponse:
    payload = _auth_request("signup", {
        "email": str(data.email), "password": data.password,
        "data": {"full_name": data.full_name, "role": UserRole.citizen.value,
                 "requested_role": data.role.value,
                 "district": data.district, "institution": data.institution},
    })
    user = get_or_create_profile(payload["user"])
    return AuthResponse(
        access_token=payload.get("access_token"), refresh_token=payload.get("refresh_token"),
        expires_in=payload.get("expires_in"), user=user,
        email_confirmation_required=not bool(payload.get("access_token")),
    )


def sign_in(data: SignInRequest) -> AuthResponse:
    payload = _auth_request("token", {"email": str(data.email), "password": data.password}, {"grant_type": "password"})
    return AuthResponse(access_token=payload["access_token"], refresh_token=payload.get("refresh_token"),
                        expires_in=payload.get("expires_in"), user=get_or_create_profile(payload["user"]))
