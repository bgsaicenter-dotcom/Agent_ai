# Architecture Overview

The repository is strictly separated into two independent deployable units:

1. **`frontend/`**: React 19 + Vite + TypeScript + Tailwind CSS + Zustand + TanStack Query.
   - Captures real-time microphone audio via Web Audio API and MediaRecorder API.
   - Communicates with `backend/` exclusively over HTTP (`/api/v1/*`), WebSocket (`/ws`), and WebRTC signaling.
   - Stores zero database credentials, LLM API keys, or raw MCP tokens.

2. **`backend/`**: Python + FastAPI + SQLAlchemy + Pydantic Settings.
   - Owns authentication (JWT), database connections, LangGraph orchestration, LLM routing, STT/TTS, RAG, MCP client/stdio host, and Harness Engineering enforcement.
   - Configured exclusively via `backend/.env` or injected runtime secrets.
