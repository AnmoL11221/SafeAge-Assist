"""
Orchestrator Agent — Coordinates all specialized agents, manages workflows,
routes tasks, and maintains system state across the SafeAge Assist platform.
"""
from __future__ import annotations
import asyncio
import json
import logging
from datetime import datetime
from typing import TypedDict, Annotated, Literal, Optional
from langgraph.graph import StateGraph, END
from langchain_core.messages import AIMessage, HumanMessage, BaseMessage
import operator

from health_agent import run_health_check
from medication_agent import run_medication_check
from emergency_agent import handle_emergency
from caregiver_summary_agent import generate_weekly_summary

logger = logging.getLogger(__name__)


class OrchestratorState(TypedDict):
    task: str
    user_id: str
    data: dict
    results: list[dict]
    next_agent: Optional[str]
    completed: list[str]
    errors: list[str]
    messages: Annotated[list[BaseMessage], operator.add]


def route_task(state: OrchestratorState) -> str:
    """Route the incoming task to the appropriate agent."""
    task = state["task"]
    routing_map = {
        "health_check": "health_agent",
        "medication_check": "medication_agent",
        "emergency": "emergency_agent",
        "weekly_summary": "summary_agent",
        "wellness_check": "health_agent",
    }
    return routing_map.get(task, "health_agent")


def run_health_agent_node(state: OrchestratorState) -> OrchestratorState:
    """Delegate to Health Monitoring Agent."""
    try:
        result = run_health_check(state["user_id"], state["data"].get("vitals", {}))
        return {
            **state,
            "results": state["results"] + [{"agent": "health", "result": result}],
            "completed": state["completed"] + ["health_agent"],
            "messages": state["messages"] + [
                AIMessage(content=f"Health check completed. Risk: {result['risk_level']}, Score: {result['health_score']}")
            ],
        }
    except Exception as e:
        return {**state, "errors": state["errors"] + [f"health_agent: {str(e)}"]}


def run_medication_agent_node(state: OrchestratorState) -> OrchestratorState:
    """Delegate to Medication Reminder Agent."""
    try:
        result = run_medication_check(state["user_id"], state["data"].get("schedule", []))
        return {
            **state,
            "results": state["results"] + [{"agent": "medication", "result": result}],
            "completed": state["completed"] + ["medication_agent"],
            "messages": state["messages"] + [
                AIMessage(content=f"Medication check done. Adherence: {result['adherence_today']}%, Missed: {result['missed_count']}")
            ],
        }
    except Exception as e:
        return {**state, "errors": state["errors"] + [f"medication_agent: {str(e)}"]}


def run_emergency_agent_node(state: OrchestratorState) -> OrchestratorState:
    """Delegate to Emergency Response Agent."""
    try:
        event_type = state["data"].get("event_type", "sos")
        result = handle_emergency(state["user_id"], event_type, state["data"])
        return {
            **state,
            "results": state["results"] + [{"agent": "emergency", "result": result}],
            "completed": state["completed"] + ["emergency_agent"],
            "messages": state["messages"] + [
                AIMessage(content=f"Emergency handled. Severity: {result['severity']}, Steps: {result['steps_executed']}")
            ],
        }
    except Exception as e:
        return {**state, "errors": state["errors"] + [f"emergency_agent: {str(e)}"]}


def run_summary_agent_node(state: OrchestratorState) -> OrchestratorState:
    """Delegate to Caregiver Summary Agent."""
    try:
        report = generate_weekly_summary(
            caregiver_id=state["user_id"],
            patients=state["data"].get("patients", []),
            health_records=state["data"].get("health_records", []),
            medication_records=state["data"].get("medication_records", []),
            safety_records=state["data"].get("safety_records", []),
        )
        return {
            **state,
            "results": state["results"] + [{"agent": "summary", "result": report}],
            "completed": state["completed"] + ["summary_agent"],
            "messages": state["messages"] + [
                AIMessage(content=f"Weekly summary generated: {report.get('summary_text', '')}")
            ],
        }
    except Exception as e:
        return {**state, "errors": state["errors"] + [f"summary_agent: {str(e)}"]}


def build_orchestrator():
    graph = StateGraph(OrchestratorState)

    graph.add_node("health_agent", run_health_agent_node)
    graph.add_node("medication_agent", run_medication_agent_node)
    graph.add_node("emergency_agent", run_emergency_agent_node)
    graph.add_node("summary_agent", run_summary_agent_node)

    graph.set_conditional_entry_point(
        route_task,
        {
            "health_agent": "health_agent",
            "medication_agent": "medication_agent",
            "emergency_agent": "emergency_agent",
            "summary_agent": "summary_agent",
        },
    )

    for node in ["health_agent", "medication_agent", "emergency_agent", "summary_agent"]:
        graph.add_edge(node, END)

    return graph.compile()


orchestrator = build_orchestrator()


def dispatch(task: str, user_id: str, data: dict) -> dict:
    """Main dispatch function. Route a task to the correct agent."""
    result = orchestrator.invoke({
        "task": task,
        "user_id": user_id,
        "data": data,
        "results": [],
        "next_agent": None,
        "completed": [],
        "errors": [],
        "messages": [],
    })
    return {
        "task": task,
        "user_id": user_id,
        "completed_agents": result["completed"],
        "errors": result["errors"],
        "results": result["results"],
        "timestamp": datetime.utcnow().isoformat(),
    }


if __name__ == "__main__":
    # Test health check dispatch
    r = dispatch("health_check", "user-d1000", {
        "vitals": {"heart_rate": 116, "oxygen_saturation": 91, "glucose_level": 88}
    })
    print(json.dumps(r, indent=2, default=str))
