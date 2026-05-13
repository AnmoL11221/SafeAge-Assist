"""
Medication Reminder Agent — Tracks schedules, detects missed doses, sends alerts.
Integrates with the daily_reminder.csv dataset schema.
"""
from __future__ import annotations
import json
from datetime import datetime, time
from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, END
from langchain_core.messages import AIMessage, BaseMessage
import operator


class MedicationState(TypedDict):
    user_id: str
    current_time: str
    schedule: list[dict]
    missed: list[dict]
    pending: list[dict]
    reminders_to_send: list[dict]
    adherence_today: float
    messages: Annotated[list[BaseMessage], operator.add]


def load_schedule(state: MedicationState) -> MedicationState:
    """Parse and categorize the medication schedule."""
    now = datetime.now()
    current_hour = now.hour
    schedule = state["schedule"]

    missed = []
    pending = []

    for entry in schedule:
        scheduled_str = entry.get("scheduled_time", "")
        try:
            parts = scheduled_str.split(":")
            sched_hour = int(parts[0])
            sched_min = int(parts[1]) if len(parts) > 1 else 0
        except (ValueError, IndexError):
            continue

        acknowledged = entry.get("acknowledged", False)
        sent = entry.get("reminder_sent", False)

        if sched_hour < current_hour and not acknowledged:
            missed.append({**entry, "hours_overdue": current_hour - sched_hour})
        elif sched_hour >= current_hour and not acknowledged:
            pending.append({**entry, "minutes_until": (sched_hour - current_hour) * 60})

    total = len(schedule)
    taken = sum(1 for e in schedule if e.get("acknowledged", False))
    adherence = (taken / total * 100) if total > 0 else 0

    return {
        **state,
        "missed": missed,
        "pending": pending,
        "adherence_today": round(adherence, 1),
    }


def evaluate_missed_doses(state: MedicationState) -> MedicationState:
    """Determine which missed doses need immediate alerts."""
    to_send = []

    for entry in state["missed"]:
        overdue_hours = entry.get("hours_overdue", 0)
        severity = "critical" if overdue_hours >= 3 else "high" if overdue_hours >= 1 else "medium"
        to_send.append({
            "type": "missed_dose",
            "user_id": state["user_id"],
            "medication": entry.get("medication_name", entry.get("reminder_type", "Unknown")),
            "scheduled_time": entry.get("scheduled_time"),
            "overdue_hours": overdue_hours,
            "severity": severity,
            "message": f"Missed dose: {entry.get('medication_name', 'medication')} was due at {entry.get('scheduled_time')} ({overdue_hours}h ago)",
        })

    # Add upcoming reminders (within next 30 min)
    for entry in state["pending"]:
        if entry.get("minutes_until", 999) <= 30:
            to_send.append({
                "type": "upcoming_reminder",
                "user_id": state["user_id"],
                "medication": entry.get("medication_name", entry.get("reminder_type", "Medication")),
                "scheduled_time": entry.get("scheduled_time"),
                "minutes_until": entry.get("minutes_until"),
                "severity": "low",
                "message": f"Reminder: {entry.get('medication_name', 'medication')} due at {entry.get('scheduled_time')}",
            })

    return {**state, "reminders_to_send": to_send}


def dispatch_reminders(state: MedicationState) -> MedicationState:
    """Dispatch reminders to the voice assistant and caregiver (stub)."""
    dispatched = []
    for reminder in state["reminders_to_send"]:
        print(f"[MedicationAgent] Dispatching: {reminder['message']} (severity: {reminder['severity']})")
        dispatched.append(reminder)

    return {
        **state,
        "messages": state["messages"] + [
            AIMessage(content=f"Dispatched {len(dispatched)} medication reminder(s) for user {state['user_id']}")
        ],
    }


def should_dispatch(state: MedicationState) -> str:
    return "dispatch" if state["reminders_to_send"] else "done"


def build_medication_agent():
    graph = StateGraph(MedicationState)
    graph.add_node("load_schedule", load_schedule)
    graph.add_node("evaluate_missed", evaluate_missed_doses)
    graph.add_node("dispatch_reminders", dispatch_reminders)
    graph.set_entry_point("load_schedule")
    graph.add_edge("load_schedule", "evaluate_missed")
    graph.add_conditional_edges(
        "evaluate_missed",
        should_dispatch,
        {"dispatch": "dispatch_reminders", "done": END},
    )
    graph.add_edge("dispatch_reminders", END)
    return graph.compile()


medication_agent = build_medication_agent()


def run_medication_check(user_id: str, schedule: list[dict]) -> dict:
    result = medication_agent.invoke({
        "user_id": user_id,
        "current_time": datetime.now().strftime("%H:%M"),
        "schedule": schedule,
        "missed": [],
        "pending": [],
        "reminders_to_send": [],
        "adherence_today": 0,
        "messages": [],
    })
    return {
        "user_id": user_id,
        "adherence_today": result["adherence_today"],
        "missed_count": len(result["missed"]),
        "pending_count": len(result["pending"]),
        "reminders_dispatched": len(result["reminders_to_send"]),
        "timestamp": datetime.utcnow().isoformat(),
    }


if __name__ == "__main__":
    schedule = [
        {"medication_name": "Metformin", "scheduled_time": "08:00", "reminder_sent": True, "acknowledged": True},
        {"medication_name": "Lisinopril", "scheduled_time": "08:00", "reminder_sent": True, "acknowledged": False},
        {"medication_name": "Warfarin", "scheduled_time": "20:00", "reminder_sent": False, "acknowledged": False},
    ]
    result = run_medication_check("user-test-001", schedule)
    print(json.dumps(result, indent=2))
