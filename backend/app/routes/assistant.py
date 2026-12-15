import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.agents.conversational_router import route_turn_intent
from app.auth.dependencies import get_current_user
from app.config.settings import get_settings
from app.database.session import get_db
from app.llm.router import generate_llm_reply, get_configured_providers
from app.models.entities import (
    ActivityLogModel,
    ConversationModel,
    KnowledgeDocumentModel,
    MessageModel,
)

router = APIRouter(prefix="/assistant", tags=["assistant"])


class AssistantTurnRequest(BaseModel):
    conversationId: str | None = None
    message: str
    inputMode: str = "text"
    language: str = "en-US"
    model: str = "auto"
    agentMode: bool = False
    selectedAgentId: str | None = None
    allowedConnectors: list[str] = []
    attachments: list[str] = []


@router.post("/turn")
async def run_turn(
    payload: AssistantTurnRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    has_docs = (
        db.query(KnowledgeDocumentModel)
        .filter(
            KnowledgeDocumentModel.user_id == user["user_id"],
            KnowledgeDocumentModel.agent_access_enabled.is_(True),
        )
        .count()
        > 0
    )

    decision = route_turn_intent(
        payload.message,
        allowed_connectors=payload.allowedConnectors,
        has_knowledge_docs=has_docs,
    )

    # Handle validated voice control commands immediately without LLM overhead
    if decision.pipeline == "voice_control" and decision.control_action:
        return {
            "messageId": f"ctrl_{uuid.uuid4().hex[:8]}",
            "reply": "",
            "detectedLanguage": payload.language,
            "intent": decision.intent,
            "pipeline": decision.pipeline,
            "controlAction": decision.control_action,
        }

    if not get_configured_providers():
        raise HTTPException(
            status_code=503,
            detail="No local or cloud LLM provider is configured in backend .env.",
        )

    conv_id = payload.conversationId or f"conv_{uuid.uuid4().hex[:12]}"
    conv = (
        db.query(ConversationModel)
        .filter(ConversationModel.id == conv_id, ConversationModel.user_id == user["user_id"])
        .first()
    )
    if not conv:
        conv = ConversationModel(
            id=conv_id,
            user_id=user["user_id"],
            title=payload.message[:60] or "New Conversation",
            model=payload.model,
            language=payload.language,
        )
        db.add(conv)

    # Load recent session memory scoped strictly to this user & conversation
    prior_msgs = (
        db.query(MessageModel)
        .filter(MessageModel.conversation_id == conv_id)
        .order_by(MessageModel.created_at.desc())
        .limit(12)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in reversed(prior_msgs)]

    user_msg = MessageModel(
        id=f"msg_{uuid.uuid4().hex[:12]}",
        conversation_id=conv_id,
        role="user",
        content=payload.message,
        input_mode=payload.inputMode,
        status="completed",
    )
    db.add(user_msg)

    settings = get_settings()
    parts = [settings.assistant_system_instruction]
    if payload.language and payload.language != "auto":
        parts.append(f"Preferred response language: {payload.language}.")
    if decision.few_shot_context and decision.pipeline == "general_conversation":
        parts.append(f"Conversational style reference examples:\n{decision.few_shot_context}")
    if decision.pipeline == "knowledge_retrieval":
        docs = (
            db.query(KnowledgeDocumentModel)
            .filter(
                KnowledgeDocumentModel.user_id == user["user_id"],
                KnowledgeDocumentModel.agent_access_enabled.is_(True),
            )
            .all()
        )
        doc_names = ", ".join(d.name for d in docs)
        parts.append(f"Available Knowledge Base documents for this user: {doc_names}.")
    if payload.allowedConnectors:
        parts.append(
            f"Authorized MCP connectors: {', '.join(payload.allowedConnectors)}."
        )

    try:
        reply_text = await generate_llm_reply(
            message=payload.message,
            model=payload.model,
            system_prompt="\n\n".join(parts),
            history=history,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"LLM inference error: {exc}") from exc

    assistant_msg = MessageModel(
        id=f"msg_{uuid.uuid4().hex[:12]}",
        conversation_id=conv_id,
        role="assistant",
        content=reply_text,
        input_mode="text",
        status="completed",
    )
    db.add(assistant_msg)
    db.add(
        ActivityLogModel(
            id=f"log_{uuid.uuid4().hex[:12]}",
            user_id=user["user_id"],
            category="agent_execution",
            severity="info",
            actor="Supervisor",
            action=f"assistant.{decision.pipeline}",
            summary=f"Intent '{decision.intent}' completed via {payload.model}",
        )
    )
    db.commit()

    return {
        "messageId": assistant_msg.id,
        "reply": reply_text,
        "detectedLanguage": payload.language,
        "intent": decision.intent,
        "pipeline": decision.pipeline,
        "preview": {
            "id": f"prev_{uuid.uuid4().hex[:8]}",
            "title": payload.message[:48] or "Assistant Response",
            "kind": "document",
            "content": reply_text,
            "status": "Completed",
            "connectors": payload.allowedConnectors,
            "timestamp": assistant_msg.created_at.isoformat(),
        },
    }


@router.post("/interrupt")
async def interrupt_turn(_user: dict = Depends(get_current_user)) -> dict:
    return {"interrupted": True}


@router.post("/approvals/{approval_id}")
async def resolve_approval(
    approval_id: str, approved: bool, _user: dict = Depends(get_current_user)
) -> dict:
    return {"approval_id": approval_id, "approved": approved}
