from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from uuid import UUID

from ..models.health import HealthRecord, SafetyRecord
from ..schemas.health import HealthRecordCreate, HealthAnalysisResult
from ..config import get_settings

settings = get_settings()


class HealthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_and_analyze(self, data: HealthRecordCreate) -> HealthRecord:
        anomalies = self._detect_anomalies(data)
        health_score = self._compute_health_score(data, anomalies)

        record = HealthRecord(
            user_id=data.user_id,
            timestamp=data.timestamp or datetime.utcnow(),
            heart_rate=data.heart_rate,
            heart_rate_above_threshold=data.heart_rate is not None and data.heart_rate > settings.hr_high,
            blood_pressure=data.blood_pressure,
            blood_pressure_above_threshold=self._bp_above_threshold(data.blood_pressure),
            glucose_level=data.glucose_level,
            glucose_above_threshold=data.glucose_level is not None and data.glucose_level > settings.glucose_high,
            oxygen_saturation=data.oxygen_saturation,
            spo2_below_threshold=data.oxygen_saturation is not None and data.oxygen_saturation < settings.spo2_low,
            alert_triggered=len(anomalies) > 0,
            caregiver_notified=any(a["severity"] in ("high", "critical") for a in anomalies),
            health_score=health_score,
            ai_analysis=self._format_analysis(anomalies) if anomalies else None,
        )

        self.db.add(record)
        await self.db.commit()
        await self.db.refresh(record)
        return record

    def _detect_anomalies(self, data: HealthRecordCreate) -> list[dict]:
        anomalies = []
        if data.heart_rate:
            if data.heart_rate < 45 or data.heart_rate > 120:
                anomalies.append({"field": "heart_rate", "value": data.heart_rate, "severity": "critical"})
            elif data.heart_rate < settings.hr_low or data.heart_rate > settings.hr_high:
                anomalies.append({"field": "heart_rate", "value": data.heart_rate, "severity": "medium"})

        if data.oxygen_saturation:
            if data.oxygen_saturation < 90:
                anomalies.append({"field": "spo2", "value": data.oxygen_saturation, "severity": "critical"})
            elif data.oxygen_saturation < settings.spo2_low:
                anomalies.append({"field": "spo2", "value": data.oxygen_saturation, "severity": "high"})

        if data.glucose_level:
            if data.glucose_level < 55 or data.glucose_level > 250:
                anomalies.append({"field": "glucose", "value": data.glucose_level, "severity": "critical"})
            elif data.glucose_level < settings.glucose_low or data.glucose_level > settings.glucose_high:
                anomalies.append({"field": "glucose", "value": data.glucose_level, "severity": "medium"})

        return anomalies

    def _compute_health_score(self, data: HealthRecordCreate, anomalies: list[dict]) -> float:
        score = 100.0
        for anomaly in anomalies:
            penalty = {"low": 5, "medium": 15, "high": 25, "critical": 40}.get(anomaly["severity"], 0)
            score -= penalty
        return max(0.0, min(100.0, score))

    def _bp_above_threshold(self, bp: str | None) -> bool:
        if not bp:
            return False
        try:
            systolic = int(bp.split("/")[0].strip())
            return systolic > settings.bp_systolic_high
        except Exception:
            return False

    def _format_analysis(self, anomalies: list[dict]) -> str:
        parts = [f"{a['field']} anomaly detected (value: {a['value']}, severity: {a['severity']})" for a in anomalies]
        return "; ".join(parts)

    async def analyze_user_health(self, user_id: str) -> HealthAnalysisResult:
        result = await self.db.execute(
            select(HealthRecord)
            .where(HealthRecord.user_id == UUID(user_id))
            .order_by(desc(HealthRecord.timestamp))
            .limit(5)
        )
        recent = result.scalars().all()

        if not recent:
            return HealthAnalysisResult(
                user_id=user_id,
                timestamp=datetime.utcnow(),
                health_score=0,
                risk_level="low",
                anomalies=[],
                recommendations=["No recent health data. Please ensure device is connected."],
                alert_triggered=False,
            )

        avg_score = sum(r.health_score or 100 for r in recent) / len(recent)
        anomalies = [r.ai_analysis for r in recent if r.ai_analysis]
        risk = "low" if avg_score >= 80 else "medium" if avg_score >= 60 else "high" if avg_score >= 40 else "critical"

        return HealthAnalysisResult(
            user_id=user_id,
            timestamp=datetime.utcnow(),
            health_score=round(avg_score, 1),
            risk_level=risk,
            anomalies=anomalies,
            recommendations=self._get_recommendations(risk),
            alert_triggered=risk in ("high", "critical"),
        )

    def _get_recommendations(self, risk: str) -> list[str]:
        base = ["Stay hydrated throughout the day", "Take medications as scheduled"]
        if risk == "medium":
            return base + ["Monitor blood pressure twice daily", "Rest if feeling fatigued"]
        if risk in ("high", "critical"):
            return base + ["Contact your doctor immediately", "Ask caregiver to visit", "Avoid strenuous activity"]
        return base + ["Light walking recommended", "Maintain current routine"]
