"""
Shared fixtures for all backend tests.
Uses dependency_overrides so no real database is needed.
"""
import uuid
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from jose import jwt

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User
from main import app

settings = get_settings()

# ── Helper factories ─────────────────────────────────────────────────────────

def make_user(role: str = "caregiver", **kwargs) -> User:
    u = MagicMock(spec=User)
    u.id = uuid.uuid4()
    u.email = kwargs.get("email", f"{role}@test.com")
    u.full_name = kwargs.get("full_name", f"Test {role.title()}")
    u.role = role
    u.is_active = True
    u.device_id = kwargs.get("device_id", f"D{role[:3].upper()}")
    u.phone = "+15550000000"
    u.created_at = datetime.utcnow()
    return u


def make_token(user: User) -> str:
    return jwt.encode(
        {"sub": str(user.id), "role": user.role},
        settings.secret_key,
        algorithm=settings.algorithm,
    )


# ── Pytest fixtures ───────────────────────────────────────────────────────────

@pytest.fixture
def mock_db():
    """A fully mocked AsyncSession."""
    db = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.add = MagicMock()
    db.close = AsyncMock()
    return db


@pytest.fixture
def caregiver():
    return make_user("caregiver")


@pytest.fixture
def elderly():
    return make_user("elderly")


@pytest.fixture
def caregiver_token(caregiver):
    return make_token(caregiver)


@pytest.fixture
def elderly_token(elderly):
    return make_token(elderly)


@pytest.fixture
def auth_headers(caregiver_token):
    return {"Authorization": f"Bearer {caregiver_token}"}


@pytest.fixture
def elderly_auth_headers(elderly_token):
    return {"Authorization": f"Bearer {elderly_token}"}


@pytest_asyncio.fixture
async def client(mock_db, caregiver):
    """AsyncClient with DB and auth overridden to caregiver by default."""
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user] = lambda: caregiver

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c

    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def elderly_client(mock_db, elderly):
    """AsyncClient authenticated as an elderly user."""
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user] = lambda: elderly

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c

    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def unauth_client(mock_db):
    """AsyncClient with no auth override (raw JWT validation)."""
    app.dependency_overrides[get_db] = lambda: mock_db

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c

    app.dependency_overrides.clear()
