"""
Emergency Response Agent — Detects emergencies, triggers escalation workflows.
Integrates with safety_monitoring.csv dataset schema.
"""
from __future__ import annotations
import json
from datetime import datetime
from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, END
from langchain_core.messages import AIMessage, BaseMessage
import operator


class EmergencyState(TypedDict):
    user_id: str
    event_type: str
    event_data: dict
    severity: str
    escalation_steps: list[str]
    notifications_sent: list[str]
    incident_logged: bool
    messages: Annotated[list[BaseMessage], operator.add]


def classify_emergency(state: EmergencyState) -> EmergencyState:
    """Classify emergency severity and type."""
    data = state["event_data"]
    event_type = state["event_type"]

    severity = "medium"
    escalation = []

    if event_type == "sos":
        severity = "critical"
        escalation = [
            "Immediately notify caregiver via push notification",
            "Send SMS to registered emergency contact",
            "Voice assistant asks user about situation",
            "Log incident in system",
            "If no response in 2 min: recommend calling 911",
        ]
    elif event_type == "fall":
        fall_detected = data.get("fall_detected", False)
        inactivity = data.get("post_fall_inactivity_seconds", 0)
        if fall_detected:
            severity = "critical" if inactivity > 300 else "high"
            escalation = [
                "Alert caregiver immediately",
                "Voice assistant: 'Are you okay? Help is on the way.'",
                f"Inactivity duration: {inactivity}s — monitor for response",
            ]
            if inactivity > 300:
                escalation.append("Recommend calling emergency services")
    elif event_type == "health_critical":
        spo2 = data.get("oxygen_saturation", 100)
        hr = data.get("heart_rate", 70)
        if spo2 < 90 or hr > 130 or hr < 40:
            severity = "critical"
        elif spo2 < 95 or hr > 110:
            severity = "high"
        escalation = [
            "Alert caregiver of critical health reading",
            "Voice assistant delivers health status update",
            "Schedule follow-up check in 15 minutes",
        ]
    elif event_type == "inactivity":
        duration_hours = data.get("inactivity_hours", 0)
        if duration_hours >= 6:
            severity = "critical"
            escalation = ["Call patient via voice assistant", "Alert caregiver", "Recommend welfare check"]
        elif duration_hours >= 2:
            severity = "high"
            escalation = ["Gentle voice check-in", "Notify caregiver if no response"]

    return {**state, "severity": severity, "escalation_steps": escalation}


def execute_escalation(state: EmergencyState) -> EmergencyState:
    """Execute escalation workflow steps."""
    notifications = []
    print(f"[EmergencyAgent] Executing escalation for {state['event_type']} (severity: {state['severity']})")

    for step in state["escalation_steps"]:
        print(f"  → {step}")
        notifications.append(step)

    return {
        **state,
        "notifications_sent": notifications,
        "incident_logged": True,
        "messages": state["messages"] + [
            AIMessage(content=f"Emergency response executed for user {state['user_id']}: {state['event_type']} ({state['severity']})")
        ],
    }


def log_incident(state: EmergencyState) -> EmergencyState:
    """Log the emergency incident to the database (stub)."""
    incident = {
        "user_id": state["user_id"],
        "event_type": state["event_type"],
        "severity": state["severity"],
        "escalation_steps": state["escalation_steps"],
        "timestamp": datetime.utcnow().isoformat(),
    }
    print(f"[EmergencyAgent] INCIDENT LOGGED: {json.dumps(incident, indent=2)}")
    return {**state, "incident_logged": True}


def is_emergency(state: EmergencyState) -> str:
    return "escalate" if state["severity"] in ("high", "critical", "medium") else "log"


def build_emergency_agent():
    graph = StateGraph(EmergencyState)
    graph.add_node("classify", classify_emergency)
    graph.add_node("escalate", execute_escalation)
    graph.add_node("log", log_incident)
    graph.set_entry_point("classify")
    graph.add_conditional_edges(
        "classify",
        is_emergency,
        {"escalate": "escalate", "log": "log"},
    )
    graph.add_edge("escalate", "log")
    graph.add_edge("log", END)
    return graph.compile()


emergency_agent = build_emergency_agent()


def handle_emergency(user_id: str, event_type: str, event_data: dict) -> dict:
    result = emergency_agent.invoke({
        "user_id": user_id,
        "event_type": event_type,
        "event_data": event_data,
        "severity": "low",
        "escalation_steps": [],
        "notifications_sent": [],
        "incident_logged": False,
        "messages": [],
    })
    return {
        "user_id": user_id,
        "event_type": event_type,
        "severity": result["severity"],
        "steps_executed": len(result["escalation_steps"]),
        "notifications_sent": len(result["notifications_sent"]),
        "incident_logged": result["incident_logged"],
        "timestamp": datetime.utcnow().isoformat(),
    }


if __name__ == "__main__":
    result = handle_emergency(
        "user-test-001",
        "fall",
        {"fall_detected": True, "post_fall_inactivity_seconds": 450, "location": "Bathroom"},
    )
    print(json.dumps(result, indent=2))
