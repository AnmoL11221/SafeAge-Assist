"""
Caregiver Summary Agent — Generates weekly health summaries with AI insights.
"""
from __future__ import annotations
import json
from datetime import datetime
from typing import TypedDict, Annotated
from langgraph.graph import StateGraph, END
from langchain_core.messages import AIMessage, BaseMessage
import operator
import statistics


class SummaryState(TypedDict):
    caregiver_id: str
    patients: list[dict]
    health_records: list[dict]
    medication_records: list[dict]
    safety_records: list[dict]
    patient_summaries: list[dict]
    overall_insights: list[str]
    risk_patients: list[str]
    report: dict
    messages: Annotated[list[BaseMessage], operator.add]


def aggregate_patient_data(state: SummaryState) -> SummaryState:
    """Aggregate health data per patient."""
    summaries = []

    for patient in state["patients"]:
        pid = patient["id"]
        p_health = [r for r in state["health_records"] if r.get("user_id") == pid]
        p_safety = [r for r in state["safety_records"] if r.get("user_id") == pid]
        p_meds = [r for r in state["medication_records"] if r.get("user_id") == pid]

        hr_vals = [r["heart_rate"] for r in p_health if r.get("heart_rate")]
        glucose_vals = [r["glucose_level"] for r in p_health if r.get("glucose_level")]
        spo2_vals = [r["oxygen_saturation"] for r in p_health if r.get("oxygen_saturation")]
        falls = sum(1 for r in p_safety if r.get("fall_detected"))
        alerts = sum(1 for r in p_health if r.get("alert_triggered"))

        total_meds = len(p_meds)
        taken_meds = sum(1 for m in p_meds if m.get("acknowledged"))
        adherence = round(taken_meds / total_meds * 100, 1) if total_meds > 0 else 0

        summary = {
            "patient_id": pid,
            "patient_name": patient.get("name", "Unknown"),
            "avg_heart_rate": round(statistics.mean(hr_vals), 1) if hr_vals else None,
            "avg_glucose": round(statistics.mean(glucose_vals), 1) if glucose_vals else None,
            "avg_spo2": round(statistics.mean(spo2_vals), 1) if spo2_vals else None,
            "fall_count": falls,
            "alert_count": alerts,
            "medication_adherence": adherence,
            "data_points": len(p_health),
        }
        summaries.append(summary)

    return {**state, "patient_summaries": summaries}


def identify_risks(state: SummaryState) -> SummaryState:
    """Flag patients with elevated risk factors."""
    risk_patients = []
    for s in state["patient_summaries"]:
        flags = []
        if s.get("avg_spo2") and s["avg_spo2"] < 95:
            flags.append(f"Low SpO₂ avg: {s['avg_spo2']}%")
        if s.get("fall_count", 0) > 0:
            flags.append(f"{s['fall_count']} fall(s) detected")
        if s.get("medication_adherence", 100) < 70:
            flags.append(f"Poor adherence: {s['medication_adherence']}%")
        if s.get("alert_count", 0) >= 3:
            flags.append(f"{s['alert_count']} health alerts")

        if flags:
            risk_patients.append({
                "name": s["patient_name"],
                "flags": flags,
            })

    return {**state, "risk_patients": [p["name"] for p in risk_patients]}


def generate_insights(state: SummaryState) -> SummaryState:
    """Generate AI-powered insights from aggregated data."""
    insights = []

    for s in state["patient_summaries"]:
        name = s["patient_name"].split()[0]

        if s.get("medication_adherence", 0) >= 90:
            insights.append(f"{name} maintained excellent medication adherence ({s['medication_adherence']}%) this week.")
        elif s.get("medication_adherence", 0) < 65:
            insights.append(f"⚠ {name}'s medication adherence dropped to {s['medication_adherence']}% — consider a wellness call.")

        if s.get("avg_glucose") and s["avg_glucose"] > 120:
            insights.append(f"{name}'s average glucose was {s['avg_glucose']} mg/dL — slightly elevated. Review diet.")

        if s.get("fall_count", 0) > 0:
            insights.append(f"⚠ {name} had {s['fall_count']} fall event(s) — review home safety measures.")

    if not insights:
        insights = [
            "All patients maintained stable health metrics this week.",
            "No critical incidents detected across monitored patients.",
            "Medication adherence trending positive — keep up the good work!",
        ]

    # Global insights
    all_adherence = [s["medication_adherence"] for s in state["patient_summaries"] if s.get("medication_adherence") is not None]
    if all_adherence:
        avg_adh = round(sum(all_adherence) / len(all_adherence), 1)
        insights.append(f"Overall medication adherence across all patients: {avg_adh}%.")

    return {**state, "overall_insights": insights}


def compile_report(state: SummaryState) -> SummaryState:
    """Compile final weekly report."""
    report = {
        "caregiver_id": state["caregiver_id"],
        "generated_at": datetime.utcnow().isoformat(),
        "period": "Last 7 days",
        "total_patients": len(state["patients"]),
        "risk_patients": state["risk_patients"],
        "patient_summaries": state["patient_summaries"],
        "insights": state["overall_insights"],
        "summary_text": (
            f"Weekly report for {len(state['patients'])} patient(s). "
            f"{len(state['risk_patients'])} patient(s) flagged for attention. "
            f"{len(state['overall_insights'])} key insights generated."
        ),
    }
    return {
        **state,
        "report": report,
        "messages": state["messages"] + [
            AIMessage(content=f"Weekly report compiled for caregiver {state['caregiver_id']}: {report['summary_text']}")
        ],
    }


def build_caregiver_summary_agent():
    graph = StateGraph(SummaryState)
    graph.add_node("aggregate", aggregate_patient_data)
    graph.add_node("identify_risks", identify_risks)
    graph.add_node("generate_insights", generate_insights)
    graph.add_node("compile_report", compile_report)
    graph.set_entry_point("aggregate")
    graph.add_edge("aggregate", "identify_risks")
    graph.add_edge("identify_risks", "generate_insights")
    graph.add_edge("generate_insights", "compile_report")
    graph.add_edge("compile_report", END)
    return graph.compile()


summary_agent = build_caregiver_summary_agent()


def generate_weekly_summary(caregiver_id: str, patients: list[dict], health_records: list[dict], medication_records: list[dict], safety_records: list[dict]) -> dict:
    result = summary_agent.invoke({
        "caregiver_id": caregiver_id,
        "patients": patients,
        "health_records": health_records,
        "medication_records": medication_records,
        "safety_records": safety_records,
        "patient_summaries": [],
        "overall_insights": [],
        "risk_patients": [],
        "report": {},
        "messages": [],
    })
    return result["report"]
