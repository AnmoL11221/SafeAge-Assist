"""
Health Monitoring Agent — Analyzes vitals, detects anomalies, scores risk.
Integrates with the health_monitoring.csv dataset schema.
"""
from __future__ import annotations
import json
from datetime import datetime
from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage, BaseMessage
import operator

try:
    from langchain_ollama import ChatOllama
except ImportError:
    ChatOllama = None  # type: ignore — optional at test time


class HealthState(TypedDict):
    user_id: str
    vitals: dict
    anomalies: list[str]
    risk_level: str
    health_score: float
    recommendations: list[str]
    alert_required: bool
    messages: Annotated[list[BaseMessage], operator.add]


def analyze_vitals(state: HealthState) -> HealthState:
    """Detect anomalies from current vitals reading."""
    vitals = state["vitals"]
    anomalies = []

    hr = vitals.get("heart_rate")
    if hr is not None:
        if hr < 45 or hr > 120:
            anomalies.append(f"CRITICAL: Heart rate {hr} bpm (danger zone: <45 or >120)")
        elif hr < 55 or hr > 100:
            anomalies.append(f"WARNING: Heart rate {hr} bpm (outside normal 55-100)")

    spo2 = vitals.get("oxygen_saturation")
    if spo2 is not None:
        if spo2 < 90:
            anomalies.append(f"CRITICAL: SpO₂ {spo2}% (danger zone: <90%)")
        elif spo2 < 95:
            anomalies.append(f"HIGH: SpO₂ {spo2}% (below safe threshold 95%)")

    glucose = vitals.get("glucose_level")
    if glucose is not None:
        if glucose < 55 or glucose > 250:
            anomalies.append(f"CRITICAL: Glucose {glucose} mg/dL (danger zone)")
        elif glucose < 70 or glucose > 130:
            anomalies.append(f"WARNING: Glucose {glucose} mg/dL (outside 70-130)")

    bp = vitals.get("blood_pressure", "")
    if "/" in str(bp):
        try:
            systolic = int(str(bp).split("/")[0].strip())
            if systolic > 160:
                anomalies.append(f"CRITICAL: Systolic BP {systolic} mmHg")
            elif systolic > 140:
                anomalies.append(f"WARNING: Systolic BP {systolic} mmHg (elevated)")
        except (ValueError, AttributeError):
            pass

    score = 100.0
    for a in anomalies:
        if "CRITICAL" in a:
            score -= 40
        elif "HIGH" in a:
            score -= 20
        elif "WARNING" in a:
            score -= 10
    score = max(0, min(100, score))

    risk = "low"
    if score < 50:
        risk = "critical"
    elif score < 65:
        risk = "high"
    elif score < 85:
        risk = "medium"

    return {
        **state,
        "anomalies": anomalies,
        "health_score": score,
        "risk_level": risk,
        "alert_required": len(anomalies) > 0,
    }


def generate_recommendations(state: HealthState) -> HealthState:
    """Generate health recommendations based on analysis."""
    risk = state["risk_level"]
    anomalies = state["anomalies"]

    recs = []
    if any("heart rate" in a.lower() for a in anomalies):
        recs.append("Rest immediately and avoid physical exertion.")
        recs.append("Sit or lie down and breathe slowly.")
    if any("spo" in a.lower() or "oxygen" in a.lower() for a in anomalies):
        recs.append("Ensure good ventilation — open a window if possible.")
        recs.append("Use prescribed oxygen therapy if available.")
    if any("glucose" in a.lower() for a in anomalies):
        recs.append("Check blood sugar with a glucometer for confirmation.")
        recs.append("If glucose is low: consume fast-acting carbohydrates.")
    if any("blood pressure" in a.lower() or "systolic" in a.lower() for a in anomalies):
        recs.append("Sit quietly for 5 minutes before retaking reading.")
        recs.append("Avoid caffeine and stress for the next hour.")

    if not recs:
        recs = [
            "Continue current medication schedule.",
            "Stay hydrated — aim for 8 glasses of water today.",
            "Light 10-minute walk recommended if feeling well.",
        ]

    if risk in ("high", "critical"):
        recs.insert(0, "⚠ Contact caregiver or doctor immediately.")

    return {**state, "recommendations": recs}


def check_alert_threshold(state: HealthState) -> str:
    """Route to alert or done based on risk level."""
    if state["risk_level"] in ("critical", "high"):
        return "send_alert"
    return "done"


def send_alert(state: HealthState) -> HealthState:
    """Log and dispatch alert (stub — real impl publishes to Redis)."""
    alert_data = {
        "user_id": state["user_id"],
        "type": "health_alert",
        "severity": state["risk_level"],
        "anomalies": state["anomalies"],
        "health_score": state["health_score"],
        "timestamp": datetime.utcnow().isoformat(),
    }
    print(f"[HealthAgent] ALERT: {json.dumps(alert_data, indent=2)}")
    return {
        **state,
        "messages": state["messages"] + [
            AIMessage(content=f"Alert dispatched for user {state['user_id']}: {', '.join(state['anomalies'])}")
        ],
    }


def build_health_agent():
    graph = StateGraph(HealthState)

    graph.add_node("analyze_vitals", analyze_vitals)
    graph.add_node("generate_recommendations", generate_recommendations)
    graph.add_node("send_alert", send_alert)

    graph.set_entry_point("analyze_vitals")
    graph.add_edge("analyze_vitals", "generate_recommendations")
    graph.add_conditional_edges(
        "generate_recommendations",
        check_alert_threshold,
        {"send_alert": "send_alert", "done": END},
    )
    graph.add_edge("send_alert", END)

    return graph.compile()


health_agent = build_health_agent()


def run_health_check(user_id: str, vitals: dict) -> dict:
    """Entry point: run health check for a user."""
    result = health_agent.invoke({
        "user_id": user_id,
        "vitals": vitals,
        "anomalies": [],
        "risk_level": "low",
        "health_score": 100.0,
        "recommendations": [],
        "alert_required": False,
        "messages": [],
    })
    return {
        "user_id": result["user_id"],
        "health_score": result["health_score"],
        "risk_level": result["risk_level"],
        "anomalies": result["anomalies"],
        "recommendations": result["recommendations"],
        "alert_required": result["alert_required"],
        "timestamp": datetime.utcnow().isoformat(),
    }


if __name__ == "__main__":
    sample_vitals = {
        "heart_rate": 116,
        "blood_pressure": "152/96 mmHg",
        "glucose_level": 88,
        "oxygen_saturation": 91,
    }
    result = run_health_check("user-test-001", sample_vitals)
    print(json.dumps(result, indent=2))
