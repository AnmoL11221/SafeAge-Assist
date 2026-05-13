# SafeAge Assist

**Autonomous Multi-Agent AI Operating System for Elderly Care**

A production-grade platform that monitors elderly health, manages medications, detects emergencies, and coordinates caregiver support — powered by six specialized LangGraph AI agents working in concert.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js 14)                    │
│  Elderly Dashboard │ Caregiver Dashboard │ Voice Assistant      │
└──────────────────────────────┬──────────────────────────────────┘
                               │ HTTP / WebSocket
┌──────────────────────────────▼──────────────────────────────────┐
│                    Backend API (FastAPI)                         │
│  Auth │ Health │ Medications │ Emergency │ Reports │ WebSocket   │
└────────┬──────────────┬────────────────────────────────────────┘
         │              │
┌────────▼────┐  ┌──────▼───────────────────────────────────────┐
│  PostgreSQL │  │              Agent Service                    │
│  Redis      │  │  Orchestrator → Health Monitor               │
│  Qdrant     │  │             → Medication Reminder            │
└─────────────┘  │             → Emergency Response             │
                 │             → Voice Companion                │
                 │             → Caregiver Summary              │
                 └──────────────────────────────────────────────┘
                                       │
                              ┌────────▼────────┐
                              │  Ollama (Local) │
                              │  Llama 3.2 3B   │
                              └─────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, TailwindCSS, shadcn/ui, Framer Motion |
| Backend | FastAPI, Python 3.12, asyncpg, SQLAlchemy 2.0 |
| Agents | LangGraph, LangChain, Ollama (Llama 3.2) |
| Database | PostgreSQL 16, Redis 7, Qdrant |
| Voice AI | Whisper (STT), Piper TTS |
| Observability | Prometheus, Grafana, Langfuse |
| Deployment | Docker Compose, Kubernetes-ready |

## Quick Start

### Prerequisites
- Docker & Docker Compose
- 8GB RAM minimum (16GB recommended for Ollama)
- GPU optional but recommended for local AI

### 1. Clone and configure

```bash
git clone <repo>
cd SafeAgeAssist
cp .env.example .env
# Edit .env with your values
```

### 2. Start all services

```bash
docker compose up -d
```

### 3. Pull an Ollama model

```bash
docker exec -it safeage-ollama ollama pull llama3.2:3b
```

### 4. Ingest the dataset

```bash
docker exec -it safeage-backend python scripts/ingest_dataset.py
```

### 5. Access the platform

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| API Docs | http://localhost:8000/docs |
| Agent Service | http://localhost:8001 |
| Grafana | http://localhost:3030 (admin / safeage_grafana) |
| Prometheus | http://localhost:9090 |
| Qdrant UI | http://localhost:6333/dashboard |
| MinIO Console | http://localhost:9001 |

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Caregiver | sarah@safeage.care | demo1234 |
| Elderly User | margaret@safeage.care | demo1234 |

## Project Structure

```
SafeAgeAssist/
├── frontend/                 # Next.js 14 web application
│   └── src/app/
│       ├── page.tsx          # Landing page
│       ├── (auth)/           # Login & registration
│       ├── elderly/          # Elderly dashboard & features
│       └── caregiver/        # Caregiver dashboard & tools
├── backend/                  # FastAPI REST API
│   └── app/
│       ├── models/           # SQLAlchemy models
│       ├── routers/          # API endpoints
│       ├── services/         # Business logic
│       └── schemas/          # Pydantic schemas
├── agents/                   # LangGraph multi-agent system
│   ├── orchestrator.py       # Master coordinator
│   ├── health_agent.py       # Vitals analysis
│   ├── medication_agent.py   # Schedule management
│   ├── emergency_agent.py    # Crisis response
│   └── caregiver_summary_agent.py
├── dataset/                  # 30,000 sample records
│   ├── health_monitoring.csv
│   ├── daily_reminder.csv
│   └── safety_monitoring.csv
├── infra/                    # Prometheus config
└── docker-compose.yml
```

## AI Agents

### Orchestrator Agent
Routes tasks to specialized agents, manages workflow state, handles inter-agent coordination.

### Health Monitoring Agent
- Analyzes heart rate, blood pressure, glucose, SpO₂
- Computes health risk scores (0–100)
- Detects anomalies using configurable thresholds
- Triggers escalation for critical readings

### Medication Reminder Agent
- Tracks medication schedules from the dataset
- Detects missed doses by time-of-day comparison
- Dispatches reminders via voice assistant
- Notifies caregivers for persistent non-adherence

### Emergency Response Agent
- Handles SOS button presses, fall detection, inactivity
- Multi-step escalation: voice check-in → caregiver alert → 911 recommendation
- Logs all incidents with location and timestamp

### Voice Companion Agent
- Natural conversational interface for elderly users
- Handles wellness check-ins, medication queries, emotional support
- Maintains conversation context via session memory

### Caregiver Summary Agent
- Aggregates weekly health data across all patients
- Computes adherence rates, risk flags, health trends
- Generates AI-powered insights and recommendations

## Dataset

The system includes 10,000 records per dataset (30,000 total):

- **health_monitoring.csv** — Heart rate, BP, glucose, SpO₂ with threshold flags
- **daily_reminder.csv** — Medication, hydration, exercise, appointment reminders
- **safety_monitoring.csv** — Fall detection, movement, location, inactivity data

## Development

### Frontend only
```bash
cd frontend && npm install && npm run dev
```

### Backend only
```bash
cd backend && pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Agents only
```bash
cd agents && pip install -r requirements.txt
python main.py
```

## License

MIT — Built for educational, research, and healthcare innovation purposes.
