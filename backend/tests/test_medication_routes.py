"""Integration tests for /medications routes."""
import uuid
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

pytestmark = pytest.mark.asyncio


def make_reminder(ack=False, name="Metformin"):
    r = MagicMock()
    r.id = uuid.uuid4()
    r.user_id = uuid.uuid4()
    r.medication_name = name
    r.reminder_type = "Medication"
    r.scheduled_time = "08:00"
    r.reminder_sent = True
    r.acknowledged = ack
    r.acknowledged_at = datetime.utcnow() if ack else None
    return r


# ── GET /medications/schedule/{user_id} ──────────────────────────────────────

async def test_get_schedule_returns_reminders(client, mock_db):
    patient_id = uuid.uuid4()
    reminders = [make_reminder(), make_reminder(name="Lisinopril")]

    with patch("app.routers.medications._assert_access", new=AsyncMock()), \
         patch("app.routers.medications.MedicationService") as MockSvc:
        instance = MockSvc.return_value
        instance.generate_todays_reminders = AsyncMock(return_value=[])
        mock_db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=reminders))))
        )
        res = await client.get(f"/medications/schedule/{patient_id}")

    assert res.status_code == 200
    body = res.json()
    assert "reminders" in body
    assert "date" in body
    assert len(body["reminders"]) == 2


async def test_get_schedule_empty(client, mock_db):
    patient_id = uuid.uuid4()

    with patch("app.routers.medications._assert_access", new=AsyncMock()), \
         patch("app.routers.medications.MedicationService") as MockSvc:
        instance = MockSvc.return_value
        instance.generate_todays_reminders = AsyncMock(return_value=[])
        mock_db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[]))))
        )
        res = await client.get(f"/medications/schedule/{patient_id}")

    assert res.status_code == 200
    assert res.json()["reminders"] == []


# ── POST /medications/acknowledge/{reminder_id} ───────────────────────────────

async def test_acknowledge_reminder_success(client, mock_db):
    reminder_id = uuid.uuid4()
    acked = make_reminder(ack=True)

    publish_mock = AsyncMock()
    with patch("app.routers.medications.MedicationService") as MockSvc, \
         patch("app.routers.medications.publish_event", publish_mock):
        instance = MockSvc.return_value
        instance.acknowledge_reminder = AsyncMock(return_value=acked)
        res = await client.post(f"/medications/acknowledge/{reminder_id}")

    assert res.status_code == 200
    assert res.json()["success"] is True
    publish_mock.assert_called_once()


async def test_acknowledge_reminder_not_found(client, mock_db):
    reminder_id = uuid.uuid4()

    with patch("app.routers.medications.MedicationService") as MockSvc:
        instance = MockSvc.return_value
        instance.acknowledge_reminder = AsyncMock(side_effect=ValueError("not found"))
        res = await client.post(f"/medications/acknowledge/{reminder_id}")

    assert res.status_code == 404


# ── GET /medications/adherence/{user_id} ─────────────────────────────────────

async def test_get_adherence_summary(client, mock_db):
    patient_id = uuid.uuid4()
    summary = {
        "user_id": str(patient_id),
        "days": 30,
        "adherence_rate": 87.5,
        "history": [{"date": "2025-01-06", "rate": 87.5, "taken": 7, "scheduled": 8}],
    }
    with patch("app.routers.medications._assert_access", new=AsyncMock()), \
         patch("app.routers.medications.MedicationService") as MockSvc:
        instance = MockSvc.return_value
        instance.get_adherence_summary = AsyncMock(return_value=summary)
        res = await client.get(f"/medications/adherence/{patient_id}?days=30")

    assert res.status_code == 200
    data = res.json()
    assert data["adherence_rate"] == 87.5
    assert len(data["history"]) == 1


# ── GET /medications/missed/{user_id} ────────────────────────────────────────

async def test_get_missed_doses_empty(client, mock_db):
    patient_id = uuid.uuid4()

    with patch("app.routers.medications._assert_access", new=AsyncMock()), \
         patch("app.routers.medications.MedicationService") as MockSvc:
        instance = MockSvc.return_value
        instance.detect_missed_doses = AsyncMock(return_value=[])
        res = await client.get(f"/medications/missed/{patient_id}")

    assert res.status_code == 200
    assert res.json()["missed_count"] == 0


async def test_get_missed_doses_notifies_caregiver(client, mock_db):
    patient_id = uuid.uuid4()
    missed = [{"medication_name": "Warfarin", "severity": "high", "overdue_minutes": 90, "scheduled_time": "20:00"}]

    publish_mock = AsyncMock()
    with patch("app.routers.medications._assert_access", new=AsyncMock()), \
         patch("app.routers.medications.MedicationService") as MockSvc, \
         patch("app.routers.medications.publish_event", publish_mock), \
         patch("app.routers.medications.select"), \
         patch("app.routers.medications.CaregiverPatient"):
        instance = MockSvc.return_value
        instance.detect_missed_doses = AsyncMock(return_value=missed)
        mock_db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[uuid.uuid4()]))))
        )
        res = await client.get(f"/medications/missed/{patient_id}")

    assert res.status_code == 200
    assert res.json()["missed_count"] == 1
    publish_mock.assert_called()


# ── POST /medications/medications/{user_id} ───────────────────────────────────

async def test_create_medication(client, mock_db):
    patient_id = uuid.uuid4()
    med = MagicMock()
    med.id = uuid.uuid4()
    med.name = "Aspirin"
    med.dosage = "81mg"

    with patch("app.routers.medications._assert_access", new=AsyncMock()), \
         patch("app.routers.medications.MedicationService") as MockSvc:
        instance = MockSvc.return_value
        instance.create_medication = AsyncMock(return_value=med)
        res = await client.post(f"/medications/medications/{patient_id}", json={
            "name": "Aspirin",
            "dosage": "81mg",
            "frequency": "Once daily",
            "scheduled_times": ["08:00"],
        })

    assert res.status_code == 201
    assert res.json()["name"] == "Aspirin"
