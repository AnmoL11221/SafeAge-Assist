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

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/records/{user_id}", response_model=list[HealthRecordOut])
async def get_health_records(
    user_id: UUID,
    limit: int = Query(default=24, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(HealthRecord)
        .where(HealthRecord.user_id == user_id)
        .order_by(desc(HealthRecord.timestamp))
        .limit(limit)
    )
    return result.scalars().all()


@router.get("/latest/{user_id}", response_model=HealthRecordOut)
async def get_latest_health(user_id: UUID, db: AsyncSession = Depends(get_db)):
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
):
    service = HealthService(db)
    return await service.create_and_analyze(data)


@router.post("/analyze/{user_id}", response_model=HealthAnalysisResult)
async def analyze_health(user_id: UUID, db: AsyncSession = Depends(get_db)):
    service = HealthService(db)
    return await service.analyze_user_health(str(user_id))


@router.get("/history/{user_id}")
async def get_health_history(
    user_id: UUID,
    days: int = Query(default=7, ge=1, le=30),
    db: AsyncSession = Depends(get_db),
):
    since = datetime.utcnow() - timedelta(days=days)
    result = await db.execute(
        select(HealthRecord)
        .where(HealthRecord.user_id == user_id, HealthRecord.timestamp >= since)
        .order_by(HealthRecord.timestamp)
    )
    records = result.scalars().all()
    return [
        {
            "timestamp": r.timestamp.isoformat(),
            "heart_rate": r.heart_rate,
            "glucose_level": r.glucose_level,
            "oxygen_saturation": r.oxygen_saturation,
            "health_score": r.health_score,
            "alert_triggered": r.alert_triggered,
        }
        for r in records
    ]


@router.get("/safety/{user_id}", response_model=list[SafetyRecordOut])
async def get_safety_records(
    user_id: UUID,
    limit: int = Query(default=24, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(SafetyRecord)
        .where(SafetyRecord.user_id == user_id)
        .order_by(desc(SafetyRecord.timestamp))
        .limit(limit)
    )
    return result.scalars().all()
