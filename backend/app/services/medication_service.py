from datetime import datetime, timedelta, date, time
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from uuid import UUID
import json

from ..models.medication import Medication, MedicationReminder, MedicationAdherence
from ..models.emergency import Alert


class MedicationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    # ── Schedule management ───────────────────────────────────────────────

    async def create_medication(
        self,
        user_id: UUID,
        name: str,
        dosage: str,
        frequency: str,
        scheduled_times: list[str],
        instructions: str | None = None,
    ) -> Medication:
        med = Medication(
            user_id=user_id,
            name=name,
            dosage=dosage,
            frequency=frequency,
            scheduled_times=json.dumps(scheduled_times),
            instructions=instructions,
        )
        self.db.add(med)
        await self.db.commit()
        await self.db.refresh(med)
        return med

    async def get_active_medications(self, user_id: UUID) -> list[Medication]:
        result = await self.db.execute(
            select(Medication).where(
                Medication.user_id == user_id,
                Medication.is_active == True,
            )
        )
        return list(result.scalars().all())

    async def deactivate_medication(self, medication_id: UUID) -> None:
        result = await self.db.execute(
            select(Medication).where(Medication.id == medication_id)
        )
        med = result.scalar_one_or_none()
        if med:
            med.is_active = False
            await self.db.commit()

    # ── Reminder generation ───────────────────────────────────────────────

    async def generate_todays_reminders(self, user_id: UUID) -> list[MedicationReminder]:
        """Create MedicationReminder rows for today based on active medications."""
        today_start = datetime.combine(date.today(), time.min)
        today_end = today_start + timedelta(days=1)

        existing = await self.db.execute(
            select(func.count(MedicationReminder.id)).where(
                MedicationReminder.user_id == user_id,
                MedicationReminder.timestamp >= today_start,
                MedicationReminder.timestamp < today_end,
            )
        )
        if existing.scalar() > 0:
            return []  # Already generated today

        medications = await self.get_active_medications(user_id)
        created = []

        for med in medications:
            times = json.loads(med.scheduled_times or "[]")
            for t_str in times:
                try:
                    h, m = map(int, t_str.split(":"))
                    sched_dt = datetime.combine(date.today(), time(h, m))
                except (ValueError, TypeError):
                    continue

                reminder = MedicationReminder(
                    user_id=user_id,
                    timestamp=sched_dt,
                    reminder_type="Medication",
                    scheduled_time=t_str,
                    medication_name=med.name,
                    reminder_sent=False,
                    acknowledged=False,
                )
                self.db.add(reminder)
                created.append(reminder)

        if created:
            await self.db.commit()
            for r in created:
                await self.db.refresh(r)

        return created

    async def acknowledge_reminder(self, reminder_id: UUID) -> MedicationReminder:
        result = await self.db.execute(
            select(MedicationReminder).where(MedicationReminder.id == reminder_id)
        )
        reminder = result.scalar_one_or_none()
        if not reminder:
            raise ValueError(f"Reminder {reminder_id} not found")

        reminder.acknowledged = True
        reminder.acknowledged_at = datetime.utcnow()
        await self.db.commit()
        await self.db.refresh(reminder)
        await self._update_daily_adherence(reminder.user_id)
        return reminder

    # ── Adherence calculation ─────────────────────────────────────────────

    async def _update_daily_adherence(self, user_id: UUID, target_date: date | None = None) -> MedicationAdherence:
        target_date = target_date or date.today()
        day_start = datetime.combine(target_date, time.min)
        day_end = day_start + timedelta(days=1)

        result = await self.db.execute(
            select(MedicationReminder).where(
                and_(
                    MedicationReminder.user_id == user_id,
                    MedicationReminder.reminder_type == "Medication",
                    MedicationReminder.timestamp >= day_start,
                    MedicationReminder.timestamp < day_end,
                )
            )
        )
        reminders = list(result.scalars().all())

        total = len(reminders)
        taken = sum(1 for r in reminders if r.acknowledged)
        rate = round((taken / total * 100), 1) if total > 0 else 0.0

        existing = await self.db.execute(
            select(MedicationAdherence).where(
                MedicationAdherence.user_id == user_id,
                MedicationAdherence.date >= day_start,
                MedicationAdherence.date < day_end,
            )
        )
        record = existing.scalar_one_or_none()

        if record:
            record.total_scheduled = total
            record.total_taken = taken
            record.adherence_rate = rate
        else:
            record = MedicationAdherence(
                user_id=user_id,
                date=day_start,
                total_scheduled=total,
                total_taken=taken,
                adherence_rate=rate,
            )
            self.db.add(record)

        await self.db.commit()
        await self.db.refresh(record)
        return record

    async def get_adherence_summary(self, user_id: UUID, days: int = 30) -> dict:
        since = datetime.utcnow() - timedelta(days=days)
        result = await self.db.execute(
            select(MedicationAdherence).where(
                MedicationAdherence.user_id == user_id,
                MedicationAdherence.date >= since,
            ).order_by(MedicationAdherence.date)
        )
        records = list(result.scalars().all())

        if not records:
            return {"user_id": str(user_id), "days": days, "adherence_rate": 0.0, "history": []}

        avg = sum(r.adherence_rate for r in records) / len(records)
        return {
            "user_id": str(user_id),
            "days": days,
            "adherence_rate": round(avg, 1),
            "history": [
                {
                    "date": r.date.date().isoformat(),
                    "rate": r.adherence_rate,
                    "taken": r.total_taken,
                    "scheduled": r.total_scheduled,
                }
                for r in records
            ],
        }

    # ── Missed dose detection ─────────────────────────────────────────────

    async def detect_missed_doses(self, user_id: UUID) -> list[dict]:
        """Return overdue unacknowledged reminders from today."""
        now = datetime.utcnow()
        today_start = datetime.combine(date.today(), time.min)

        result = await self.db.execute(
            select(MedicationReminder).where(
                and_(
                    MedicationReminder.user_id == user_id,
                    MedicationReminder.reminder_type == "Medication",
                    MedicationReminder.timestamp >= today_start,
                    MedicationReminder.timestamp <= now,
                    MedicationReminder.acknowledged == False,
                )
            ).order_by(MedicationReminder.timestamp)
        )
        overdue = list(result.scalars().all())

        missed = []
        for r in overdue:
            overdue_minutes = int((now - r.timestamp).total_seconds() / 60)
            severity = "critical" if overdue_minutes >= 180 else "high" if overdue_minutes >= 60 else "medium"
            missed.append({
                "reminder_id": str(r.id),
                "medication_name": r.medication_name or "Unknown",
                "scheduled_time": r.scheduled_time,
                "overdue_minutes": overdue_minutes,
                "severity": severity,
            })

        if missed:
            await self._create_missed_dose_alert(user_id, missed)

        return missed

    async def _create_missed_dose_alert(self, user_id: UUID, missed: list[dict]) -> None:
        names = ", ".join(m["medication_name"] for m in missed[:3])
        severity = max((m["severity"] for m in missed), key=lambda s: ["medium","high","critical"].index(s))
        alert = Alert(
            user_id=user_id,
            alert_type="medication",
            severity=severity,
            message=f"Missed dose(s): {names}. {len(missed)} medication(s) overdue.",
            source_agent="medication_service",
        )
        self.db.add(alert)
        await self.db.commit()
