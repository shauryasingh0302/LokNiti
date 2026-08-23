from enum import StrEnum

from pydantic import BaseModel, EmailStr, Field


class UserRole(StrEnum):
    citizen = "citizen"
    faculty = "faculty"
    student = "student"
    industry = "industry"
    panchayat = "panchayat"
    government = "government"
    admin = "admin"


class SignUpRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)
    role: UserRole = UserRole.citizen
    district: str | None = Field(default=None, max_length=80)
    institution: str | None = Field(default=None, max_length=180)


class SignInRequest(BaseModel):
    email: EmailStr
    password: str


class AuthUser(BaseModel):
    id: str
    email: str | None = None
    full_name: str
    role: UserRole
    district: str | None = None
    institution: str | None = None


class AuthResponse(BaseModel):
    access_token: str | None = None
    refresh_token: str | None = None
    expires_in: int | None = None
    user: AuthUser
    email_confirmation_required: bool = False
