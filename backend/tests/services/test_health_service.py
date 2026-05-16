"""Unit tests for HealthService — anomaly detection and scoring."""
import uuid
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.schemas.health import HealthRecordCreate
from app.services.health_service import HealthService

pytestmark = pytest.mark.asyncio


def make_service():
    db = AsyncMock()
    db.add = MagicMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    return HealthService(db)


def make_vitals(**kwargs) -> HealthRecordCreate:
    defaults = {
        "user_id": uuid.uuid4(),
        "heart_rate": 72,
        "blood_pressure": "120/80 mmHg",
        "glucose_level": 100,
        "oxygen_saturation": 97,
    }
    defaults.update(kwargs)
    return HealthRecordCreate(**defaults)


# ── Anomaly detection ─────────────────────────────────────────────────────────

class TestAnomalyDetection:
    def test_normal_vitals_no_anomalies(self):
        svc = make_service()
        data = make_vitals()
        result = svc._detect_anomalies(data)
        assert result == []

    def test_high_heart_rate_warning(self):
        svc = make_service()
        data = make_vitals(heart_rate=105)
        result = svc._detect_anomalies(data)
        assert any(a["field"] == "heart_rate" for a in result)
        assert any(a["severity"] == "medium" for a in result)

    def test_critical_heart_rate(self):
        svc = make_service()
        data = make_vitals(heart_rate=130)
        result = svc._detect_anomalies(data)
        assert any(a["severity"] == "critical" for a in result)

    def test_low_heart_rate_critical(self):
        svc = make_service()
        data = make_vitals(heart_rate=40)
        result = svc._detect_anomalies(data)
        assert any(a["field"] == "heart_rate" and a["severity"] == "critical" for a in result)

    def test_low_spo2_high_severity(self):
        svc = make_service()
        data = make_vitals(oxygen_saturation=92)
        result = svc._detect_anomalies(data)
        assert any(a["field"] == "spo2" and a["severity"] == "high" for a in result)

    def test_critically_low_spo2(self):
        svc = make_service()
        data = make_vitals(oxygen_saturation=88)
        result = svc._detect_anomalies(data)
        assert any(a["field"] == "spo2" and a["severity"] == "critical" for a in result)

    def test_high_glucose_warning(self):
        svc = make_service()
        data = make_vitals(glucose_level=145)
        result = svc._detect_anomalies(data)
        assert any(a["field"] == "glucose" and a["severity"] == "medium" for a in result)

    def test_critically_high_glucose(self):
        svc = make_service()
        data = make_vitals(glucose_level=260)
        result = svc._detect_anomalies(data)
        assert any(a["field"] == "glucose" and a["severity"] == "critical" for a in result)

    def test_low_glucose_critical(self):
        svc = make_service()
        data = make_vitals(glucose_level=50)
        result = svc._detect_anomalies(data)
        assert any(a["severity"] == "critical" for a in result)

    def test_high_blood_pressure(self):
        svc = make_service()
        data = make_vitals(blood_pressure="165/95 mmHg")
        result = svc._detect_anomalies(data)
        assert any("blood_pressure" in str(a).lower() or "systolic" in str(a).lower() for a in result)

    def test_multiple_anomalies(self):
        svc = make_service()
        data = make_vitals(heart_rate=130, oxygen_saturation=85, glucose_level=280)
        result = svc._detect_anomalies(data)
        assert len(result) >= 3

    def test_none_vitals_no_anomaly(self):
        svc = make_service()
        data = make_vitals(heart_rate=None, glucose_level=None)
        result = svc._detect_anomalies(data)
        assert result == []


# ── Health score ──────────────────────────────────────────────────────────────

class TestHealthScore:
    def test_no_anomalies_full_score(self):
        svc = make_service()
        score = svc._compute_health_score(make_vitals(), [])
        assert score == 100.0

    def test_one_medium_anomaly(self):
        svc = make_service()
        anomalies = [{"field": "heart_rate", "value": 105, "severity": "medium"}]
        score = svc._compute_health_score(make_vitals(), anomalies)
        assert score == 85.0

    def test_critical_anomaly_large_penalty(self):
        svc = make_service()
        anomalies = [{"field": "spo2", "value": 85, "severity": "critical"}]
        score = svc._compute_health_score(make_vitals(), anomalies)
        assert score == 65.0

    def test_multiple_anomalies_score_floors_at_zero(self):
        svc = make_service()
        anomalies = [
            {"field": "spo2", "value": 80, "severity": "critical"},
            {"field": "heart_rate", "value": 140, "severity": "critical"},
            {"field": "glucose", "value": 300, "severity": "critical"},
        ]
        score = svc._compute_health_score(make_vitals(), anomalies)
        assert score == 0.0

    def test_score_never_exceeds_100(self):
        svc = make_service()
        score = svc._compute_health_score(make_vitals(), [])
        assert score <= 100.0


# ── Blood pressure parsing ────────────────────────────────────────────────────

class TestBPParsing:
    def test_normal_bp_not_above_threshold(self):
        svc = make_service()
        assert svc._bp_above_threshold("120/80 mmHg") is False

    def test_elevated_bp_above_threshold(self):
        svc = make_service()
        assert svc._bp_above_threshold("145/90 mmHg") is True

    def test_none_bp(self):
        svc = make_service()
        assert svc._bp_above_threshold(None) is False

    def test_malformed_bp(self):
        svc = make_service()
        assert svc._bp_above_threshold("not-a-bp") is False


# ── Recommendations ───────────────────────────────────────────────────────────

class TestRecommendations:
    def test_low_risk_general_advice(self):
        svc = make_service()
        recs = svc._get_recommendations("low")
        assert len(recs) >= 2
        assert any("hydrat" in r.lower() or "water" in r.lower() for r in recs)

    def test_high_risk_contact_doctor(self):
        svc = make_service()
        recs = svc._get_recommendations("high")
        assert any("doctor" in r.lower() or "caregiver" in r.lower() for r in recs)

    def test_critical_risk_urgent_advice(self):
        svc = make_service()
        recs = svc._get_recommendations("critical")
        assert any("immediately" in r.lower() or "doctor" in r.lower() for r in recs)
