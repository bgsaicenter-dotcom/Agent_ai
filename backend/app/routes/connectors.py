import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth.dependencies import get_current_user
from app.database.session import get_db
from app.models.entities import ActivityLogModel, McpConnectorModel
from app.schemas.connector import CustomConnectorCreateSchema

router = APIRouter(tags=["mcp-connectors"])


def _serialize_account(row: McpConnectorModel) -> dict:
    return {
        "id": row.id,
        "connectorSlug": row.connector_slug,
        "connectorName": row.name,
        "category": row.category,
        "iconName": "Plug",
        "providerAdapter": row.provider_adapter,
        "accountDisplayName": row.account_display_name,
        "accountType": "custom_server" if row.provider_adapter == "native_mcp" else "work",
        "isDefault": True,
        "state": row.state,
        "enabled": row.enabled,
        "grantedCategories": row.granted_categories or ["read_info"],
        "scopes": [],
        "isCustomMcp": True,
        "serverUrl": row.server_url,
        "transportType": row.transport_type,
        "authMethod": row.auth_method,
        "credentialRef": row.credential_ref,
        "discoveredTools": row.discovered_tools or [],
        "lastVerifiedAt": row.last_verified_at.isoformat() if row.last_verified_at else None,
        "conversationEnabled": row.conversation_enabled,
        "createdAt": row.created_at.isoformat(),
        "updatedAt": row.updated_at.isoformat(),
    }


@router.get("/connectors/accounts")
def list_connected_accounts(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = (
        db.query(McpConnectorModel)
        .filter(McpConnectorModel.user_id == user["user_id"])
        .all()
    )
    return [_serialize_account(r) for r in rows]


@router.post("/connectors/custom-mcp", status_code=status.HTTP_201_CREATED)
def register_custom_mcp(
    payload: CustomConnectorCreateSchema,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    slug = payload.name.lower().strip().replace(" ", "-")
    row = McpConnectorModel(
        id=f"acc_{uuid.uuid4().hex[:12]}",
        user_id=user["user_id"],
        connector_slug=slug,
        name=payload.name,
        category="Custom",
        provider_adapter="native_mcp",
        account_display_name=payload.name,
        state="configured",
        transport_type=payload.transport_type,
        server_url=payload.server_url,
        auth_method=payload.auth_method,
        credential_ref=payload.credential_ref,
        permission_level=payload.permission_level,
        enabled=True,
    )
    db.add(row)
    db.add(
        ActivityLogModel(
            id=f"log_{uuid.uuid4().hex[:12]}",
            user_id=user["user_id"],
            category="mcp_connector",
            severity="info",
            actor="User",
            action="connector.registered",
            summary=f"Registered custom MCP connector '{row.name}'",
        )
    )
    db.commit()
    db.refresh(row)
    return _serialize_account(row)


@router.post("/connectors/accounts/{account_id}/disconnect")
def disconnect_account(
    account_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(McpConnectorModel)
        .filter(McpConnectorModel.id == account_id, McpConnectorModel.user_id == user["user_id"])
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Connector account not found.")
    row.state = "disconnected"
    row.enabled = False
    db.commit()
    db.refresh(row)
    return _serialize_account(row)


@router.delete("/connectors/accounts/{account_id}")
def remove_account(
    account_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(McpConnectorModel)
        .filter(McpConnectorModel.id == account_id, McpConnectorModel.user_id == user["user_id"])
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Connector account not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.get("/mcp/connections/shared")
def list_shared_connections(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = (
        db.query(McpConnectorModel)
        .filter(McpConnectorModel.user_id == user["user_id"])
        .all()
    )
    return [
        {
            "connectionId": f"shared_{r.id}",
            "accountId": r.id,
            "connectorSlug": r.connector_slug,
            "connectorName": r.name,
            "accountLabel": r.account_display_name,
            "state": r.state,
            "transport": r.transport_type,
            "sessionReuseEnabled": True,
            "maxConcurrentCalls": 4,
            "activeCalls": 0,
            "toolCount": len(r.discovered_tools or []),
            "resourceCount": 0,
            "promptCount": 0,
            "lastSyncedAt": r.last_verified_at.isoformat() if r.last_verified_at else None,
        }
        for r in rows
    ]


@router.get("/mcp/registry")
def get_shared_registry(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    connections = list_shared_connections(user=user, db=db)
    rows = (
        db.query(McpConnectorModel)
        .filter(McpConnectorModel.user_id == user["user_id"])
        .all()
    )
    tools: list[dict] = []
    for r in rows:
        for t in r.discovered_tools or []:
            tools.append(
                {
                    "internalId": t.get("internalId", f"{r.id}:{t.get('name', 'tool')}"),
                    "toolName": t.get("name", ""),
                    "displayName": t.get("displayName", t.get("name", "")),
                    "description": t.get("description", ""),
                    "connectorSlug": r.connector_slug,
                    "connectorName": r.name,
                    "accountId": r.id,
                    "permissionCategory": t.get("permissionCategory", "read_info"),
                    "requiresApproval": bool(t.get("requiresApproval", True)),
                    "enabled": bool(t.get("enabled", True)),
                    "inputSchema": t.get("inputSchema"),
                    "eligibleCategories": ["supervisor", "planning", "research", "execution"],
                }
            )
    return {"connections": connections, "tools": tools, "resources": [], "prompts": []}


@router.post("/connectors/accounts/{account_id}/discover")
def discover_account_tools(
    account_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    row = (
        db.query(McpConnectorModel)
        .filter(McpConnectorModel.id == account_id, McpConnectorModel.user_id == user["user_id"])
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Connector account not found.")
    row.last_verified_at = datetime.now(timezone.utc)
    db.commit()
    return row.discovered_tools or []
