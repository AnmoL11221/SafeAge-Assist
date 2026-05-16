"""Integration tests for /emergency routes."""
import uuid
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

pytestmark = pytest.mark.asyncio


# ── POST /emergency/sos ───────────────────────────────────────────────────────

async def test_sos_creates_event_and_alert(elderly_client, elderly, mock_db):
    event = MagicMock()
    event.id = uuid.uuid4()
    event.triggered_at = datetime.utcnow()

    mock_db.add = MagicMock()
    mock_db.commit = AsyncMock()

    publish_mock = AsyncMock()
    with patch("app.routers.emergency.publish_event", publish_mock), \
         patch("app.routers.emergency.EmergencyEvent", return_value=event), \
         patch("app.routers.emergency.Alert", return_value=MagicMock()):
        res = await elderly_client.post("/emergency/sos", json={"location": "Bedroom"})

    assert res.status_code == 201
    body = res.json()
    assert body["success"] is True
    assert "event_id" in body
    publish_mock.assert_called()


async def test_sos_without_location(elderly_client, elderly, mock_db):
    event = MagicMock()
    event.id = uuid.uuid4()
    event.triggered_at = datetime.utcnow()

    mock_db.add = MagicMock()
    mock_db.commit = AsyncMock()

    with patch("app.routers.emergency.publish_event", AsyncMock()), \
         patch("app.routers.emergency.EmergencyEvent", return_value=event), \
         patch("app.routers.emergency.Alert", return_value=MagicMock()):
        res = await elderly_client.post("/emergency/sos", json={})

    assert res.status_code == 201


# ── POST /emergency/resolve/{event_id} ───────────────────────────────────────

async def test_resolve_event_success(client, caregiver, mock_db):
    event_id = uuid.uuid4()
    event = MagicMock()
    event.id = event_id
    event.user_id = uuid.uuid4()
    event.resolved_at = None
    event.responded_by = None
    event.notes = None

    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=event))
    )

    with patch("app.routers.emergency.get_patient_ids_for_caregiver", AsyncMock(return_value=[event.user_id])), \
         patch("app.routers.emergency.publish_event", AsyncMock()):
        res = await client.post(
            f"/emergency/resolve/{event_id}",
            json={"notes": "Patient confirmed safe", "responded_by": "Sarah"},
        )

    assert res.status_code == 200
    assert res.json()["success"] is True
    assert event.responded_by == "Sarah"
    assert event.notes == "Patient confirmed safe"


async def test_resolve_nonexistent_event(client, mock_db):
    event_id = uuid.uuid4()
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=None))
    )
    res = await client.post(f"/emergency/resolve/{event_id}", json={})
    assert res.status_code == 404


# ── GET /emergency/alerts ─────────────────────────────────────────────────────

async def test_get_caregiver_alerts(client, caregiver, mock_db):
    patient_id = uuid.uuid4()
    alert = MagicMock()
    alert.id = uuid.uuid4()
    alert.user_id = patient_id
    alert.alert_type = "health"
    alert.severity = "high"
    alert.message = "Heart rate elevated"
    alert.acknowledged = False
    alert.created_at = datetime.utcnow()

    with patch("app.routers.emergency.get_patient_ids_for_caregiver", AsyncMock(return_value=[patient_id])):
        mock_db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[alert]))))
        )
        res = await client.get("/emergency/alerts")

    assert res.status_code == 200
    body = res.json()
    assert len(body) == 1
    assert body[0]["severity"] == "high"
    assert body[0]["acknowledged"] is False


async def test_elderly_cannot_get_caregiver_alerts(elderly_client, mock_db):
    res = await elderly_client.get("/emergency/alerts")
    assert res.status_code == 403


async def test_get_alerts_no_patients_returns_empty(client, caregiver, mock_db):
    with patch("app.routers.emergency.get_patient_ids_for_caregiver", AsyncMock(return_value=[])):
        res = await client.get("/emergency/alerts")
    assert res.status_code == 200
    assert res.json() == []


# ── POST /emergency/alerts/{alert_id}/acknowledge ────────────────────────────

async def test_acknowledge_alert(client, caregiver, mock_db):
    alert_id = uuid.uuid4()
    alert = MagicMock()
    alert.id = alert_id
    alert.acknowledged = False
    alert.acknowledged_at = None
    alert.acknowledged_by = None

    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=alert))
    )
    res = await client.post(f"/emergency/alerts/{alert_id}/acknowledge")

    assert res.status_code == 200
    assert res.json()["success"] is True
    assert alert.acknowledged is True
    assert alert.acknowledged_by == caregiver.full_name


async def test_acknowledge_nonexistent_alert(client, mock_db):
    alert_id = uuid.uuid4()
    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalar_one_or_none=MagicMock(return_value=None))
    )
    res = await client.post(f"/emergency/alerts/{alert_id}/acknowledge")
    assert res.status_code == 404


# ── GET /emergency/events/my ──────────────────────────────────────────────────

async def test_get_own_emergency_events(elderly_client, elderly, mock_db):
    event = MagicMock()
    event.id = uuid.uuid4()
    event.event_type = "sos"
    event.triggered_at = datetime.utcnow()
    event.location = "Kitchen"
    event.resolved_at = None
    event.notes = None

    mock_db.execute = AsyncMock(
        return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[event]))))
    )
    res = await elderly_client.get("/emergency/events/my")
    assert res.status_code == 200
    assert len(res.json()) == 1
    assert res.json()[0]["type"] == "sos"
