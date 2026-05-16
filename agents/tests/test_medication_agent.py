"""Tests for the Medication Reminder Agent graph."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from datetime import datetime
from medication_agent import run_medication_check, load_schedule, evaluate_missed_doses, MedicationState


def base_state(schedule: list) -> MedicationState:
    return {
        "user_id": "test-user-001",
        "current_time": datetime.now().strftime("%H:%M"),
        "schedule": schedule,
        "missed": [],
        "pending": [],
        "reminders_to_send": [],
        "adherence_today": 0,
        "messages": [],
    }


def make_entry(time: str, acknowledged: bool = False, sent: bool = True, name: str = "Metformin"):
    return {
        "medication_name": name,
        "scheduled_time": time,
        "reminder_sent": sent,
        "acknowledged": acknowledged,
    }


# ── load_schedule node ────────────────────────────────────────────────────────

class TestLoadSchedule:
    def test_all_acknowledged_full_adherence(self):
        schedule = [make_entry("08:00", acknowledged=True)] * 3
        state = load_schedule(base_state(schedule))
        assert state["adherence_today"] == 100.0
        assert state["missed"] == []

    def test_none_acknowledged_zero_adherence(self):
        schedule = [make_entry("08:00", acknowledged=False)] * 4
        state = load_schedule(base_state(schedule))
        assert state["adherence_today"] == 0.0

    def test_partial_adherence(self):
        schedule = [
            make_entry("08:00", acknowledged=True),
            make_entry("12:00", acknowledged=True),
            make_entry("20:00", acknowledged=False),
        ]
        state = load_schedule(base_state(schedule))
        assert abs(state["adherence_today"] - 66.7) < 1.0

    def test_empty_schedule_zero_adherence(self):
        state = load_schedule(base_state([]))
        assert state["adherence_today"] == 0.0
        assert state["missed"] == []
        assert state["pending"] == []

    def test_past_unacknowledged_classified_as_missed(self):
        schedule = [make_entry("01:00", acknowledged=False)]  # 1 AM is always past
        state = load_schedule(base_state(schedule))
        assert len(state["missed"]) == 1

    def test_future_unacknowledged_classified_as_pending(self):
        schedule = [make_entry("23:59", acknowledged=False)]  # far future
        state = load_schedule(base_state(schedule))
        assert len(state["pending"]) == 1


# ── evaluate_missed_doses node ────────────────────────────────────────────────

class TestEvaluateMissedDoses:
    def test_no_missed_no_reminders(self):
        state = {**base_state([]), "missed": [], "pending": []}
        out = evaluate_missed_doses(state)
        assert out["reminders_to_send"] == []

    def test_missed_dose_creates_reminder(self):
        missed = [{"medication_name": "Warfarin", "scheduled_time": "08:00", "hours_overdue": 2}]
        state = {**base_state([]), "missed": missed, "pending": []}
        out = evaluate_missed_doses(state)
        assert len(out["reminders_to_send"]) == 1
        assert out["reminders_to_send"][0]["type"] == "missed_dose"

    def test_overdue_3h_is_critical_severity(self):
        missed = [{"medication_name": "Metformin", "scheduled_time": "08:00", "hours_overdue": 4}]
        state = {**base_state([]), "missed": missed, "pending": []}
        out = evaluate_missed_doses(state)
        assert out["reminders_to_send"][0]["severity"] == "critical"

    def test_overdue_1h_is_high_severity(self):
        missed = [{"medication_name": "Aspirin", "scheduled_time": "08:00", "hours_overdue": 1}]
        state = {**base_state([]), "missed": missed, "pending": []}
        out = evaluate_missed_doses(state)
        assert out["reminders_to_send"][0]["severity"] == "high"

    def test_upcoming_within_30min_creates_reminder(self):
        pending = [{"medication_name": "Lisinopril", "scheduled_time": "12:00", "minutes_until": 15}]
        state = {**base_state([]), "missed": [], "pending": pending}
        out = evaluate_missed_doses(state)
        upcoming = [r for r in out["reminders_to_send"] if r["type"] == "upcoming_reminder"]
        assert len(upcoming) == 1

    def test_upcoming_over_30min_no_reminder(self):
        pending = [{"medication_name": "Lisinopril", "scheduled_time": "20:00", "minutes_until": 180}]
        state = {**base_state([]), "missed": [], "pending": pending}
        out = evaluate_missed_doses(state)
        assert out["reminders_to_send"] == []


# ── Full graph: run_medication_check ─────────────────────────────────────────

class TestFullGraph:
    def test_all_taken_no_reminders(self):
        schedule = [
            make_entry("08:00", acknowledged=True),
            make_entry("20:00", acknowledged=True),
        ]
        result = run_medication_check("u001", schedule)
        assert result["adherence_today"] == 100.0
        assert result["missed_count"] == 0

    def test_result_has_required_keys(self):
        result = run_medication_check("u001", [])
        for key in ("user_id", "adherence_today", "missed_count", "pending_count", "reminders_dispatched", "timestamp"):
            assert key in result

    def test_user_id_preserved(self):
        result = run_medication_check("specific-uid", [])
        assert result["user_id"] == "specific-uid"

    def test_multiple_missed_counted(self):
        schedule = [
            make_entry("01:00", acknowledged=False),
            make_entry("02:00", acknowledged=False),
            make_entry("03:00", acknowledged=True),
        ]
        result = run_medication_check("u001", schedule)
        assert result["missed_count"] == 2
