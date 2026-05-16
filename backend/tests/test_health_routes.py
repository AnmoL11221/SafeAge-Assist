"""Integration tests for /health routes."""
import uuid
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.models.health import HealthRecord
from app.models.user import User

pytestmark = pytest.mark.asyncio


def make_health_record(user_id, alert=False, score=90.0):
    r = MagicMock(spec=HealthRecord)
    r.id = uuid.uuid4()
    r.user_id = user_id
    r.timestamp = datetime.utcnow()
    r.heart_rate = 72
    r.heart_rate_above_threshold = False
    r.blood_pressure = "120/80 mmHg"
    r.blood_pressure_above_threshold = False
    r.glucose_level = 100.0
    r.glucose_above_threshold = False
    r.oxygen_saturation = 97.0
    r.spo2_below_threshold = False
    r.alert_triggered = alert
    r.caregiver_notified = alert
    r.health_score = score
    r.ai_analysis = "Heart rate anomaly detected" if alert else None
    return r


# ── GET /health/latest/{user_id} ──────────────────────────────────────────────

async def test_get_latest_health_as_elderly_own_data(elderly_client, elderly, mock_db):
    record = make_health_record(elderly.id)
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=record))
    )
    with patch("app.routers.health._assert_access", new=AsyncMock()):
        res = await elderly_client.get(f"/health/latest/{elderly.id}")
    assert res.status_code == 200
    data = res.json()
    assert data["heart_rate"] == 72


async def test_get_latest_health_not_found(elderly_client, elderly, mock_db):
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=None))
    )
    with patch("app.routers.health._assert_access", new=AsyncMock()):
        res = await elderly_client.get(f"/health/latest/{elderly.id}")
    assert res.status_code == 404


# ── GET /health/records/{user_id} ─────────────────────────────────────────────

async def test_get_health_records_returns_list(client, caregiver, mock_db):
    patient_id = uuid.uuid4()
    records = [make_health_record(patient_id) for _ in range(3)]
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=records))))
    )
    with patch("app.routers.health._assert_access", new=AsyncMock()):
        res = await client.get(f"/health/records/{patient_id}?limit=3")
    assert res.status_code == 200
    assert len(res.json()) == 3


async def test_get_health_records_respects_limit(client, mock_db):
    patient_id = uuid.uuid4()
    records = [make_health_record(patient_id) for _ in range(5)]
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=records[:2]))))
    )
    with patch("app.routers.health._assert_access", new=AsyncMock()):
        res = await client.get(f"/health/records/{patient_id}?limit=2")
    assert res.status_code == 200
    assert len(res.json()) == 2


# ── POST /health/records ──────────────────────────────────────────────────────

async def test_create_health_record_no_alert(client, caregiver, mock_db):
    patient_id = uuid.uuid4()
    record = make_health_record(patient_id, alert=False)

    with patch("app.routers.health._assert_access", new=AsyncMock()), \
         patch("app.routers.health.HealthService") as MockSvc, \
         patch("app.routers.health.publish_event", new=AsyncMock()):
        instance = MockSvc.return_value
        instance.create_and_analyze = AsyncMock(return_value=record)
        res = await client.post("/health/records", json={
            "user_id": str(patient_id),
            "heart_rate": 72,
            "blood_pressure": "120/80 mmHg",
            "glucose_level": 100,
            "oxygen_saturation": 97,
        })

    assert res.status_code == 201


async def test_create_health_record_with_alert_publishes_event(client, mock_db):
    patient_id = uuid.uuid4()
    record = make_health_record(patient_id, alert=True, score=45.0)

    publish_mock = AsyncMock()
    with patch("app.routers.health._assert_access", new=AsyncMock()), \
         patch("app.routers.health.HealthService") as MockSvc, \
         patch("app.routers.health.publish_event", publish_mock), \
         patch("app.routers.health.select"):
        instance = MockSvc.return_value
        instance.create_and_analyze = AsyncMock(return_value=record)
        mock_db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[]))))
        )
        res = await client.post("/health/records", json={
            "user_id": str(patient_id),
            "heart_rate": 130,
            "blood_pressure": "160/100 mmHg",
            "glucose_level": 280,
            "oxygen_saturation": 88,
        })

    assert res.status_code == 201
    publish_mock.assert_called()


# ── Access control ────────────────────────────────────────────────────────────

async def test_access_control_elderly_cannot_access_other_user(elderly_client, elderly):
    other_id = uuid.uuid4()
    from app.routers.health import _assert_access
    from app.database import get_db
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as exc:
        await _assert_access(elderly, other_id, AsyncMock())
    assert exc.value.status_code == 403


async def test_access_control_elderly_can_access_own_data(elderly_client, elderly):
    from app.routers.health import _assert_access
    # Should not raise
    await _assert_access(elderly, elderly.id, AsyncMock())


# ── GET /health/history/{user_id} ─────────────────────────────────────────────

async def test_get_health_history_returns_time_series(client, mock_db):
    patient_id = uuid.uuid4()
    records = [make_health_record(patient_id) for _ in range(10)]
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=records))))
    )
    with patch("app.routers.health._assert_access", new=AsyncMock()):
        res = await client.get(f"/health/history/{patient_id}?days=7")
    assert res.status_code == 200
    body = res.json()
    assert isinstance(body, list)
    assert len(body) == 10
    assert "heart_rate" in body[0]
    assert "timestamp" in body[0]
