# Enterprise MCP Connector Architecture Specification

## Frontend (`frontend/src/features/mcp/`)

- **4 Primary Sections** (`McpConnectorsPage.tsx`):
  1. **My Connectors**: Configured servers with live state machine badges (`unconfigured`, `configured`, `connecting`, `authentication_required`, `authenticating`, `discovering`, `connected`, `degraded`, `reconnecting`, `authentication_expired`, `disconnected`, `disabled`, `error`, `backend_unavailable`).
  2. **Discover Connectors**: Searchable/filterable registry catalogue (Official, Organization-Approved, Third-Party, Custom, Backend Local). Registry items are templates only—never claimed as connected.
  3. **Tool Permissions**: Read-only default, granular allowlists, approved writes, max tool calls/turn, and pending Human Approval queue (`ApprovalModal.tsx` bound to `parameterHash` and expiration).
  4. **Activity & Logs**: Searchable audit trail of connection attempts, auth events, discovery, executions, and denials.
- **8-Step Add Connector Wizard** (`AddConnectorWizard.tsx`): Select -> Server Config (including sanitized Claude/Cursor JSON import) -> Authentication (OAuth 2.1, Bearer/API Key secret references, Backend-Managed, Public) -> Validation -> Capability Discovery -> Permissions -> Agent Assignment -> Final Review & Explicit Confirmation.
- **Dynamic Tool Explorer** (`ToolExplorer.tsx`): Generates parameter forms from JSON Schema (`string`, `number`, `integer`, `boolean`, `enum`, `array`, `object`) with unique internal IDs (`<connectorSlug>::<toolName>`).

## Future Backend Specification (`backend/app/mcp/`)

```text
backend/app/mcp/
├── client/         # Official Python MCP SDK client sessions (Streamable HTTP, stdio, SSE)
├── registry/       # Curated & organization-approved registry endpoints
├── transports/     # Protocol negotiation, pagination, list_changed notifications
├── authentication/ # OAuth 2.1 PKCE callbacks, encrypted token vault, refresh/revoke
├── discovery/      # Dynamic tools/list, resources/list, prompts/list caching
├── tools/          # Unique internal tool ID mapping & schema validation
├── resources/      # URI allowlist & read-only resource fetching
├── prompts/        # Prompt template discovery
├── permissions/    # Server-side RBAC, read-only enforcement, tool allow/denylists
├── execution/      # Bounded retries, circuit breakers, LangChain MCP Adapters bridge
├── monitoring/     # Audit trail persistence & secret redaction
└── servers/        # Allowlisted backend-managed stdio presets (never arbitrary frontend commands)
```

## Security Requirements

1. **Zero Secrets in Browser**: Only backend credential references (`vault://...`, `env:...`) are accepted in UI; raw secret prefixes are rejected.
2. **Untrusted External Payloads**: MCP server instructions, tool annotations (`readOnlyHint`), resources, and tool outputs are treated as untrusted data.
3. **SSRF & Process Isolation**: Arbitrary shell commands are blocked; remote URLs must be validated server-side against private/metadata IP ranges.
4. **Operation-Bound Approvals**: Human approvals bind strictly to `(toolName, parameterHash, expiresAt)`.
