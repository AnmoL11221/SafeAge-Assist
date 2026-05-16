"""Tests for /auth routes and JWT logic."""
import uuid
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from httpx import AsyncClient, ASGITransport
from jose import jwt
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.models.user import User
from app.routers.auth import hash_password, verify_password, create_access_token
from main import app

settings = get_settings()
pytestmark = pytest.mark.asyncio


# ── Unit: password helpers ────────────────────────────────────────────────────

def test_hash_password_is_not_plaintext():
    hashed = hash_password("secret123")
    assert hashed != "secret123"
    assert len(hashed) > 20


def test_verify_password_correct():
    hashed = hash_password("mypassword")
    assert verify_password("mypassword", hashed) is True


def test_verify_password_wrong():
    hashed = hash_password("mypassword")
    assert verify_password("wrongpassword", hashed) is False


# ── Unit: token creation ──────────────────────────────────────────────────────

def test_create_access_token_contains_sub():
    user_id = str(uuid.uuid4())
    token = create_access_token({"sub": user_id, "role": "caregiver"})
    payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    assert payload["sub"] == user_id
    assert payload["role"] == "caregiver"


def test_create_access_token_has_expiry():
    token = create_access_token({"sub": "test"})
    payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    assert "exp" in payload


def test_expired_token_raises():
    from jose import jwt as jose_jwt, JWTError
    expired_token = jose_jwt.encode(
        {"sub": "test", "exp": datetime.utcnow() - timedelta(seconds=1)},
        settings.secret_key,
        algorithm=settings.algorithm,
    )
    with pytest.raises(Exception):
        jose_jwt.decode(expired_token, settings.secret_key, algorithms=[settings.algorithm])


# ── Integration: POST /auth/register ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_register_success():
    mock_db = AsyncMock(spec=AsyncSession)
    mock_db.execute = AsyncMock(return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=None)))
    mock_db.commit = AsyncMock()

    new_user = MagicMock(spec=User)
    new_user.id = uuid.uuid4()
    new_user.email = "new@test.com"
    new_user.full_name = "New User"
    new_user.role = "caregiver"
    new_user.is_active = True
    new_user.phone = None
    new_user.device_id = None
    new_user.created_at = datetime.utcnow()
    mock_db.refresh = AsyncMock(side_effect=lambda obj: None)

    app.dependency_overrides[get_db] = lambda: mock_db

    with patch("app.routers.auth.User", return_value=new_user):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
            res = await c.post("/auth/register", json={
                "email": "new@test.com",
                "full_name": "New User",
                "password": "password123",
                "role": "caregiver",
            })

    app.dependency_overrides.clear()
    assert res.status_code in (200, 201)


@pytest.mark.asyncio
async def test_register_duplicate_email():
    existing = MagicMock(spec=User)
    mock_db = AsyncMock(spec=AsyncSession)
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=existing))
    )

    app.dependency_overrides[get_db] = lambda: mock_db

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        res = await c.post("/auth/register", json={
            "email": "exists@test.com",
            "full_name": "Duplicate User",
            "password": "password123",
            "role": "caregiver",
        })

    app.dependency_overrides.clear()
    assert res.status_code == 400
    assert "already registered" in res.json()["detail"]


@pytest.mark.asyncio
async def test_login_wrong_password():
    user = MagicMock(spec=User)
    user.hashed_password = hash_password("correct_password")
    user.is_active = True

    mock_db = AsyncMock(spec=AsyncSession)
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=user))
    )

    app.dependency_overrides[get_db] = lambda: mock_db

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        res = await c.post("/auth/login", json={
            "email": "user@test.com",
            "password": "wrong_password",
        })

    app.dependency_overrides.clear()
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_login_inactive_account():
    user = MagicMock(spec=User)
    user.hashed_password = hash_password("password123")
    user.is_active = False

    mock_db = AsyncMock(spec=AsyncSession)
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=user))
    )

    app.dependency_overrides[get_db] = lambda: mock_db

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        res = await c.post("/auth/login", json={
            "email": "inactive@test.com",
            "password": "password123",
        })

    app.dependency_overrides.clear()
    assert res.status_code == 400


# ── Integration: GET /auth/me ─────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_get_me_no_token_returns_401():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        res = await c.get("/auth/me")
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_get_me_invalid_token_returns_401():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        res = await c.get("/auth/me", headers={"Authorization": "Bearer not.a.real.token"})
    assert res.status_code == 401


# ── Integration: /health root ─────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        res = await c.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


@pytest.mark.asyncio
async def test_metrics_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        res = await c.get("/metrics")
    assert res.status_code == 200
    assert b"safeage_http" in res.content
