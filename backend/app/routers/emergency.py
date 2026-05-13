from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

from ..database import get_db
from ..models.emergency import EmergencyEvent, Alert

router = APIRouter(prefix="/emergency", tags=["emergency"])


class SOSRequest(BaseModel):
    user_id: UUID
    location: str | None = None


class ResolveRequest(BaseModel):
    notes: str | None = None
    responded_by: str | None = None


@router.post("/sos", status_code=201)
async def trigger_sos(
    data: SOSRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    event = EmergencyEvent(
        user_id=data.user_id,
        event_type="sos",
        location=data.location,
        caregiver_notified=True,
    )
    db.add(event)

    alert = Alert(
        user_id=data.user_id,
        alert_type="emergency",
        severity="critical",
        message=f"SOS triggered by patient. Location: {data.location or 'Unknown'}",
        source_agent="emergency_response",
    )
    db.add(alert)
    await db.commit()

    # In production: send push notification, SMS, call via background task
    background_tasks.add_task(_notify_caregiver, str(data.user_id), "sos")

    return {
        "success": True,
        "event_id": str(event.id),
        "message": "Emergency alert sent to caregiver",
        "timestamp": event.triggered_at.isoformat(),
    }


@router.get("/events/{user_id}")
async def get_emergency_events(user_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(EmergencyEvent)
        .where(EmergencyEvent.user_id == user_id)
        .order_by(desc(EmergencyEvent.triggered_at))
        .limit(20)
    )
    events = result.scalars().all()
    return [
        {
            "id": str(e.id),
            "type": e.event_type,
            "triggered_at": e.triggered_at.isoformat(),
            "location": e.location,
            "resolved": e.resolved_at is not None,
            "resolved_at": e.resolved_at.isoformat() if e.resolved_at else None,
        }
        for e in events
    ]


@router.post("/resolve/{event_id}")
async def resolve_event(
    event_id: UUID,
    data: ResolveRequest,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(EmergencyEvent).where(EmergencyEvent.id == event_id)
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    event.resolved_at = datetime.utcnow()
    event.notes = data.notes
    event.responded_by = data.responded_by
    await db.commit()
    return {"success": True, "resolved_at": event.resolved_at.isoformat()}


@router.get("/alerts/{caregiver_id}")
async def get_caregiver_alerts(caregiver_id: UUID, db: AsyncSession = Depends(get_db)):
    # In production: fetch alerts for all patients the caregiver monitors
    result = await db.execute(
        select(Alert)
        .order_by(desc(Alert.created_at))
        .limit(50)
    )
    alerts = result.scalars().all()
    return [
        {
            "id": str(a.id),
            "user_id": str(a.user_id),
            "type": a.alert_type,
            "severity": a.severity,
            "message": a.message,
            "acknowledged": a.acknowledged,
            "created_at": a.created_at.isoformat(),
        }
        for a in alerts
    ]


async def _notify_caregiver(user_id: str, event_type: str):
    """Background task: send WebSocket/push notification to caregiver."""
    # Real implementation: publish to Redis pub/sub, send SMS via Twilio, etc.
    pass
