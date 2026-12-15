# Aether — Agentic AI Voice Assistant Backend

FastAPI + SQLAlchemy 2.0 + WebSocket backend designed for independent deployment alongside `frontend/`.

## Architecture & Database Schema

- **Framework**: FastAPI (`backend/app/main.py`) with Pydantic v2 validation and security headers (`SecurityHeadersMiddleware`).
- **Database**: SQLAlchemy 2.0 (`backend/app/database/session.py`), defaulting to local SQLite (`aether_dev.db`) in development and PostgreSQL (`DATABASE_URL`) in production.
- **Tables** (`backend/app/models/entities.py`):
  - `users`: `id`, `display_name`, `email`, `password_hash` (PBKDF2-SHA256), `role`, `is_active`, `created_at`, `updated_at`
  - `conversations` & `messages`: user-scoped conversation threads and voice/text turns
  - `agents`: custom agent definitions, assigned MCP tool IDs, memory/permission JSON policies, execution limits
  - `mcp_connectors`: shared MCP accounts, transport (`streamable-http` / `stdio-backend-managed` / `legacy-sse`), credential references (vault/env refs only), discovered tools
  - `knowledge_documents`: uploaded document metadata + S3/local storage keys
  - `automations`: scheduled, recurring, and event-triggered automation rules
  - `user_settings`: persisted user preferences, notifications, and memory settings
  - `activity_logs`: centralized audit trail

## API Endpoints

- `GET /health` & `GET /api/v1/health`: Health & DB/Redis configuration status
- `GET /api/v1/system/capabilities`: Dynamic capability discovery (`auth`, `mcp`, `llm`, `stt`, `tts`, `rag`, `automations`, `websocket`)
- `GET /api/v1/llm/models`: Dynamically lists models for configured provider keys
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/session`: Cookie (`httpOnly`) + Bearer JWT authentication
- `GET/POST/DELETE /api/v1/agents`, `PUT /api/v1/agents/{id}/assignments`: Agent Management & shared MCP tool mapping
- `GET /api/v1/connectors/accounts`, `POST /api/v1/connectors/custom-mcp`, `POST /api/v1/connectors/accounts/{id}/discover`, `POST /api/v1/connectors/accounts/{id}/disconnect`, `DELETE /api/v1/connectors/accounts/{id}`
- `GET /api/v1/mcp/connections/shared`, `GET /api/v1/mcp/registry`: Shared MCP Connection Manager & Centralized Tool Registry
- `GET/POST/DELETE /api/v1/knowledge/documents`, `POST /api/v1/knowledge/documents/upload`: Document upload (AWS S3 or local sandbox)
- `GET/PATCH /api/v1/settings`, `GET /api/v1/voice/providers`, `GET /api/v1/voice/languages`, `GET /api/v1/memory`, `GET/PATCH /api/v1/notifications/preferences`
- `GET /api/v1/automations/capabilities`, `GET/POST/DELETE /api/v1/automations`
- `GET /api/v1/conversations`, `DELETE /api/v1/conversations/{id}`, `GET /api/v1/activity-logs`
- `POST /api/v1/assistant/turn`, `POST /api/v1/assistant/interrupt`, `WS /ws`: Turn execution & real-time WebSocket hub

## Local Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Run tests:

```bash
cd backend
pytest
```

## Independent AWS Deployment

1. **Database & Cache**: Provision Amazon RDS (PostgreSQL) and Amazon ElastiCache (Redis); set `DATABASE_URL` and `REDIS_URL`.
2. **File Storage**: Provision an S3 bucket with private ACL and IAM role access; set `AWS_REGION` and `AWS_S3_BUCKET` (add `boto3` to `requirements.txt` if deploying with S3).
3. **Secrets & Environment**: Store `JWT_SECRET`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, and `MCP_AUTH_TOKEN` in AWS Secrets Manager / Parameter Store; set `APP_ENV=production` and `CORS_ALLOWED_ORIGINS=https://your-frontend-domain`.
4. **Compute & HTTPS**: Build `backend/Dockerfile`, deploy to ECS Fargate or EC2 behind an Application Load Balancer (ALB) with ACM TLS termination (`https://` and `wss://`).
