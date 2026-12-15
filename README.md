# Agentic AI Voice Assistant

Full-stack repository organized into independent `frontend/` and `backend/` services.

## Structure

- `frontend/` — React + Vite + TypeScript + Tailwind CSS voice-first UI
- `backend/` — Python FastAPI + LangGraph + MCP + SQLAlchemy backend
- `docs/` — Architecture and deployment documentation
- `.github/workflows/` — Manual (`workflow_dispatch`) deployment workflows for frontend and backend
- `docker-compose.yml` — Local multi-container orchestration

## Independent Startup

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
