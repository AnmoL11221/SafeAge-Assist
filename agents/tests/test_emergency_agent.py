"""Tests for the Emergency Response Agent graph."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from emergency_agent import handle_emergency, classify_emergency, execute_escalation, EmergencyState


def base_state(event_type: str, data: dict) -> EmergencyState:
    return {
        "user_id": "test-user-001",
        "event_type": event_type,
        "event_data": data,
        "severity": "low",
        "escalation_steps": [],
        "notifications_sent": [],
        "incident_logged": False,
        "messages": [],
    }


# ── classify_emergency node ───────────────────────────────────────────────────

class TestClassifyEmergency:
    def test_sos_always_critical(self):
        state = classify_emergency(base_state("sos", {}))
        assert state["severity"] == "critical"
        assert len(state["escalation_steps"]) > 0

    def test_sos_includes_caregiver_notification_step(self):
        state = classify_emergency(base_state("sos", {}))
        steps_lower = " ".join(state["escalation_steps"]).lower()
        assert "caregiver" in steps_lower or "notify" in steps_lower

    def test_fall_detected_with_long_inactivity_is_critical(self):
        state = classify_emergency(base_state("fall", {
            "fall_detected": True,
            "post_fall_inactivity_seconds": 600,
        }))
        assert state["severity"] == "critical"

    def test_fall_detected_short_inactivity_is_high(self):
        state = classify_emergency(base_state("fall", {
            "fall_detected": True,
            "post_fall_inactivity_seconds": 120,
        }))
        assert state["severity"] == "high"

    def test_no_fall_detected_no_escalation(self):
        state = classify_emergency(base_state("fall", {"fall_detected": False}))
        assert state["severity"] in ("low", "medium")

    def test_health_critical_very_low_spo2_is_critical(self):
        state = classify_emergency(base_state("health_critical", {
            "oxygen_saturation": 85,
            "heart_rate": 72,
        }))
        assert state["severity"] == "critical"

    def test_health_critical_borderline_is_high(self):
        state = classify_emergency(base_state("health_critical", {
            "oxygen_saturation": 93,
            "heart_rate": 72,
        }))
        assert state["severity"] in ("high", "critical")

    def test_health_critical_normal_vitals_medium(self):
        state = classify_emergency(base_state("health_critical", {
            "oxygen_saturation": 97,
            "heart_rate": 72,
        }))
        assert state["severity"] in ("low", "medium")

    def test_inactivity_6h_is_critical(self):
        state = classify_emergency(base_state("inactivity", {"inactivity_hours": 7}))
        assert state["severity"] == "critical"

    def test_inactivity_2h_is_high(self):
        state = classify_emergency(base_state("inactivity", {"inactivity_hours": 2}))
        assert state["severity"] in ("high", "critical")

    def test_escalation_steps_non_empty_for_critical(self):
        state = classify_emergency(base_state("sos", {}))
        assert len(state["escalation_steps"]) >= 3


# ── execute_escalation node ───────────────────────────────────────────────────

class TestExecuteEscalation:
    def test_executes_all_steps(self):
        state = {
            **base_state("sos", {}),
            "severity": "critical",
            "escalation_steps": ["Step 1", "Step 2", "Step 3"],
        }
        out = execute_escalation(state)
        assert len(out["notifications_sent"]) == 3

    def test_incident_logged_after_execution(self):
        state = {**base_state("sos", {}), "severity": "critical", "escalation_steps": ["Notify"]}
        out = execute_escalation(state)
        assert out["incident_logged"] is True

    def test_message_added(self):
        state = {**base_state("fall", {}), "severity": "high", "escalation_steps": ["Alert"]}
        out = execute_escalation(state)
        assert len(out["messages"]) == 1


# ── Full graph: handle_emergency ─────────────────────────────────────────────

class TestFullGraph:
    def test_sos_full_run(self):
        result = handle_emergency("u001", "sos", {})
        assert result["severity"] == "critical"
        assert result["steps_executed"] >= 3
        assert result["incident_logged"] is True
        assert result["notifications_sent"] >= 3

    def test_fall_with_long_inactivity(self):
        result = handle_emergency("u002", "fall", {
            "fall_detected": True,
            "post_fall_inactivity_seconds": 450,
            "location": "Bathroom",
        })
        assert result["severity"] == "critical"
        assert result["incident_logged"] is True

    def test_health_critical(self):
        result = handle_emergency("u003", "health_critical", {
            "heart_rate": 140,
            "oxygen_saturation": 84,
        })
        assert result["severity"] in ("critical", "high")

    def test_result_has_required_keys(self):
        result = handle_emergency("u004", "sos", {})
        for key in ("user_id", "event_type", "severity", "steps_executed", "notifications_sent", "incident_logged", "timestamp"):
            assert key in result

    def test_user_id_preserved(self):
        result = handle_emergency("specific-uid", "sos", {})
        assert result["user_id"] == "specific-uid"

    def test_event_type_preserved(self):
        result = handle_emergency("u001", "fall", {"fall_detected": True, "post_fall_inactivity_seconds": 400})
        assert result["event_type"] == "fall"
