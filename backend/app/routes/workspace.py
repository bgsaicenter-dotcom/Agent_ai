import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.auth.dependencies import get_current_user
from app.database.session import get_db
from app.models.entities import (
    ActivityLogModel,
    AutomationRuleModel,
    ConversationModel,
    KnowledgeDocumentModel,
    MessageModel,
)
from app.services.storage import delete_stored_document, store_document_bytes

router = APIRouter(tags=["workspace"])


class AutomationCreateRequest(BaseModel):
    name: str
    description: str = ""
    triggerType: str = "scheduled"
    scheduleExpression: str | None = None
    eventSource: str | None = None
    provider: str = "langgraph"
    requireApproval: bool = True
    enabled: bool = True


# ---------------- Conversations ----------------
@router.get("/conversations")
def list_conversations(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    convs = (
        db.query(ConversationModel)
        .filter(ConversationModel.user_id == user["user_id"])
        .order_by(ConversationModel.updated_at.desc())
        .all()
    )
    results = []
    for c in convs:
        msgs = (
            db.query(MessageModel)
            .filter(MessageModel.conversation_id == c.id)
            .order_by(MessageModel.created_at.asc())
            .all()
        )
        results.append(
            {
                "id": c.id,
                "title": c.title,
                "model": c.model,
                "language": c.language,
                "archived": c.archived,
                "createdAt": c.created_at.isoformat(),
                "updatedAt": c.updated_at.isoformat(),
                "messages": [
                    {
                        "id": m.id,
                        "role": m.role,
                        "content": m.content,
                        "inputMode": m.input_mode,
                        "status": m.status,
                        "timestamp": m.created_at.isoformat(),
                    }
                    for m in msgs
                ],
            }
        )
    return results


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    conv = (
        db.query(ConversationModel)
        .filter(ConversationModel.id == conversation_id, ConversationModel.user_id == user["user_id"])
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return {"deleted": True}


# ---------------- Knowledge Base ----------------
@router.get("/knowledge/documents")
def list_knowledge_documents(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    docs = (
        db.query(KnowledgeDocumentModel)
        .filter(KnowledgeDocumentModel.user_id == user["user_id"])
        .order_by(KnowledgeDocumentModel.created_at.desc())
        .all()
    )
    return [
        {
            "id": d.id,
            "name": d.name,
            "format": d.file_format,
            "category": d.category,
            "sizeBytes": d.size_bytes,
            "agentAccessEnabled": d.agent_access_enabled,
            "status": d.status,
            "uploadedAt": d.created_at.isoformat(),
        }
        for d in docs
    ]


@router.post("/knowledge/documents/upload", status_code=status.HTTP_201_CREATED)
async def upload_knowledge_document(
    file: UploadFile = File(...),
    category: str = Form("general"),
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    raw = await file.read()
    filename = file.filename or "document.txt"
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "txt"
    storage_key = store_document_bytes(user["user_id"], filename, raw)

    doc = KnowledgeDocumentModel(
        id=f"doc_{uuid.uuid4().hex[:12]}",
        user_id=user["user_id"],
        name=filename,
        file_format=ext,
        category=category,
        size_bytes=len(raw),
        storage_key=storage_key,
        agent_access_enabled=True,
        status="ready",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return {
        "id": doc.id,
        "name": doc.name,
        "format": doc.file_format,
        "category": doc.category,
        "sizeBytes": doc.size_bytes,
        "agentAccessEnabled": doc.agent_access_enabled,
        "status": doc.status,
        "uploadedAt": doc.created_at.isoformat(),
    }


@router.delete("/knowledge/documents/{document_id}")
def delete_knowledge_document(
    document_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    doc = (
        db.query(KnowledgeDocumentModel)
        .filter(KnowledgeDocumentModel.id == document_id, KnowledgeDocumentModel.user_id == user["user_id"])
        .first()
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    delete_stored_document(doc.storage_key)
    db.delete(doc)
    db.commit()
    return {"deleted": True}


# ---------------- Activity Logs ----------------
@router.get("/activity-logs")
def list_activity_logs(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    logs = (
        db.query(ActivityLogModel)
        .filter(ActivityLogModel.user_id == user["user_id"])
        .order_by(ActivityLogModel.created_at.desc())
        .limit(200)
        .all()
    )
    return [
        {
            "id": log.id,
            "category": log.category,
            "severity": log.severity,
            "actor": log.actor,
            "action": log.action,
            "summary": log.summary,
            "durationMs": log.duration_ms,
            "timestamp": log.created_at.isoformat(),
        }
        for log in logs
    ]


# ---------------- Automations ----------------
@router.get("/automations/capabilities")
def get_automation_capabilities() -> dict:
    return {
        "scheduled": True,
        "recurring": True,
        "eventTriggered": True,
        "supportedProviders": ["langgraph"],
    }


@router.get("/automations")
def list_automations(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = (
        db.query(AutomationRuleModel)
        .filter(AutomationRuleModel.user_id == user["user_id"])
        .all()
    )
    return [
        {
            "id": r.id,
            "name": r.name,
            "description": r.description,
            "triggerType": r.trigger_type,
            "scheduleExpression": r.schedule_expression,
            "eventSource": r.event_source,
            "provider": r.provider,
            "requireApproval": r.require_approval,
            "enabled": r.enabled,
            "lastRunAt": r.last_run_at.isoformat() if r.last_run_at else None,
            "nextRunAt": r.next_run_at.isoformat() if r.next_run_at else None,
        }
        for r in rows
    ]


@router.post("/automations", status_code=status.HTTP_201_CREATED)
def create_automation(
    payload: AutomationCreateRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = AutomationRuleModel(
        id=f"auto_{uuid.uuid4().hex[:12]}",
        user_id=user["user_id"],
        name=payload.name,
        description=payload.description,
        trigger_type=payload.triggerType,
        schedule_expression=payload.scheduleExpression,
        event_source=payload.eventSource,
        provider=payload.provider,
        require_approval=payload.requireApproval,
        enabled=payload.enabled,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": row.id,
        "name": row.name,
        "description": row.description,
        "triggerType": row.trigger_type,
        "scheduleExpression": row.schedule_expression,
        "eventSource": row.event_source,
        "provider": row.provider,
        "requireApproval": row.require_approval,
        "enabled": row.enabled,
    }


@router.delete("/automations/{automation_id}")
def delete_automation(
    automation_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(AutomationRuleModel)
        .filter(AutomationRuleModel.id == automation_id, AutomationRuleModel.user_id == user["user_id"])
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Automation not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}
