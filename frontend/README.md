# Aether — Agentic AI Voice Assistant Frontend

Modern, responsive, frontend-only React + TypeScript application for an Agentic AI Voice Assistant with Model Context Protocol (MCP) connector integration.

## Tech Stack

- **React 19 + Vite + TypeScript**
- **Tailwind CSS** (light & dark themes)
- **Lucide Icons** & **Framer Motion**
- **Zustand** (UI preferences & local session state)
- **React Router** (8-module navigation)
- **TanStack Query** (prepared for backend API integration)
- **Web Audio API & MediaRecorder API** (real-time microphone capture & waveform visualization)
- **WebSocket & WebRTC** typed transport interfaces

## Architecture

```text
frontend/
├── src/
│   ├── components/
│   │   ├── ui/           # Reusable primitives (Button, Badge, Dialog, Switch, FormControls)
│   │   ├── voice/        # VoiceOrb, AudioWaveform, ExecutionPanel
│   │   ├── agents/       # AgentFormDialog, HarnessPanel
│   │   ├── connectors/   # CustomConnectorDialog
│   │   └── common/       # EmptyState, ConfirmDialog, BackendNotice
│   ├── layouts/          # Collapsible desktop sidebar + mobile drawer
│   ├── pages/            # Assistant, Conversations, Agents, Connectors, KnowledgeBase, Workflows, ActivityLogs, Settings
│   ├── hooks/            # useVoiceSession (Web Audio API lifecycle)
│   ├── services/         # Typed API client, endpoints, audioEngine, realtimeService, mcpService
│   ├── stores/           # Zustand stores (assistant, settings, appData)
│   ├── types/            # Domain TypeScript interfaces
│   ├── utils/            # env, formatters, cn
│   ├── routes/           # AppRoutes
│   └── styles/           # Tailwind + CSS design tokens
```

## Getting Started

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Production Build & Lint

```bash
npm run build
npm run lint
```

## Backend Integration Notes

- Set `VITE_ENABLE_BACKEND_INTEGRATION=true` and configure `VITE_API_BASE_URL`, `VITE_WS_URL`, and `VITE_WEBRTC_SIGNALING_URL` in `.env` when connecting your Python FastAPI + LangGraph backend.
- **Security**: Raw API keys, OAuth tokens, and local `stdio` MCP server processes are never executed or stored in the browser. Custom MCP connectors accept backend secret references only (e.g., `vault://mcp/service`).
- **Harness Engineering**: Frontend approval gates and tool restrictions are UI policy configurations designed for server-side enforcement.
