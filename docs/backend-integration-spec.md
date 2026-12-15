# Backend Integration Specification (v1)

This document defines the exact API, capability discovery, error, and WebSocket event contracts required by the frontend (`frontend/src/services/` & `frontend/src/hooks/`).

## 1. Environment Configuration (`frontend/.env`)

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_WS_URL=ws://localhost:8000/ws
VITE_BACKEND_HEALTH_URL=http://localhost:8000/api/v1/health
VITE_ENABLE_BACKEND_INTEGRATION=true
```

Runtime override without rebuild is also supported via `window.__AETHER_RUNTIME_CONFIG__`.

## 2. Health & Capability Discovery

- `GET /api/v1/health`
  ```json
  {
    "status": "ok",
    "environment": "development",
    "version": "1.0.0",
    "database_configured": true,
    "redis_configured": true
  }
  ```
- `GET /api/v1/system/capabilities`
  ```json
  {
    "apiVersion": "v1",
    "auth": true,
    "mcp": true,
    "composio": true,
    "zapier": true,
    "agents": true,
    "llm": true,
    "stt": true,
    "tts": true,
    "memory": true,
    "knowledgeBase": true,
    "rag": true,
    "workflows": true,
    "activityLogs": true,
    "websocket": true
  }
  ```

## 3. Connector & MCP Endpoints (`/api/v1`)

| Method & Path | Purpose |
|---|---|
| `GET /connectors/catalogue` | Dynamic catalogue of supported apps & adapters |
| `GET /connectors/catalogue/{slug}/availability` | Availability & admin-setup check |
| `GET /connectors/accounts` | User's persisted connected accounts |
| `POST /connectors/authorize/{slug}` | Initiate OAuth 2.1 / Composio Connect Link |
| `GET /connectors/authorize/status/{sessionId}` | Poll/verify authorization callback |
| `POST /connectors/custom-mcp` | Register custom remote or preset stdio MCP |
| `POST /connectors/accounts/{id}/discover` | Dynamic `tools/list`, `resources/list`, `prompts/list` |
| `PATCH /connectors/accounts/{id}/permissions` | Update human-readable permission categories |
| `POST /connectors/accounts/{id}/reauthorize` | Reauthorize expired account |
| `POST /connectors/accounts/{id}/disconnect` | Disconnect without deleting config |
| `POST /connectors/accounts/{id}/revoke` | Revoke provider tokens |
| `DELETE /connectors/accounts/{id}` | Remove connector configuration |
| `POST /connectors/tools/execute` | Execute authorized tool (enforced by Harness) |
| `POST /connectors/approvals/{id}/approve` | Approve exact operation (`parameterHash` bound) |
| `POST /connectors/approvals/{id}/reject` | Reject pending operation |
| `GET /connectors/activity` | Paginated plain-English audit log |

## 4. WebSocket Event Contract (`VITE_WS_URL`)

```json
{
  "eventId": "evt_12345",
  "seq": 42,
  "timestamp": "2026-12-14T13:20:00Z",
  "type": "tools.discovered",
  "accountId": "acc_abc",
  "payload": {}
}
```
Supported types: `connection.initiated`, `authorization.required`, `authorization.completed`, `authorization.failed`, `account.verified`, `tools.discovered`, `tools.availability_changed`, `connector.status_changed`, `execution.started`, `execution.progress`, `approval.requested`, `approval.completed`, `execution.completed`, `execution.failed`, `account.disconnected`, `account.revoked`, `deployment.started`, `build.started`, `build.completed`, `build.failed`, `deployment.completed`, `deployment.failed`, `deployment.cancelled`, `rollback.started`, `rollback.completed`, `pipeline.status_changed`, `server.health_changed`, `monitoring.alert_received`.

## 5. Deployment, Cloud & DevOps Extensions (`backend/app/integrations/`)

- **Projects & Environments**: `GET /connectors/accounts/{id}/projects` returns `[{ id, name, organizationOrTeam, environments: ['development' | 'testing' | 'staging' | 'preview' | 'production'] }]`.
- **Vercel Primary Remote MCP**: `https://mcp.vercel.com` via `native_mcp` adapter with OAuth 2.1 + least-privilege team/project scoping.
- **Production Approval Gate**: All production-changing operations (deploys, rollbacks, DNS changes, container restarts, Terraform applies) require `deploymentMetadata` + `parameterHash` verification.
