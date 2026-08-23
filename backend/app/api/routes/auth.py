from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.schemas.auth import AuthResponse, AuthUser, SignInRequest, SignUpRequest
from app.services.auth import sign_in, sign_up

router = APIRouter()


@router.post("/signup", response_model=AuthResponse)
def signup(payload: SignUpRequest) -> AuthResponse:
    return sign_up(payload)


@router.post("/signin", response_model=AuthResponse)
def signin(payload: SignInRequest) -> AuthResponse:
    return sign_in(payload)


@router.get("/me", response_model=AuthUser)
def me(user: Annotated[AuthUser, Depends(get_current_user)]) -> AuthUser:
    return user
