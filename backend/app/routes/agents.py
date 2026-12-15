import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.auth.dependencies import get_current_user
from app.database.session import get_db
from app.models.entities import ActivityLogModel, AgentModel
from app.schemas.agent import AgentCreateSchema

router = APIRouter(prefix="/agents", tags=["agents"])


class AgentAssignmentUpdate(BaseModel):
    assignedMcpTools: list[str]


def _serialize_agent(a: AgentModel) -> dict:
    return {
        "id": a.id,
        "name": a.name,
        "description": a.description,
        "category": a.category,
        "model": a.model,
        "systemInstructions": a.system_instructions,
        "assignedMcpTools": a.assigned_mcp_tools or [],
        "memory": a.memory_config or {"enabled": True, "scope": "session", "maxContextTokens": 8192},
        "permissions": a.permissions_config
        or {
            "canExecuteExternalTools": False,
            "canModifyRecords": False,
            "canDeleteResources": False,
            "requireHumanApproval": True,
        },
        "maxExecutionSteps": a.max_execution_steps,
        "timeoutSeconds": a.timeout_seconds,
        "maxRetries": a.max_retries,
        "enabled": a.enabled,
        "createdAt": a.created_at.isoformat(),
        "updatedAt": a.updated_at.isoformat(),
    }


@router.get("")
def list_agents(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = db.query(AgentModel).filter(AgentModel.user_id == user["user_id"]).all()
    return [_serialize_agent(r) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_agent(
    payload: AgentCreateSchema,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = AgentModel(
        id=f"agt_{uuid.uuid4().hex[:12]}",
        user_id=user["user_id"],
        name=payload.name,
        description=payload.description,
        category=payload.category,
        model=payload.model,
        system_instructions=payload.system_instructions,
        assigned_mcp_tools=payload.assigned_mcp_tools,
        max_execution_steps=payload.max_execution_steps,
        timeout_seconds=payload.timeout_seconds,
        max_retries=payload.max_retries,
        enabled=payload.enabled,
    )
    db.add(row)
    db.add(
        ActivityLogModel(
            id=f"log_{uuid.uuid4().hex[:12]}",
            user_id=user["user_id"],
            category="agent_execution",
            severity="info",
            actor="User",
            action="agent.created",
            summary=f"Created agent '{row.name}' ({row.category})",
        )
    )
    db.commit()
    db.refresh(row)
    return _serialize_agent(row)


@router.put("/{agent_id}/assignments")
def update_agent_assignments(
    agent_id: str,
    payload: AgentAssignmentUpdate,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(AgentModel)
        .filter(AgentModel.id == agent_id, AgentModel.user_id == user["user_id"])
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Agent not found.")
    row.assigned_mcp_tools = payload.assignedMcpTools
    db.commit()
    db.refresh(row)
    return _serialize_agent(row)


@router.delete("/{agent_id}")
def delete_agent(
    agent_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(AgentModel)
        .filter(AgentModel.id == agent_id, AgentModel.user_id == user["user_id"])
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Agent not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}
