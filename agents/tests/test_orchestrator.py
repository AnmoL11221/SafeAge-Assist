"""Tests for the Orchestrator Agent — task routing and aggregation."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from unittest.mock import patch, MagicMock
from orchestrator import dispatch, route_task, OrchestratorState


def base_state(task: str, data: dict = None) -> OrchestratorState:
    return {
        "task": task,
        "user_id": "test-user-001",
        "data": data or {},
        "results": [],
        "next_agent": None,
        "completed": [],
        "errors": [],
        "messages": [],
    }


# ── route_task ────────────────────────────────────────────────────────────────

class TestRouteTask:
    def test_health_check_routes_to_health_agent(self):
        assert route_task(base_state("health_check")) == "health_agent"

    def test_medication_check_routes_to_medication_agent(self):
        assert route_task(base_state("medication_check")) == "medication_agent"

    def test_emergency_routes_to_emergency_agent(self):
        assert route_task(base_state("emergency")) == "emergency_agent"

    def test_weekly_summary_routes_to_summary_agent(self):
        assert route_task(base_state("weekly_summary")) == "summary_agent"

    def test_wellness_check_routes_to_health_agent(self):
        assert route_task(base_state("wellness_check")) == "health_agent"

    def test_unknown_task_defaults_to_health_agent(self):
        assert route_task(base_state("unknown_task")) == "health_agent"


# ── Full dispatch ─────────────────────────────────────────────────────────────

class TestDispatch:
    def test_health_check_dispatch(self):
        with patch("orchestrator.run_health_check") as mock_hc:
            mock_hc.return_value = {
                "user_id": "test-user-001",
                "health_score": 100.0,
                "risk_level": "low",
                "anomalies": [],
                "recommendations": ["Stay hydrated"],
                "alert_required": False,
                "timestamp": "2025-01-01T00:00:00",
            }
            result = dispatch("health_check", "test-user-001", {"vitals": {"heart_rate": 72}})

        assert "health_agent" in result["completed_agents"]
        assert result["errors"] == []
        assert len(result["results"]) == 1
        assert result["results"][0]["agent"] == "health"

    def test_medication_check_dispatch(self):
        with patch("orchestrator.run_medication_check") as mock_mc:
            mock_mc.return_value = {
                "user_id": "test-user-001",
                "adherence_today": 100.0,
                "missed_count": 0,
                "pending_count": 1,
                "reminders_dispatched": 0,
                "timestamp": "2025-01-01T00:00:00",
            }
            result = dispatch("medication_check", "test-user-001", {"schedule": []})

        assert "medication_agent" in result["completed_agents"]
        assert result["errors"] == []

    def test_emergency_dispatch(self):
        with patch("orchestrator.handle_emergency") as mock_em:
            mock_em.return_value = {
                "user_id": "test-user-001",
                "event_type": "sos",
                "severity": "critical",
                "steps_executed": 4,
                "notifications_sent": 4,
                "incident_logged": True,
                "timestamp": "2025-01-01T00:00:00",
            }
            result = dispatch("emergency", "test-user-001", {"event_type": "sos"})

        assert "emergency_agent" in result["completed_agents"]

    def test_dispatch_result_has_required_keys(self):
        with patch("orchestrator.run_health_check") as mock_hc:
            mock_hc.return_value = {"user_id": "u", "health_score": 100, "risk_level": "low",
                                     "anomalies": [], "recommendations": [], "alert_required": False, "timestamp": ""}
            result = dispatch("health_check", "u001", {})

        for key in ("task", "user_id", "completed_agents", "errors", "results", "timestamp"):
            assert key in result

    def test_dispatch_handles_agent_error_gracefully(self):
        with patch("orchestrator.run_health_check", side_effect=Exception("Agent crashed")):
            result = dispatch("health_check", "u001", {})

        assert len(result["errors"]) == 1
        assert "health_agent" in result["errors"][0]

    def test_dispatch_preserves_user_id(self):
        with patch("orchestrator.run_health_check") as mock_hc:
            mock_hc.return_value = {"user_id": "my-uid", "health_score": 100, "risk_level": "low",
                                     "anomalies": [], "recommendations": [], "alert_required": False, "timestamp": ""}
            result = dispatch("health_check", "my-uid", {})

        assert result["user_id"] == "my-uid"
