from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from prometheus_client import (
    Counter, Histogram, Gauge,
    generate_latest, CONTENT_TYPE_LATEST, CollectorRegistry, REGISTRY,
)
import time

from app.config import get_settings
from app.database import init_db
from app.routers import auth, health, medications, emergency, agents, websocket

settings = get_settings()

# ── Prometheus metrics ────────────────────────────────────────────
http_requests_total = Counter(
    "safeage_http_requests_total",
    "Total HTTP requests",
    ["method", "path", "status_code"],
)
http_request_duration_seconds = Histogram(
    "safeage_http_request_duration_seconds",
    "HTTP request duration in seconds",
    ["method", "path"],
)
active_connections = Gauge(
    "safeage_active_connections",
    "Number of active WebSocket connections",
)
health_alerts_total = Counter(
    "safeage_health_alerts_total",
    "Total health alerts triggered",
    ["severity"],
)
medication_reminders_sent = Counter(
    "safeage_medication_reminders_sent_total",
    "Total medication reminders dispatched",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description="Autonomous AI-powered elderly care platform API",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def prometheus_middleware(request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    duration = time.perf_counter() - start
    path = request.url.path
    http_requests_total.labels(request.method, path, response.status_code).inc()
    http_request_duration_seconds.labels(request.method, path).observe(duration)
    return response


app.include_router(auth.router)
app.include_router(health.router)
app.include_router(medications.router)
app.include_router(emergency.router)
app.include_router(agents.router)
app.include_router(websocket.router)


@app.get("/metrics", include_in_schema=False)
async def metrics():
    return Response(generate_latest(REGISTRY), media_type=CONTENT_TYPE_LATEST)


@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": settings.version, "service": "SafeAge Assist API"}


@app.get("/")
async def root():
    return {
        "service": "SafeAge Assist API",
        "version": settings.version,
        "docs": "/docs",
        "status": "running",
    }
