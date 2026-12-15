# PDR v1.0 Alignment Map

This document maps **Product Development Requirements (PDR v1.0, Dec 2026)** to the repository modules.

## Scope Phases

- **MVP / Required**:
  - Voice & text interaction (`frontend/src/pages/Assistant/AssistantPage.tsx`, `backend/app/routes/assistant.py`)
  - Single agent orchestration (`backend/app/orchestration/graph.py`)
  - One read-only MCP connector (`backend/app/mcp/client/manager.py`, `backend/app/routes/connectors.py`)
  - Authentication & tool permissions (`backend/app/auth/`, `backend/app/harness/policy.py`)
  - Activity history & error handling (`frontend/src/pages/ActivityLogs/`, `backend/app/models/entities.py`)
- **Phase 2**:
  - Additional connectors, approved write operations, persistent memory (`backend/app/memory/`), RAG (`backend/app/rag/`), connector management UI (`frontend/src/pages/Connectors/`).
- **Future**:
  - Multi-agent orchestration (`frontend/src/pages/Agents/`), wake word, native mobile apps, advanced automation (`frontend/src/pages/Workflows/`).

## Functional Requirements Coverage

| ID | Requirement | Frontend | Backend |
|----|-------------|----------|---------|
| FR-01 | Voice capture, STT/TTS, stop/mute/interrupt | `useVoiceSession.ts`, `VoiceOrb.tsx` | `app/voice/{stt,tts,streaming}/`, `app/websocket/` |
| FR-02 | Conversation text fallback & errors | `AssistantPage.tsx`, `ConversationsPage.tsx` | `app/routes/assistant.py` |
| FR-03 | Agent intent, bounded steps, validation | `ExecutionPanel.tsx` | `app/orchestration/graph.py` |
| FR-04 | MCP registration, discovery, invoke | `ConnectorsPage.tsx` | `app/mcp/`, `app/routes/connectors.py` |
| FR-05 | Human approvals before sensitive writes | `HarnessPanel.tsx` | `app/routes/assistant.py`, `app/harness/policy.py` |
| FR-06 | Memory retention & user isolation | `SettingsPage.tsx` | `app/memory/`, `app/auth/` |
| FR-07 | RAG ingestion & source references | `KnowledgeBasePage.tsx` | `app/rag/` |
| FR-08 | Dashboard status & progress | `AppLayout.tsx`, `AssistantPage.tsx` | `app/routes/health.py` |
| FR-09 | Admin roles, allowlists, limits, audit | `AgentsPage.tsx`, `ActivityLogsPage.tsx` | `app/harness/policy.py`, `app/models/entities.py` |
| FR-10 | Workflow triggers & tracking | `WorkflowsPage.tsx` | `app/jobs/` |
