"""Unit tests for MedicationService."""
import uuid
from datetime import datetime, date, time, timedelta
from unittest.mock import AsyncMock, MagicMock, patch, PropertyMock

import pytest

from app.services.medication_service import MedicationService

pytestmark = pytest.mark.asyncio


def make_service():
    db = AsyncMock()
    db.add = MagicMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    return MedicationService(db)


def make_reminder(acknowledged=False, minutes_ago=90, medication_name="Metformin"):
    r = MagicMock()
    r.id = uuid.uuid4()
    r.user_id = uuid.uuid4()
    r.medication_name = medication_name
    r.scheduled_time = "08:00"
    r.timestamp = datetime.utcnow() - timedelta(minutes=minutes_ago)
    r.reminder_type = "Medication"
    r.acknowledged = acknowledged
    r.acknowledged_at = datetime.utcnow() if acknowledged else None
    return r


# ── Adherence calculation ─────────────────────────────────────────────────────

class TestAdherenceCalc:
    async def test_full_adherence(self):
        svc = make_service()
        reminders = [make_reminder(acknowledged=True) for _ in range(3)]
        svc.db.execute = AsyncMock(
            side_effect=[
                MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=reminders)))),
                MagicMock(scalar_one_or_none=MagicMock(return_value=None)),
            ]
        )
        record = await svc._update_daily_adherence(uuid.uuid4())
        assert record.adherence_rate == 100.0
        assert record.total_taken == 3

    async def test_partial_adherence(self):
        svc = make_service()
        reminders = [
            make_reminder(acknowledged=True),
            make_reminder(acknowledged=True),
            make_reminder(acknowledged=False),
        ]
        svc.db.execute = AsyncMock(
            side_effect=[
                MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=reminders)))),
                MagicMock(scalar_one_or_none=MagicMock(return_value=None)),
            ]
        )
        record = await svc._update_daily_adherence(uuid.uuid4())
        assert abs(record.adherence_rate - 66.7) < 0.5
        assert record.total_taken == 2
        assert record.total_scheduled == 3

    async def test_zero_adherence(self):
        svc = make_service()
        reminders = [make_reminder(acknowledged=False) for _ in range(2)]
        svc.db.execute = AsyncMock(
            side_effect=[
                MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=reminders)))),
                MagicMock(scalar_one_or_none=MagicMock(return_value=None)),
            ]
        )
        record = await svc._update_daily_adherence(uuid.uuid4())
        assert record.adherence_rate == 0.0

    async def test_no_reminders_returns_zero(self):
        svc = make_service()
        svc.db.execute = AsyncMock(
            side_effect=[
                MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[])))),
                MagicMock(scalar_one_or_none=MagicMock(return_value=None)),
            ]
        )
        record = await svc._update_daily_adherence(uuid.uuid4())
        assert record.adherence_rate == 0.0


# ── Missed dose detection ─────────────────────────────────────────────────────

class TestMissedDoseDetection:
    async def test_no_missed_doses_returns_empty(self):
        svc = make_service()
        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[]))))
        )
        result = await svc.detect_missed_doses(uuid.uuid4())
        assert result == []

    async def test_missed_dose_within_60_min_is_medium(self):
        svc = make_service()
        reminder = make_reminder(acknowledged=False, minutes_ago=45)
        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[reminder]))))
        )
        svc._create_missed_dose_alert = AsyncMock()
        result = await svc.detect_missed_doses(uuid.uuid4())
        assert result[0]["severity"] == "medium"

    async def test_missed_dose_over_60_min_is_high(self):
        svc = make_service()
        reminder = make_reminder(acknowledged=False, minutes_ago=90)
        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[reminder]))))
        )
        svc._create_missed_dose_alert = AsyncMock()
        result = await svc.detect_missed_doses(uuid.uuid4())
        assert result[0]["severity"] == "high"

    async def test_missed_dose_over_3h_is_critical(self):
        svc = make_service()
        reminder = make_reminder(acknowledged=False, minutes_ago=200)
        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[reminder]))))
        )
        svc._create_missed_dose_alert = AsyncMock()
        result = await svc.detect_missed_doses(uuid.uuid4())
        assert result[0]["severity"] == "critical"

    async def test_missed_dose_returns_medication_name(self):
        svc = make_service()
        reminder = make_reminder(acknowledged=False, minutes_ago=70, medication_name="Warfarin")
        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[reminder]))))
        )
        svc._create_missed_dose_alert = AsyncMock()
        result = await svc.detect_missed_doses(uuid.uuid4())
        assert result[0]["medication_name"] == "Warfarin"

    async def test_multiple_missed_doses_all_returned(self):
        svc = make_service()
        reminders = [
            make_reminder(acknowledged=False, minutes_ago=90, medication_name="Metformin"),
            make_reminder(acknowledged=False, minutes_ago=90, medication_name="Lisinopril"),
        ]
        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=reminders))))
        )
        svc._create_missed_dose_alert = AsyncMock()
        result = await svc.detect_missed_doses(uuid.uuid4())
        assert len(result) == 2


# ── Adherence summary ─────────────────────────────────────────────────────────

class TestAdherenceSummary:
    async def test_empty_history_returns_zero(self):
        svc = make_service()
        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[]))))
        )
        result = await svc.get_adherence_summary(uuid.uuid4(), days=30)
        assert result["adherence_rate"] == 0.0
        assert result["history"] == []

    async def test_history_includes_per_day_data(self):
        svc = make_service()
        record = MagicMock()
        record.date = MagicMock(date=MagicMock(return_value=date.today()))
        record.adherence_rate = 87.5
        record.total_taken = 7
        record.total_scheduled = 8

        svc.db.execute = AsyncMock(
            return_value=MagicMock(scalars=MagicMock(return_value=MagicMock(all=MagicMock(return_value=[record]))))
        )
        result = await svc.get_adherence_summary(uuid.uuid4(), days=7)
        assert result["adherence_rate"] == 87.5
        assert len(result["history"]) == 1
        assert result["history"][0]["taken"] == 7
