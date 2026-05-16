from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from ..database import get_db
from ..models.user import User
from ..services.medication_service import MedicationService
from ..dependencies import get_current_user, get_patient_ids_for_caregiver
from .websocket import publish_event
from pydantic import BaseModel

router = APIRouter(prefix="/medications", tags=["medications"])


class MedicationCreate(BaseModel):
    name: str
    dosage: str
    frequency: str
    scheduled_times: list[str]
    instructions: str | None = None


async def _assert_access(requesting_user: User, target_user_id: UUID, db: AsyncSession):
    if requesting_user.role == "elderly":
        if requesting_user.id != target_user_id:
            raise HTTPException(status_code=403, detail="Access denied")
    elif requesting_user.role == "caregiver":
        patient_ids = await get_patient_ids_for_caregiver(requesting_user, db)
        if target_user_id not in patient_ids:
            raise HTTPException(status_code=403, detail="Patient not in your care list")


@router.post("/medications/{user_id}", status_code=201)
async def create_medication(
    user_id: UUID,
    data: MedicationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    svc = MedicationService(db)
    med = await svc.create_medication(
        user_id=user_id,
        name=data.name,
        dosage=data.dosage,
        frequency=data.frequency,
        scheduled_times=data.scheduled_times,
        instructions=data.instructions,
    )
    return {"id": str(med.id), "name": med.name, "dosage": med.dosage}


@router.get("/medications/{user_id}")
async def get_medications(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    svc = MedicationService(db)
    meds = await svc.get_active_medications(user_id)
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


@router.get("/schedule/{user_id}")
async def get_schedule(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    svc = MedicationService(db)
    await svc.generate_todays_reminders(user_id)

    from ..models.medication import MedicationReminder
    from sqlalchemy import select
    from datetime import date, datetime, timedelta, time

    today_start = datetime.combine(date.today(), time.min)
    today_end = today_start + timedelta(days=1)

    result = await db.execute(
        select(MedicationReminder).where(
            MedicationReminder.user_id == user_id,
            MedicationReminder.timestamp >= today_start,
            MedicationReminder.timestamp < today_end,
        ).order_by(MedicationReminder.scheduled_time)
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
                "acknowledged_at": r.acknowledged_at.isoformat() if r.acknowledged_at else None,
            }
            for r in reminders
        ],
    }


@router.post("/acknowledge/{reminder_id}")
async def acknowledge_reminder(
    reminder_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    svc = MedicationService(db)
    try:
        reminder = await svc.acknowledge_reminder(reminder_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    # Publish acknowledgement to caregiver's WebSocket
    await publish_event(str(reminder.user_id), {
        "type": "medication_acknowledged",
        "user_id": str(reminder.user_id),
        "reminder_id": str(reminder.id),
        "medication_name": reminder.medication_name,
        "acknowledged_at": reminder.acknowledged_at.isoformat(),
    })

    return {"success": True, "acknowledged_at": reminder.acknowledged_at.isoformat()}


@router.get("/adherence/{user_id}")
async def get_adherence(
    user_id: UUID,
    days: int = Query(default=30, ge=1, le=90),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    svc = MedicationService(db)
    return await svc.get_adherence_summary(user_id, days)


@router.get("/missed/{user_id}")
async def get_missed_doses(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    svc = MedicationService(db)
    missed = await svc.detect_missed_doses(user_id)

    if missed:
        # Notify caregivers via WebSocket
        from ..models.user import CaregiverPatient
        from sqlalchemy import select
        cg_result = await db.execute(
            select(CaregiverPatient.caregiver_id).where(
                CaregiverPatient.patient_id == user_id
            )
        )
        for cg_id in cg_result.scalars().all():
            await publish_event(str(cg_id), {
                "type": "missed_doses",
                "patient_id": str(user_id),
                "count": len(missed),
                "doses": missed,
            })

    return {"user_id": str(user_id), "missed_count": len(missed), "doses": missed}


@router.delete("/medications/{medication_id}")
async def deactivate_medication(
    medication_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    svc = MedicationService(db)
    await svc.deactivate_medication(medication_id)
    return {"success": True}
