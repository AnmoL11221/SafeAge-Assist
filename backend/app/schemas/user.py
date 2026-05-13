from pydantic import BaseModel, EmailStr, field_validator
from datetime import datetime
from uuid import UUID
from typing import Literal


class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone: str | None = None
    role: Literal["elderly", "caregiver"]


class UserCreate(UserBase):
    password: str
    device_id: str | None = None

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserUpdate(BaseModel):
    full_name: str | None = None
    phone: str | None = None
    device_id: str | None = None


class UserOut(UserBase):
    id: UUID
    device_id: str | None
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: Literal["elderly", "caregiver"] | None = None
