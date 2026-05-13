"""
Ingest the SafeAge Assist CSV datasets into PostgreSQL.
Run once after the database is initialized.

Usage:
    python scripts/ingest_dataset.py
"""
import asyncio
import csv
import os
import sys
import uuid
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.database import Base
from app.models.health import HealthRecord, SafetyRecord
from app.models.medication import MedicationReminder
from app.models.user import User
from passlib.context import CryptContext

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://safeage:safeage_secret@localhost:5432/safeage")
DATASET_DIR = Path(__file__).parent.parent.parent / "dataset"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Map device IDs to user UUIDs (seeded users)
DEVICE_USERS = {
    "D1000": ("user-d1000-0000-0000-000000000000", "Margaret Thompson", "elderly"),
    "D1001": ("user-d1001-0000-0000-000000000000", "Robert Chen", "elderly"),
    "D1002": ("user-d1002-0000-0000-000000000000", "Eleanor Walsh", "elderly"),
    "D1003": ("user-d1003-0000-0000-000000000000", "Harold Patel", "elderly"),
}


def parse_bool(val: str) -> bool:
    return str(val).strip().lower() in ("yes", "true", "1")


def parse_dt(val: str) -> datetime:
    for fmt in ("%m/%d/%Y %H:%M", "%Y-%m-%d %H:%M", "%m/%d/%Y"):
        try:
            return datetime.strptime(val.strip(), fmt)
        except ValueError:
            continue
    return datetime.utcnow()


async def seed_users(session: AsyncSession):
    print("Seeding demo users...")
    for device_id, (user_id, name, role) in DEVICE_USERS.items():
        email = f"{name.lower().replace(' ', '.')}@safeage.demo"
        user = User(
            id=uuid.UUID(user_id.replace("user-", "").replace("-", "")[:32].ljust(32, "0")),
            email=email,
            hashed_password=pwd_context.hash("demo1234"),
            full_name=name,
            role=role,
            device_id=device_id,
            is_active=True,
        )
        session.add(user)
    await session.commit()
    print(f"  ✓ Seeded {len(DEVICE_USERS)} users")


async def ingest_health(session: AsyncSession, user_map: dict[str, uuid.UUID]):
    path = DATASET_DIR / "health_monitoring.csv"
    print(f"Ingesting health monitoring data from {path}...")
    count = 0
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        batch = []
        for row in reader:
            device_id = row.get("Device-ID/User-ID", "").strip()
            if device_id not in user_map:
                continue
            record = HealthRecord(
                user_id=user_map[device_id],
                timestamp=parse_dt(row.get("Timestamp", "")),
                heart_rate=int(row["Heart Rate"]) if row.get("Heart Rate", "").strip().isdigit() else None,
                heart_rate_above_threshold=parse_bool(row.get("Heart Rate Below/Above Threshold (Yes/No)", "")),
                blood_pressure=row.get("Blood Pressure", "").strip() or None,
                blood_pressure_above_threshold=parse_bool(row.get("Blood Pressure Below/Above Threshold (Yes/No)", "")),
                glucose_level=float(row["Glucose Levels"]) if row.get("Glucose Levels", "").strip().replace(".", "").isdigit() else None,
                glucose_above_threshold=parse_bool(row.get("Glucose Levels Below/Above Threshold (Yes/No)", "")),
                oxygen_saturation=float(row["Oxygen Saturation (SpO₂%)"]) if row.get("Oxygen Saturation (SpO₂%)", "").strip().replace(".", "").isdigit() else None,
                spo2_below_threshold=parse_bool(row.get("SpO₂ Below Threshold (Yes/No)", "")),
                alert_triggered=parse_bool(row.get("Alert Triggered (Yes/No)", "")),
                caregiver_notified=parse_bool(row.get("Caregiver Notified (Yes/No)", "")),
            )
            batch.append(record)
            count += 1
            if len(batch) >= 500:
                session.add_all(batch)
                await session.commit()
                batch = []
        if batch:
            session.add_all(batch)
            await session.commit()
    print(f"  ✓ Ingested {count} health records")


async def ingest_reminders(session: AsyncSession, user_map: dict[str, uuid.UUID]):
    path = DATASET_DIR / "daily_reminder.csv"
    print(f"Ingesting daily reminders from {path}...")
    count = 0
    valid_types = {"Medication", "Exercise", "Hydration", "Appointment"}
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        batch = []
        for row in reader:
            device_id = row.get("Device-ID/User-ID", "").strip()
            if device_id not in user_map:
                continue
            rtype = row.get("Reminder Type", "Medication").strip().title()
            if rtype not in valid_types:
                rtype = "Medication"
            record = MedicationReminder(
                user_id=user_map[device_id],
                timestamp=parse_dt(row.get("Timestamp", "")),
                reminder_type=rtype,
                scheduled_time=row.get("Scheduled Time", "08:00").strip()[:8],
                reminder_sent=parse_bool(row.get("Reminder Sent (Yes/No)", "")),
                acknowledged=parse_bool(row.get("Acknowledged (Yes/No)", "")),
            )
            batch.append(record)
            count += 1
            if len(batch) >= 500:
                session.add_all(batch)
                await session.commit()
                batch = []
        if batch:
            session.add_all(batch)
            await session.commit()
    print(f"  ✓ Ingested {count} reminder records")


async def ingest_safety(session: AsyncSession, user_map: dict[str, uuid.UUID]):
    path = DATASET_DIR / "safety_monitoring.csv"
    print(f"Ingesting safety monitoring data from {path}...")
    count = 0
    with open(path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        batch = []
        for row in reader:
            device_id = row.get("Device-ID/User-ID", "").strip()
            if device_id not in user_map:
                continue
            inactivity = row.get("Post-Fall Inactivity Duration (Seconds)", "0").strip()
            try:
                inactivity_sec = int(inactivity)
            except ValueError:
                inactivity_sec = 0
            record = SafetyRecord(
                user_id=user_map[device_id],
                timestamp=parse_dt(row.get("Timestamp", "")),
                movement_activity=row.get("Movement Activity", "").strip() or None,
                fall_detected=parse_bool(row.get("Fall Detected (Yes/No)", "")),
                impact_force_level=row.get("Impact Force Level", "-").strip() or None,
                post_fall_inactivity_seconds=inactivity_sec,
                location=row.get("Location", "").strip() or None,
                alert_triggered=parse_bool(row.get("Alert Triggered (Yes/No)", "")),
                caregiver_notified=parse_bool(row.get("Caregiver Notified (Yes/No)", "")),
            )
            batch.append(record)
            count += 1
            if len(batch) >= 500:
                session.add_all(batch)
                await session.commit()
                batch = []
        if batch:
            session.add_all(batch)
            await session.commit()
    print(f"  ✓ Ingested {count} safety records")


async def main():
    engine = create_async_engine(DATABASE_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as session:
        await seed_users(session)
        # Build device_id → UUID map (using first 4 devices only for demo)
        user_map = {
            "D1000": uuid.uuid4(),
            "D1001": uuid.uuid4(),
            "D1002": uuid.uuid4(),
            "D1003": uuid.uuid4(),
        }
        await ingest_health(session, user_map)
        await ingest_reminders(session, user_map)
        await ingest_safety(session, user_map)

    await engine.dispose()
    print("\n✅ Dataset ingestion complete!")


if __name__ == "__main__":
    asyncio.run(main())
