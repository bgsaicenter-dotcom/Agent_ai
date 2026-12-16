import hmac
import uuid
import httpx
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.auth.dependencies import get_current_user
from app.config.settings import get_settings
from app.database.session import get_db
from app.models.entities import (
    ActiveCallStateModel,
    ActivityLogModel,
    CallbackRequestModel,
    CallRecordModel,
    CallRuleModel,
    UserModel,
)
from app.services.notifications import send_user_notification

router = APIRouter(prefix="/caller", tags=["caller"])

EMERGENCY_NUMBERS = {"911", "112", "999", "100", "101", "102", "108", "110", "000"}


class CallRecordCreateRequest(BaseModel):
    callerName: str = "Unknown Caller"
    phoneNumber: str
    direction: str = "incoming"
    durationSeconds: int = 0
    aiAttended: bool = False
    handoverOccurred: bool = False
    summary: dict = {}
    transcript: list[dict] = []


class CallbackCreateRequest(BaseModel):
    callId: str
    callerName: str = "Unknown Caller"
    phoneNumber: str
    purpose: str = ""
    preferredTime: str | None = None


@router.get("/capabilities")
def get_caller_capabilities() -> dict:
    return {
        "nativeCellularInBrowser": False,
        "voipSupported": True,
        "androidCompanionSupported": True,
        "iosCallKitSupported": True,
        "emergencyNumbersBypassed": sorted(EMERGENCY_NUMBERS),
        "requiresExplicitConsent": True,
    }


@router.get("/rules")
def get_caller_rules(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(CallRuleModel).filter(CallRuleModel.user_id == user["user_id"]).first()
    return row.rules_json if row else {}


@router.put("/rules")
def update_caller_rules(
    payload: dict,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(CallRuleModel).filter(CallRuleModel.user_id == user["user_id"]).first()
    if row is None:
        row = CallRuleModel(user_id=user["user_id"], rules_json=payload)
        db.add(row)
    else:
        row.rules_json = {**(row.rules_json or {}), **payload}
    db.add(
        ActivityLogModel(
            id=f"log_{uuid.uuid4().hex[:12]}",
            user_id=user["user_id"],
            category="user_activity",
            severity="info",
            actor=user["user_id"],
            action="caller.rules_updated",
            summary="Updated AI Call Assistant handling rules",
        )
    )
    db.commit()
    db.refresh(row)
    return row.rules_json


@router.get("/history")
def list_call_history(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = (
        db.query(CallRecordModel)
        .filter(CallRecordModel.user_id == user["user_id"])
        .order_by(CallRecordModel.started_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "callerName": r.caller_name,
            "phoneNumber": r.phone_number,
            "direction": r.direction,
            "durationSeconds": r.duration_seconds,
            "aiAttended": r.ai_attended,
            "handoverOccurred": r.handover_occurred,
            "summary": r.summary_json,
            "transcript": r.transcript_json,
            "startedAt": r.started_at.isoformat(),
        }
        for r in rows
    ]


@router.post("/history")
def create_call_record(
    payload: CallRecordCreateRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    record = CallRecordModel(
        id=f"call_{uuid.uuid4().hex[:12]}",
        user_id=user["user_id"],
        caller_name=payload.callerName,
        phone_number=payload.phoneNumber,
        direction=payload.direction,
        duration_seconds=payload.durationSeconds,
        ai_attended=payload.aiAttended,
        handover_occurred=payload.handoverOccurred,
        summary_json=payload.summary,
        transcript_json=payload.transcript,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"id": record.id, "saved": True}


@router.delete("/history/{call_id}")
def delete_call_record(
    call_id: str,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(CallRecordModel)
        .filter(CallRecordModel.id == call_id, CallRecordModel.user_id == user["user_id"])
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Call record not found.")
    db.delete(row)
    db.commit()
    return {"deleted": True}


@router.get("/callbacks")
def list_callbacks(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = (
        db.query(CallbackRequestModel)
        .filter(CallbackRequestModel.user_id == user["user_id"])
        .order_by(CallbackRequestModel.created_at.desc())
        .all()
    )
    return [
        {
            "id": r.id,
            "callId": r.call_id,
            "callerName": r.caller_name,
            "phoneNumber": r.phone_number,
            "purpose": r.purpose,
            "preferredTime": r.preferred_time,
            "status": r.status,
            "createdAt": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.post("/callbacks")
def create_callback(
    payload: CallbackCreateRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = CallbackRequestModel(
        id=f"cb_{uuid.uuid4().hex[:12]}",
        user_id=user["user_id"],
        call_id=payload.callId,
        caller_name=payload.callerName,
        phone_number=payload.phoneNumber,
        purpose=payload.purpose,
        preferred_time=payload.preferredTime,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {"id": row.id, "saved": True}


class ActiveCallEventRequest(BaseModel):
    callId: str
    callerName: str = "Unknown Caller"
    phoneNumber: str
    event: str  # "incoming" | "answer_ai" | "answer_manual" | "decline" | "takeover" | "ended"
    telephonyChannel: str = "sip_voip"


@router.get("/active")
def reconcile_active_call(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict | None:
    row = (
        db.query(ActiveCallStateModel)
        .filter(ActiveCallStateModel.user_id == user["user_id"])
        .first()
    )
    if not row or row.status == "ended":
        return None
    return {
        "id": row.call_id,
        "callerName": row.caller_name,
        "phoneNumber": row.phone_number,
        "status": row.status,
        "telephonyChannel": row.telephony_channel,
        "aiAttended": row.ai_attended,
        "startedAt": row.started_at.isoformat(),
    }


@router.post("/events")
def handle_call_event(
    payload: ActiveCallEventRequest,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = (
        db.query(ActiveCallStateModel)
        .filter(ActiveCallStateModel.user_id == user["user_id"])
        .first()
    )
    status_map = {
        "incoming": "ringing",
        "answer_ai": "ai_disclosing",
        "answer_manual": "manual_active",
        "takeover": "manual_active",
        "decline": "ended",
        "ended": "ended",
    }
    next_status = status_map.get(payload.event, "ringing")
    ai_attended = payload.event == "answer_ai"

    if row is None:
        row = ActiveCallStateModel(
            user_id=user["user_id"],
            call_id=payload.callId,
            caller_name=payload.callerName,
            phone_number=payload.phoneNumber,
            status=next_status,
            telephony_channel=payload.telephonyChannel,
            ai_attended=ai_attended,
        )
        db.add(row)
    else:
        row.call_id = payload.callId
        row.caller_name = payload.callerName
        row.phone_number = payload.phoneNumber
        row.status = next_status
        row.telephony_channel = payload.telephonyChannel
        if payload.event == "answer_ai":
            row.ai_attended = True
        elif payload.event in ("answer_manual", "decline"):
            row.ai_attended = False

    db.commit()
    return {"callId": row.call_id, "status": row.status, "aiAttended": row.ai_attended}


class N8nIncomingCallWebhook(BaseModel):
    userId: str = "default"
    callId: str
    callerName: str = "Unknown Caller"
    phoneNumber: str
    event: str = "incoming"  # "incoming" | "utterance" | "ended"
    utterance: str = ""
    isKnownContact: bool = False


async def notify_n8n_caller_event(payload: dict) -> bool:
    settings = get_settings()
    if not settings.n8n_caller_webhook_url:
        return False
    headers = {"Content-Type": "application/json"}
    if settings.n8n_webhook_secret:
        headers["X-Aether-Webhook-Secret"] = settings.n8n_webhook_secret
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(settings.n8n_caller_webhook_url, json=payload, headers=headers)
            return resp.is_success
    except Exception:
        return False


@router.post("/webhooks/n8n")
async def receive_n8n_caller_webhook(
    payload: N8nIncomingCallWebhook,
    x_aether_webhook_secret: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> dict:
    """Receive incoming call events from an n8n telephony workflow."""
    settings = get_settings()
    if settings.n8n_webhook_secret:
        if not x_aether_webhook_secret or not hmac.compare_digest(
            x_aether_webhook_secret, settings.n8n_webhook_secret
        ):
            raise HTTPException(status_code=401, detail="Invalid n8n webhook secret.")

    digits = "".join(ch for ch in payload.phoneNumber if ch.isdigit())
    if digits in EMERGENCY_NUMBERS:
        return {
            "accepted": True,
            "action": "bypass_emergency",
            "aiAttended": False,
            "reason": "Emergency numbers are never intercepted by AI.",
        }

    rule_row = db.query(CallRuleModel).filter(CallRuleModel.user_id == payload.userId).first()
    rules = rule_row.rules_json if rule_row else {}
    ai_enabled = bool(rules.get("aiAssistantEnabled", False))
    dnd = bool(rules.get("dndEnabled", False))
    answering_mode = str(rules.get("answeringMode", "manual_only"))
    delay_seconds = int(rules.get("answerDelaySeconds", 5))
    excluded = [
        "".join(ch for ch in str(c) if ch.isdigit())
        for c in rules.get("excludedContacts", [])
    ]

    eligible = (
        ai_enabled
        and not dnd
        and answering_mode != "manual_only"
        and digits not in excluded
        and not (answering_mode == "unknown_only" and payload.isKnownContact)
    )

    row = (
        db.query(ActiveCallStateModel)
        .filter(ActiveCallStateModel.user_id == payload.userId)
        .first()
    )
    next_status = "ended" if payload.event == "ended" else ("ai_disclosing" if eligible else "ringing")
    if row is None:
        row = ActiveCallStateModel(
            user_id=payload.userId,
            call_id=payload.callId,
            caller_name=payload.callerName,
            phone_number=payload.phoneNumber,
            status=next_status,
            telephony_channel="cloud_telephony",
            ai_attended=eligible and payload.event != "ended",
        )
        db.add(row)
    else:
        row.call_id = payload.callId
        row.caller_name = payload.callerName
        row.phone_number = payload.phoneNumber
        row.status = next_status
        row.telephony_channel = "cloud_telephony"
        row.ai_attended = eligible and payload.event != "ended"

    db.add(
        ActivityLogModel(
            id=f"log_{uuid.uuid4().hex[:12]}",
            user_id=payload.userId,
            category="integration",
            severity="info",
            actor="n8n",
            action=f"caller.n8n_{payload.event}",
            summary=f"n8n call event ({payload.event}) for {payload.callerName} -> {next_status}",
        )
    )
    db.commit()

    disclosure = (
        "Hello, I am Aether, an AI call assistant answering on behalf of the user. "
        "You may leave a message, request a callback, or ask to speak with the user directly."
        if eligible
        else ""
    )

    notification_result = None
    user_row = db.query(UserModel).filter(UserModel.id == payload.userId).first()
    if user_row and payload.event == "incoming":
        notification_result = await send_user_notification(
            email=user_row.email,
            phone_number=user_row.phone_number,
            title=f"Aether Call Alert: {payload.callerName}",
            body=(
                f"Incoming call from {payload.callerName} ({payload.phoneNumber}). "
                f"Status: {'AI Answering' if eligible else 'Manual Ringing'}."
            ),
            event_type="incoming_call",
        )

    return {
        "accepted": True,
        "callId": payload.callId,
        "action": "answer_ai" if eligible else "ring_manual",
        "aiAttended": eligible,
        "answerDelaySeconds": delay_seconds,
        "disclosure": disclosure,
        "notification": notification_result,
    }
