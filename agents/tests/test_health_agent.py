"""Tests for the Health Monitoring Agent graph."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from health_agent import run_health_check, analyze_vitals, generate_recommendations, HealthState


def base_state(vitals: dict) -> HealthState:
    return {
        "user_id": "test-user-001",
        "vitals": vitals,
        "anomalies": [],
        "risk_level": "low",
        "health_score": 100.0,
        "recommendations": [],
        "alert_required": False,
        "messages": [],
    }


# ── analyze_vitals node ───────────────────────────────────────────────────────

class TestAnalyzeVitals:
    def test_normal_vitals_no_anomalies(self):
        state = analyze_vitals(base_state({"heart_rate": 72, "oxygen_saturation": 97, "glucose_level": 100}))
        assert state["anomalies"] == []
        assert state["alert_required"] is False
        assert state["health_score"] == 100.0
        assert state["risk_level"] == "low"

    def test_critical_hr_detected(self):
        state = analyze_vitals(base_state({"heart_rate": 135}))
        assert any("CRITICAL" in a for a in state["anomalies"])
        assert state["alert_required"] is True
        assert state["health_score"] < 100

    def test_warning_hr_detected(self):
        state = analyze_vitals(base_state({"heart_rate": 105}))
        assert any("WARNING" in a for a in state["anomalies"])

    def test_low_spo2_critical(self):
        state = analyze_vitals(base_state({"oxygen_saturation": 87}))
        assert any("CRITICAL" in a and "SpO" in a for a in state["anomalies"])
        assert state["risk_level"] in ("critical", "high")

    def test_spo2_below_95_high(self):
        state = analyze_vitals(base_state({"oxygen_saturation": 93}))
        assert any("HIGH" in a for a in state["anomalies"])

    def test_critical_glucose_high(self):
        state = analyze_vitals(base_state({"glucose_level": 260}))
        assert any("CRITICAL" in a for a in state["anomalies"])

    def test_low_glucose_critical(self):
        state = analyze_vitals(base_state({"glucose_level": 48}))
        assert any("CRITICAL" in a for a in state["anomalies"])

    def test_elevated_bp_detected(self):
        state = analyze_vitals(base_state({"blood_pressure": "165/95 mmHg"}))
        assert len(state["anomalies"]) > 0

    def test_multiple_anomalies_reduce_score(self):
        state = analyze_vitals(base_state({
            "heart_rate": 135,
            "oxygen_saturation": 85,
            "glucose_level": 260,
        }))
        assert state["health_score"] < 50
        assert len(state["anomalies"]) >= 3

    def test_score_floors_at_zero(self):
        state = analyze_vitals(base_state({
            "heart_rate": 150,
            "oxygen_saturation": 82,
            "glucose_level": 300,
            "blood_pressure": "180/120 mmHg",
        }))
        assert state["health_score"] == 0.0

    def test_empty_vitals_no_anomalies(self):
        state = analyze_vitals(base_state({}))
        assert state["anomalies"] == []
        assert state["health_score"] == 100.0

    def test_risk_level_low_normal(self):
        state = analyze_vitals(base_state({"heart_rate": 72}))
        assert state["risk_level"] == "low"

    def test_risk_level_medium(self):
        state = analyze_vitals(base_state({"heart_rate": 105, "glucose_level": 135}))
        assert state["risk_level"] in ("medium", "high")

    def test_risk_level_critical_very_low_score(self):
        state = analyze_vitals(base_state({
            "heart_rate": 150, "oxygen_saturation": 80, "glucose_level": 300
        }))
        assert state["risk_level"] == "critical"


# ── generate_recommendations node ─────────────────────────────────────────────

class TestGenerateRecommendations:
    def test_no_anomalies_returns_general_tips(self):
        state = {**base_state({}), "risk_level": "low", "anomalies": []}
        out = generate_recommendations(state)
        assert len(out["recommendations"]) >= 1

    def test_heart_rate_anomaly_recommends_rest(self):
        state = {**base_state({}), "risk_level": "high", "anomalies": ["WARNING: Heart rate 110 bpm"]}
        out = generate_recommendations(state)
        assert any("rest" in r.lower() or "exertion" in r.lower() for r in out["recommendations"])

    def test_spo2_anomaly_recommends_ventilation(self):
        state = {**base_state({}), "risk_level": "high", "anomalies": ["HIGH: SpO₂ 92%"]}
        out = generate_recommendations(state)
        assert any("ventilation" in r.lower() or "window" in r.lower() or "oxygen" in r.lower() for r in out["recommendations"])

    def test_critical_risk_warns_caregiver(self):
        state = {**base_state({}), "risk_level": "critical", "anomalies": ["CRITICAL: Heart rate 145"]}
        out = generate_recommendations(state)
        assert any("caregiver" in r.lower() or "doctor" in r.lower() or "⚠" in r for r in out["recommendations"])


# ── Full graph: run_health_check ──────────────────────────────────────────────

class TestFullGraph:
    def test_normal_vitals_end_to_end(self):
        result = run_health_check("u001", {"heart_rate": 72, "oxygen_saturation": 97, "glucose_level": 100})
        assert result["risk_level"] == "low"
        assert result["health_score"] == 100.0
        assert result["alert_required"] is False
        assert len(result["recommendations"]) >= 1
        assert result["anomalies"] == []

    def test_critical_vitals_triggers_alert(self):
        result = run_health_check("u002", {"heart_rate": 140, "oxygen_saturation": 85})
        assert result["alert_required"] is True
        assert result["risk_level"] in ("high", "critical")
        assert result["health_score"] < 60

    def test_result_has_all_required_keys(self):
        result = run_health_check("u003", {"heart_rate": 72})
        for key in ("user_id", "health_score", "risk_level", "anomalies", "recommendations", "alert_required", "timestamp"):
            assert key in result

    def test_user_id_preserved(self):
        result = run_health_check("specific-user-id", {"heart_rate": 72})
        assert result["user_id"] == "specific-user-id"
