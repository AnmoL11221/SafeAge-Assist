from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc, func
from datetime import datetime, timedelta, date
from uuid import UUID

from ..database import get_db
from ..models.medication import MedicationReminder, Medication, MedicationAdherence

router = APIRouter(prefix="/medications", tags=["medications"])


@router.get("/schedule/{user_id}")
async def get_schedule(user_id: UUID, db: AsyncSession = Depends(get_db)):
    today_start = datetime.combine(date.today(), datetime.min.time())
    today_end = today_start + timedelta(days=1)

    result = await db.execute(
        select(MedicationReminder)
        .where(
            MedicationReminder.user_id == user_id,
            MedicationReminder.timestamp >= today_start,
            MedicationReminder.timestamp < today_end,
        )
        .order_by(MedicationReminder.scheduled_time)
    )
    reminders = result.scalars().all()
    return {
        "date": date.today().isoformat(),
        "reminders": [
            {
                "id": str(r.id),
                "type": r.reminder_type,
                "scheduled_time": r.scheduled_time,
                "sent": r.reminder_sent,
                "acknowledged": r.acknowledged,
                "medication_name": r.medication_name,
            }
            for r in reminders
        ],
    }


@router.post("/acknowledge/{reminder_id}")
async def acknowledge_reminder(reminder_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(MedicationReminder).where(MedicationReminder.id == reminder_id)
    )
    reminder = result.scalar_one_or_none()
    if not reminder:
        raise HTTPException(status_code=404, detail="Reminder not found")

    reminder.acknowledged = True
    reminder.acknowledged_at = datetime.utcnow()
    await db.commit()
    return {"success": True, "acknowledged_at": reminder.acknowledged_at}


@router.get("/adherence/{user_id}")
async def get_adherence(
    user_id: UUID,
    days: int = Query(default=30, ge=1, le=90),
    db: AsyncSession = Depends(get_db),
):
    since = datetime.utcnow() - timedelta(days=days)
    result = await db.execute(
        select(MedicationAdherence)
        .where(
            MedicationAdherence.user_id == user_id,
            MedicationAdherence.date >= since,
        )
        .order_by(MedicationAdherence.date)
    )
    records = result.scalars().all()

    if not records:
        return {"user_id": str(user_id), "days": days, "adherence_rate": 0, "history": []}

    avg = sum(r.adherence_rate for r in records) / len(records)
    return {
        "user_id": str(user_id),
        "days": days,
        "adherence_rate": round(avg, 1),
        "history": [
            {"date": r.date.date().isoformat(), "rate": r.adherence_rate, "taken": r.total_taken, "scheduled": r.total_scheduled}
            for r in records
        ],
    }


@router.get("/medications/{user_id}")
async def get_medications(user_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Medication)
        .where(Medication.user_id == user_id, Medication.is_active == True)
    )
    meds = result.scalars().all()
    return [
        {
            "id": str(m.id),
            "name": m.name,
            "dosage": m.dosage,
            "frequency": m.frequency,
            "scheduled_times": m.scheduled_times,
            "instructions": m.instructions,
        }
        for m in meds
    ]
