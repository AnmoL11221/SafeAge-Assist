from pydantic import BaseModel
from datetime import datetime
from uuid import UUID
from typing import Literal


class HealthRecordBase(BaseModel):
    heart_rate: int | None = None
    blood_pressure: str | None = None
    glucose_level: float | None = None
    oxygen_saturation: float | None = None


class HealthRecordCreate(HealthRecordBase):
    user_id: UUID
    timestamp: datetime | None = None


class HealthRecordOut(HealthRecordBase):
    id: UUID
    user_id: UUID
    timestamp: datetime
    heart_rate_above_threshold: bool
    blood_pressure_above_threshold: bool
    glucose_above_threshold: bool
    spo2_below_threshold: bool
    alert_triggered: bool
    caregiver_notified: bool
    health_score: float | None
    ai_analysis: str | None

    model_config = {"from_attributes": True}


class SafetyRecordOut(BaseModel):
    id: UUID
    user_id: UUID
    timestamp: datetime
    movement_activity: str | None
    fall_detected: bool
    impact_force_level: str | None
    post_fall_inactivity_seconds: int
    location: str | None
    alert_triggered: bool
    caregiver_notified: bool

    model_config = {"from_attributes": True}


class HealthAnalysisResult(BaseModel):
    user_id: str
    timestamp: datetime
    health_score: float
    risk_level: Literal["low", "medium", "high", "critical"]
    anomalies: list[str]
    recommendations: list[str]
    alert_triggered: bool


class HealthSummary(BaseModel):
    user_id: str
    period_start: datetime
    period_end: datetime
    avg_heart_rate: float | None
    avg_glucose: float | None
    avg_spo2: float | None
    alert_count: int
    fall_count: int
    health_score_avg: float | None
