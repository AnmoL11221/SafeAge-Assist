from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from datetime import datetime, timedelta
from uuid import UUID

from ..database import get_db
from ..models.health import HealthRecord, SafetyRecord
from ..models.user import User
from ..schemas.health import HealthRecordCreate, HealthRecordOut, SafetyRecordOut, HealthAnalysisResult
from ..services.health_service import HealthService
from ..dependencies import get_current_user, get_patient_ids_for_caregiver
from .websocket import publish_event

router = APIRouter(prefix="/health", tags=["health"])


async def _assert_access(requesting_user: User, target_user_id: UUID, db: AsyncSession):
    """Ensure the requesting user can access the target user's data."""
    if requesting_user.role == "elderly":
        if requesting_user.id != target_user_id:
            raise HTTPException(status_code=403, detail="Access denied")
    elif requesting_user.role == "caregiver":
        patient_ids = await get_patient_ids_for_caregiver(requesting_user, db)
        if target_user_id not in patient_ids:
            raise HTTPException(status_code=403, detail="Patient not in your care list")


@router.get("/records/{user_id}", response_model=list[HealthRecordOut])
async def get_health_records(
    user_id: UUID,
    limit: int = Query(default=24, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    result = await db.execute(
        select(HealthRecord)
        .where(HealthRecord.user_id == user_id)
        .order_by(desc(HealthRecord.timestamp))
        .limit(limit)
    )
    return result.scalars().all()


@router.get("/latest/{user_id}", response_model=HealthRecordOut)
async def get_latest_health(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    result = await db.execute(
        select(HealthRecord)
        .where(HealthRecord.user_id == user_id)
        .order_by(desc(HealthRecord.timestamp))
        .limit(1)
    )
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="No health records found")
    return record


@router.post("/records", response_model=HealthRecordOut, status_code=201)
async def create_health_record(
    data: HealthRecordCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, data.user_id, db)
    service = HealthService(db)
    record = await service.create_and_analyze(data)

    # Publish WebSocket event if an alert was triggered
    if record.alert_triggered:
        await publish_event(str(data.user_id), {
            "type": "health_alert",
            "user_id": str(data.user_id),
            "severity": "critical" if record.health_score < 40 else "high",
            "message": record.ai_analysis or "Health anomaly detected",
            "health_score": record.health_score,
            "timestamp": record.timestamp.isoformat(),
        })
        # Also notify all caregivers watching this patient
        from ..models.user import CaregiverPatient
        caregivers = await db.execute(
            select(CaregiverPatient.caregiver_id).where(
                CaregiverPatient.patient_id == data.user_id
            )
        )
        for cg_id in caregivers.scalars().all():
            await publish_event(str(cg_id), {
                "type": "patient_alert",
                "patient_id": str(data.user_id),
                "severity": "critical" if record.health_score < 40 else "high",
                "message": record.ai_analysis or "Health anomaly detected",
                "timestamp": record.timestamp.isoformat(),
            })

    return record


@router.post("/analyze/{user_id}", response_model=HealthAnalysisResult)
async def analyze_health(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    service = HealthService(db)
    return await service.analyze_user_health(str(user_id))


@router.get("/history/{user_id}")
async def get_health_history(
    user_id: UUID,
    days: int = Query(default=7, ge=1, le=30),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    since = datetime.utcnow() - timedelta(days=days)
    result = await db.execute(
        select(HealthRecord)
        .where(HealthRecord.user_id == user_id, HealthRecord.timestamp >= since)
        .order_by(HealthRecord.timestamp)
    )
    return [
        {
            "timestamp": r.timestamp.isoformat(),
            "heart_rate": r.heart_rate,
            "glucose_level": r.glucose_level,
            "oxygen_saturation": r.oxygen_saturation,
            "health_score": r.health_score,
            "alert_triggered": r.alert_triggered,
        }
        for r in result.scalars().all()
    ]


@router.get("/safety/{user_id}", response_model=list[SafetyRecordOut])
async def get_safety_records(
    user_id: UUID,
    limit: int = Query(default=24, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    result = await db.execute(
        select(SafetyRecord)
        .where(SafetyRecord.user_id == user_id)
        .order_by(desc(SafetyRecord.timestamp))
        .limit(limit)
    )
    return result.scalars().all()


@router.post("/safety", status_code=201)
async def create_safety_record(
    user_id: UUID,
    movement_activity: str,
    fall_detected: bool = False,
    location: str | None = None,
    post_fall_inactivity_seconds: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _assert_access(current_user, user_id, db)
    record = SafetyRecord(
        user_id=user_id,
        movement_activity=movement_activity,
        fall_detected=fall_detected,
        location=location,
        post_fall_inactivity_seconds=post_fall_inactivity_seconds,
        alert_triggered=fall_detected or post_fall_inactivity_seconds > 300,
        caregiver_notified=fall_detected,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)

    if record.alert_triggered:
        await publish_event(str(user_id), {
            "type": "safety_alert",
            "user_id": str(user_id),
            "fall_detected": fall_detected,
            "location": location,
            "inactivity_seconds": post_fall_inactivity_seconds,
            "timestamp": record.timestamp.isoformat(),
        })

    return record
