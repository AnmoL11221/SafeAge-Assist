from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

from ..database import get_db
from ..models.emergency import EmergencyEvent, Alert
from ..models.user import User, CaregiverPatient
from ..dependencies import get_current_user, get_patient_ids_for_caregiver
from .websocket import publish_event

router = APIRouter(prefix="/emergency", tags=["emergency"])


class SOSRequest(BaseModel):
    location: str | None = None


class ResolveRequest(BaseModel):
    notes: str | None = None
    responded_by: str | None = None


@router.post("/sos", status_code=201)
async def trigger_sos(
    data: SOSRequest,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    event = EmergencyEvent(
        user_id=current_user.id,
        event_type="sos",
        location=data.location,
        caregiver_notified=True,
    )
    db.add(event)

    alert = Alert(
        user_id=current_user.id,
        alert_type="emergency",
        severity="critical",
        message=f"SOS triggered by {current_user.full_name}. Location: {data.location or 'Unknown'}",
        source_agent="emergency_response",
    )
    db.add(alert)
    await db.commit()

    # Publish to the patient themselves
    await publish_event(str(current_user.id), {
        "type": "sos_confirmed",
        "message": "Your emergency alert has been sent. Help is on the way.",
        "event_id": str(event.id),
        "timestamp": event.triggered_at.isoformat(),
    })

    # Publish to all assigned caregivers
    background_tasks.add_task(_notify_caregivers, str(current_user.id), current_user.full_name, data.location, str(event.id), db)

    return {
        "success": True,
        "event_id": str(event.id),
        "message": "Emergency alert sent to caregiver",
        "timestamp": event.triggered_at.isoformat(),
    }


@router.get("/events/my")
async def get_my_emergency_events(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(EmergencyEvent)
        .where(EmergencyEvent.user_id == current_user.id)
        .order_by(desc(EmergencyEvent.triggered_at))
        .limit(20)
    )
    return _serialize_events(result.scalars().all())


@router.get("/events/{user_id}")
async def get_emergency_events(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "caregiver":
        patient_ids = await get_patient_ids_for_caregiver(current_user, db)
        if user_id not in patient_ids:
            raise HTTPException(status_code=403, detail="Patient not in your care list")
    elif current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    result = await db.execute(
        select(EmergencyEvent)
        .where(EmergencyEvent.user_id == user_id)
        .order_by(desc(EmergencyEvent.triggered_at))
        .limit(20)
    )
    return _serialize_events(result.scalars().all())


@router.post("/resolve/{event_id}")
async def resolve_event(
    event_id: UUID,
    data: ResolveRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(EmergencyEvent).where(EmergencyEvent.id == event_id)
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    if current_user.role == "caregiver":
        patient_ids = await get_patient_ids_for_caregiver(current_user, db)
        if event.user_id not in patient_ids:
            raise HTTPException(status_code=403, detail="Not your patient")

    event.resolved_at = datetime.utcnow()
    event.notes = data.notes
    event.responded_by = data.responded_by or current_user.full_name
    await db.commit()

    # Notify patient that emergency was resolved
    await publish_event(str(event.user_id), {
        "type": "emergency_resolved",
        "event_id": str(event.id),
        "resolved_by": event.responded_by,
        "timestamp": event.resolved_at.isoformat(),
    })

    return {"success": True, "resolved_at": event.resolved_at.isoformat()}


@router.get("/alerts")
async def get_caregiver_alerts(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "caregiver":
        raise HTTPException(status_code=403, detail="Caregiver access required")

    patient_ids = await get_patient_ids_for_caregiver(current_user, db)
    if not patient_ids:
        return []

    result = await db.execute(
        select(Alert)
        .where(Alert.user_id.in_(patient_ids))
        .order_by(desc(Alert.created_at))
        .limit(50)
    )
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
        for a in result.scalars().all()
    ]


@router.post("/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(
    alert_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.acknowledged = True
    alert.acknowledged_at = datetime.utcnow()
    alert.acknowledged_by = current_user.full_name
    await db.commit()

    return {"success": True, "acknowledged_at": alert.acknowledged_at.isoformat()}


def _serialize_events(events):
    return [
        {
            "id": str(e.id),
            "type": e.event_type,
            "triggered_at": e.triggered_at.isoformat(),
            "location": e.location,
            "resolved": e.resolved_at is not None,
            "resolved_at": e.resolved_at.isoformat() if e.resolved_at else None,
            "notes": e.notes,
        }
        for e in events
    ]


async def _notify_caregivers(
    patient_id: str,
    patient_name: str,
    location: str | None,
    event_id: str,
    db: AsyncSession,
):
    result = await db.execute(
        select(CaregiverPatient.caregiver_id).where(
            CaregiverPatient.patient_id == UUID(patient_id)
        )
    )
    for cg_id in result.scalars().all():
        await publish_event(str(cg_id), {
            "type": "sos_alert",
            "patient_id": patient_id,
            "patient_name": patient_name,
            "location": location or "Unknown",
            "event_id": event_id,
            "severity": "critical",
            "message": f"SOS from {patient_name}. Location: {location or 'Unknown'}",
        })
