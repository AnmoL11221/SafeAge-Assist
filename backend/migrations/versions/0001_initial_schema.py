"""Initial schema — all tables

Revision ID: 0001
Revises:
Create Date: 2026-05-16
"""
from typing import Sequence, Union
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from alembic import op

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── Enums ────────────────────────────────────────────────────────────
    user_role = postgresql.ENUM("elderly", "caregiver", name="user_role", create_type=False)
    user_role.create(op.get_bind(), checkfirst=True)

    reminder_type = postgresql.ENUM("Medication", "Exercise", "Hydration", "Appointment", name="reminder_type", create_type=False)
    reminder_type.create(op.get_bind(), checkfirst=True)

    emergency_type = postgresql.ENUM("sos", "fall", "health_critical", "inactivity", name="emergency_type", create_type=False)
    emergency_type.create(op.get_bind(), checkfirst=True)

    alert_severity = postgresql.ENUM("low", "medium", "high", "critical", name="alert_severity", create_type=False)
    alert_severity.create(op.get_bind(), checkfirst=True)

    # ── users ────────────────────────────────────────────────────────────
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(255), nullable=False),
        sa.Column("phone", sa.String(50)),
        sa.Column("role", sa.Enum("elderly", "caregiver", name="user_role"), nullable=False),
        sa.Column("device_id", sa.String(50), unique=True),
        sa.Column("is_active", sa.Boolean, default=True, nullable=False),
        sa.Column("created_at", sa.DateTime, nullable=False),
        sa.Column("updated_at", sa.DateTime, nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"])
    op.create_index("ix_users_device_id", "users", ["device_id"])

    # ── caregiver_patients ────────────────────────────────────────────────
    op.create_table(
        "caregiver_patients",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("caregiver_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("patient_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime, nullable=False),
    )

    # ── health_records ────────────────────────────────────────────────────
    op.create_table(
        "health_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("timestamp", sa.DateTime, nullable=False),
        sa.Column("heart_rate", sa.Integer),
        sa.Column("heart_rate_above_threshold", sa.Boolean, default=False, nullable=False),
        sa.Column("blood_pressure", sa.String(30)),
        sa.Column("blood_pressure_above_threshold", sa.Boolean, default=False, nullable=False),
        sa.Column("glucose_level", sa.Float),
        sa.Column("glucose_above_threshold", sa.Boolean, default=False, nullable=False),
        sa.Column("oxygen_saturation", sa.Float),
        sa.Column("spo2_below_threshold", sa.Boolean, default=False, nullable=False),
        sa.Column("alert_triggered", sa.Boolean, default=False, nullable=False),
        sa.Column("caregiver_notified", sa.Boolean, default=False, nullable=False),
        sa.Column("health_score", sa.Float),
        sa.Column("ai_analysis", sa.Text),
    )
    op.create_index("ix_health_records_user_id", "health_records", ["user_id"])
    op.create_index("ix_health_records_timestamp", "health_records", ["timestamp"])

    # ── safety_records ────────────────────────────────────────────────────
    op.create_table(
        "safety_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("timestamp", sa.DateTime, nullable=False),
        sa.Column("movement_activity", sa.String(100)),
        sa.Column("fall_detected", sa.Boolean, default=False, nullable=False),
        sa.Column("impact_force_level", sa.String(50)),
        sa.Column("post_fall_inactivity_seconds", sa.Integer, default=0, nullable=False),
        sa.Column("location", sa.String(100)),
        sa.Column("alert_triggered", sa.Boolean, default=False, nullable=False),
        sa.Column("caregiver_notified", sa.Boolean, default=False, nullable=False),
    )
    op.create_index("ix_safety_records_user_id", "safety_records", ["user_id"])
    op.create_index("ix_safety_records_timestamp", "safety_records", ["timestamp"])

    # ── medications ───────────────────────────────────────────────────────
    op.create_table(
        "medications",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("dosage", sa.String(100), nullable=False),
        sa.Column("frequency", sa.String(200), nullable=False),
        sa.Column("scheduled_times", sa.String(500)),
        sa.Column("is_active", sa.Boolean, default=True, nullable=False),
        sa.Column("instructions", sa.String(500)),
        sa.Column("created_at", sa.DateTime, nullable=False),
    )
    op.create_index("ix_medications_user_id", "medications", ["user_id"])

    # ── medication_reminders ──────────────────────────────────────────────
    op.create_table(
        "medication_reminders",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("timestamp", sa.DateTime, nullable=False),
        sa.Column("reminder_type", sa.Enum("Medication", "Exercise", "Hydration", "Appointment", name="reminder_type"), nullable=False),
        sa.Column("scheduled_time", sa.String(20), nullable=False),
        sa.Column("reminder_sent", sa.Boolean, default=False, nullable=False),
        sa.Column("acknowledged", sa.Boolean, default=False, nullable=False),
        sa.Column("acknowledged_at", sa.DateTime),
        sa.Column("medication_name", sa.String(200)),
    )
    op.create_index("ix_medication_reminders_user_id", "medication_reminders", ["user_id"])
    op.create_index("ix_medication_reminders_timestamp", "medication_reminders", ["timestamp"])

    # ── medication_adherence ──────────────────────────────────────────────
    op.create_table(
        "medication_adherence",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("date", sa.DateTime, nullable=False),
        sa.Column("total_scheduled", sa.Integer, default=0, nullable=False),
        sa.Column("total_taken", sa.Integer, default=0, nullable=False),
        sa.Column("adherence_rate", sa.Float, default=0.0, nullable=False),
    )
    op.create_index("ix_medication_adherence_user_id", "medication_adherence", ["user_id"])
    op.create_index("ix_medication_adherence_date", "medication_adherence", ["date"])

    # ── emergency_events ──────────────────────────────────────────────────
    op.create_table(
        "emergency_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("triggered_at", sa.DateTime, nullable=False),
        sa.Column("event_type", sa.Enum("sos", "fall", "health_critical", "inactivity", name="emergency_type"), nullable=False),
        sa.Column("location", sa.String(200)),
        sa.Column("resolved_at", sa.DateTime),
        sa.Column("responded_by", sa.String(200)),
        sa.Column("notes", sa.Text),
        sa.Column("caregiver_notified", sa.Boolean, default=False, nullable=False),
        sa.Column("emergency_services_called", sa.Boolean, default=False, nullable=False),
    )
    op.create_index("ix_emergency_events_user_id", "emergency_events", ["user_id"])
    op.create_index("ix_emergency_events_triggered_at", "emergency_events", ["triggered_at"])

    # ── alerts ────────────────────────────────────────────────────────────
    op.create_table(
        "alerts",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime, nullable=False),
        sa.Column("alert_type", sa.String(50), nullable=False),
        sa.Column("severity", sa.Enum("low", "medium", "high", "critical", name="alert_severity"), nullable=False),
        sa.Column("message", sa.Text, nullable=False),
        sa.Column("acknowledged", sa.Boolean, default=False, nullable=False),
        sa.Column("acknowledged_at", sa.DateTime),
        sa.Column("acknowledged_by", sa.String(200)),
        sa.Column("resolved_at", sa.DateTime),
        sa.Column("source_agent", sa.String(100)),
    )
    op.create_index("ix_alerts_user_id", "alerts", ["user_id"])
    op.create_index("ix_alerts_created_at", "alerts", ["created_at"])


def downgrade() -> None:
    op.drop_table("alerts")
    op.drop_table("emergency_events")
    op.drop_table("medication_adherence")
    op.drop_table("medication_reminders")
    op.drop_table("medications")
    op.drop_table("safety_records")
    op.drop_table("health_records")
    op.drop_table("caregiver_patients")
    op.drop_table("users")

    op.execute("DROP TYPE IF EXISTS alert_severity")
    op.execute("DROP TYPE IF EXISTS emergency_type")
    op.execute("DROP TYPE IF EXISTS reminder_type")
    op.execute("DROP TYPE IF EXISTS user_role")
