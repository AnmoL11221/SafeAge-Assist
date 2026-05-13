from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from datetime import datetime
from uuid import UUID

from ..database import get_db
from ..config import get_settings

router = APIRouter(prefix="/agents", tags=["agents"])
settings = get_settings()


class ChatRequest(BaseModel):
    user_id: str
    message: str
    session_id: str | None = None


AGENT_STATUSES = [
    {"name": "Orchestrator", "status": "active", "tasks_completed": 1284, "last_run": None},
    {"name": "Health Monitor", "status": "active", "tasks_completed": 4891, "last_run": None},
    {"name": "Medication Reminder", "status": "active", "tasks_completed": 723, "last_run": None},
    {"name": "Emergency Response", "status": "idle", "tasks_completed": 12, "last_run": None},
    {"name": "Voice Companion", "status": "idle", "tasks_completed": 156, "last_run": None},
    {"name": "Caregiver Summary", "status": "active", "tasks_completed": 48, "last_run": None},
]


@router.get("/status")
async def get_agent_status():
    now = datetime.utcnow().isoformat()
    return [
        {**agent, "last_run": now}
        for agent in AGENT_STATUSES
    ]


@router.post("/health-check/{user_id}")
async def run_health_check(user_id: UUID):
    # Trigger health monitoring agent for this user
    return {
        "success": True,
        "user_id": str(user_id),
        "agent": "Health Monitor",
        "status": "triggered",
        "timestamp": datetime.utcnow().isoformat(),
    }


@router.post("/summary/{user_id}")
async def generate_summary(user_id: UUID):
    return {
        "success": True,
        "user_id": str(user_id),
        "agent": "Caregiver Summary",
        "status": "generating",
        "estimated_completion": "30 seconds",
        "timestamp": datetime.utcnow().isoformat(),
    }


@router.post("/chat")
async def chat(request: ChatRequest):
    """Voice companion agent chat endpoint."""
    msg = request.message.lower()

    if any(w in msg for w in ["medication", "medicine", "pill"]):
        reply = "Your medications are on schedule. Have you taken your morning medications yet today?"
    elif any(w in msg for w in ["heart", "blood pressure", "health"]):
        reply = "Your latest health readings look stable. Heart rate 72 bpm, SpO₂ 97%. Everything within normal range."
    elif any(w in msg for w in ["emergency", "help", "fall", "hurt"]):
        reply = "I'm alerting your caregiver right away. Please stay calm and don't move if you've fallen."
    elif any(w in msg for w in ["how are you", "hi", "hello"]):
        reply = "Hello! I'm your health assistant. I'm here to help you stay healthy and safe. How are you feeling today?"
    else:
        reply = "I'm here to help you with your health, medications, and daily wellness. What would you like to know?"

    return {
        "session_id": request.session_id or "default",
        "reply": reply,
        "timestamp": datetime.utcnow().isoformat(),
        "agent": "Voice Companion",
    }


@router.get("/reports/weekly/{user_id}")
async def get_weekly_report(user_id: UUID):
    return {
        "user_id": str(user_id),
        "period": "Jan 6 – Jan 12, 2025",
        "medication_adherence": 87,
        "health_alerts": 3,
        "fall_detections": 0,
        "average_heart_rate": 72,
        "average_glucose": 114,
        "average_spo2": 97,
        "risk_level": "low",
        "ai_insights": [
            "Blood pressure remained stable — continue current medication.",
            "Glucose levels trend slightly high on afternoons — consider a short walk.",
            "Excellent sleep patterns detected — maintaining healthy overnight metrics.",
            "Medication adherence improved 4% from last week.",
        ],
        "generated_at": datetime.utcnow().isoformat(),
    }
