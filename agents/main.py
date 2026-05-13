"""
SafeAge Assist — Agent Service
Exposes the multi-agent orchestration via FastAPI + runs scheduled workflows.
"""
import asyncio
import logging
from fastapi import FastAPI, BackgroundTasks, Response
from pydantic import BaseModel
from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from prometheus_client import (
    Counter, Histogram, Gauge,
    generate_latest, CONTENT_TYPE_LATEST, REGISTRY,
)

from orchestrator import dispatch

# ── Prometheus metrics ────────────────────────────────────────────
agent_tasks_total = Counter(
    "safeage_agent_tasks_total",
    "Total agent tasks dispatched",
    ["task_type", "status"],
)
agent_task_duration = Histogram(
    "safeage_agent_task_duration_seconds",
    "Agent task execution duration",
    ["task_type"],
)
active_scheduler_jobs = Gauge(
    "safeage_scheduler_jobs_active",
    "Number of active APScheduler jobs",
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(title="SafeAge Assist — Agent Service", version="1.0.0")
scheduler = AsyncIOScheduler()


class DispatchRequest(BaseModel):
    task: str
    user_id: str
    data: dict = {}


@app.on_event("startup")
async def startup():
    # Scheduled tasks
    scheduler.add_job(run_periodic_health_checks, IntervalTrigger(minutes=5), id="health_checks")
    scheduler.add_job(run_medication_reminders, IntervalTrigger(minutes=15), id="medication_reminders")
    scheduler.add_job(run_weekly_summaries, IntervalTrigger(hours=168), id="weekly_summaries")  # weekly
    scheduler.start()
    logger.info("Agent scheduler started with %d jobs", len(scheduler.get_jobs()))


@app.on_event("shutdown")
async def shutdown():
    scheduler.shutdown()


@app.post("/dispatch")
async def dispatch_task(request: DispatchRequest, background_tasks: BackgroundTasks):
    """Dispatch a task to the orchestrator (async)."""
    background_tasks.add_task(_run_dispatch, request.task, request.user_id, request.data)
    return {
        "status": "queued",
        "task": request.task,
        "user_id": request.user_id,
        "timestamp": datetime.utcnow().isoformat(),
    }


@app.post("/dispatch/sync")
async def dispatch_task_sync(request: DispatchRequest):
    """Synchronous dispatch — waits for result."""
    result = dispatch(request.task, request.user_id, request.data)
    return result


@app.get("/metrics", include_in_schema=False)
async def metrics():
    active_scheduler_jobs.set(len(scheduler.get_jobs()))
    return Response(generate_latest(REGISTRY), media_type=CONTENT_TYPE_LATEST)


@app.get("/health")
async def health():
    jobs = [{"id": j.id, "next_run": str(j.next_run_time)} for j in scheduler.get_jobs()]
    return {"status": "healthy", "scheduled_jobs": jobs, "timestamp": datetime.utcnow().isoformat()}


@app.get("/agents")
async def list_agents():
    return {
        "agents": [
            {"name": "Orchestrator", "description": "Coordinates all agents", "status": "active"},
            {"name": "Health Monitor", "description": "Analyzes vitals, detects anomalies", "status": "active"},
            {"name": "Medication Reminder", "description": "Tracks schedules, sends reminders", "status": "active"},
            {"name": "Emergency Response", "description": "Handles SOS, falls, escalations", "status": "active"},
            {"name": "Voice Companion", "description": "Natural language wellness conversations", "status": "active"},
            {"name": "Caregiver Summary", "description": "Weekly AI reports for caregivers", "status": "active"},
        ]
    }


async def _run_dispatch(task: str, user_id: str, data: dict):
    import time
    start = time.perf_counter()
    try:
        result = dispatch(task, user_id, data)
        duration = time.perf_counter() - start
        agent_tasks_total.labels(task, "success").inc()
        agent_task_duration.labels(task).observe(duration)
        logger.info("Task completed: %s for user %s — agents: %s", task, user_id, result["completed_agents"])
    except Exception as e:
        agent_tasks_total.labels(task, "error").inc()
        logger.error("Task failed: %s — %s", task, str(e))


async def run_periodic_health_checks():
    """Run health checks for all active patients."""
    logger.info("[Scheduler] Running periodic health checks...")
    # In production: fetch active patients from DB, dispatch health checks
    active_patients = ["user-d1000", "user-d1001", "user-d1002", "user-d1003"]
    for uid in active_patients:
        try:
            dispatch("health_check", uid, {"vitals": {}})
        except Exception as e:
            logger.error("Health check failed for %s: %s", uid, str(e))


async def run_medication_reminders():
    """Check for pending/missed medication reminders."""
    logger.info("[Scheduler] Running medication reminder checks...")
    # In production: fetch from DB per user
    pass


async def run_weekly_summaries():
    """Generate weekly summaries for all caregivers."""
    logger.info("[Scheduler] Generating weekly caregiver summaries...")
    pass


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001, reload=False)
