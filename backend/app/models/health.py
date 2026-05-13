import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Boolean, Integer, Float, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from ..database import Base


class HealthRecord(Base):
    __tablename__ = "health_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)

    heart_rate: Mapped[int | None] = mapped_column(Integer)
    heart_rate_above_threshold: Mapped[bool] = mapped_column(Boolean, default=False)

    blood_pressure: Mapped[str | None] = mapped_column(String(30))
    blood_pressure_above_threshold: Mapped[bool] = mapped_column(Boolean, default=False)

    glucose_level: Mapped[float | None] = mapped_column(Float)
    glucose_above_threshold: Mapped[bool] = mapped_column(Boolean, default=False)

    oxygen_saturation: Mapped[float | None] = mapped_column(Float)
    spo2_below_threshold: Mapped[bool] = mapped_column(Boolean, default=False)

    alert_triggered: Mapped[bool] = mapped_column(Boolean, default=False)
    caregiver_notified: Mapped[bool] = mapped_column(Boolean, default=False)

    health_score: Mapped[float | None] = mapped_column(Float)
    ai_analysis: Mapped[str | None] = mapped_column(Text)

    user: Mapped["User"] = relationship(back_populates="health_records")


class SafetyRecord(Base):
    __tablename__ = "safety_records"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)

    movement_activity: Mapped[str | None] = mapped_column(String(100))
    fall_detected: Mapped[bool] = mapped_column(Boolean, default=False)
    impact_force_level: Mapped[str | None] = mapped_column(String(50))
    post_fall_inactivity_seconds: Mapped[int] = mapped_column(Integer, default=0)
    location: Mapped[str | None] = mapped_column(String(100))

    alert_triggered: Mapped[bool] = mapped_column(Boolean, default=False)
    caregiver_notified: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped["User"] = relationship(back_populates="safety_records")
