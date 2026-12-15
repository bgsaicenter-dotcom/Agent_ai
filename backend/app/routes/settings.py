from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.auth.dependencies import get_current_user
from app.config.settings import get_settings
from app.database.session import get_db
from app.models.entities import ConversationModel, UserSettingsModel

router = APIRouter(tags=["settings"])


@router.get("/settings")
def get_user_settings(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(UserSettingsModel).filter(UserSettingsModel.user_id == user["user_id"]).first()
    return row.settings_json if row else {}


@router.patch("/settings")
def update_user_settings(
    payload: dict,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(UserSettingsModel).filter(UserSettingsModel.user_id == user["user_id"]).first()
    if row is None:
        row = UserSettingsModel(user_id=user["user_id"], settings_json=payload)
        db.add(row)
    else:
        merged = {**(row.settings_json or {}), **payload}
        row.settings_json = merged
    db.commit()
    db.refresh(row)
    return row.settings_json


@router.get("/voice/providers")
def list_voice_providers() -> list[dict]:
    s = get_settings()
    return [
        {"id": "browser_speech", "name": "Browser Web Speech", "available": True, "supportsStreaming": False},
        {"id": "elevenlabs_backend", "name": "ElevenLabs", "available": bool(s.elevenlabs_api_key), "supportsStreaming": True},
        {"id": "openai_realtime", "name": "OpenAI Realtime", "available": bool(s.openai_api_key), "supportsStreaming": True},
    ]


@router.get("/voice/languages")
def list_voice_languages() -> list[dict]:
    return [
        {"code": "en-US", "label": "English (US)", "sttSupported": True, "ttsSupported": True},
        {"code": "en-IN", "label": "English (India)", "sttSupported": True, "ttsSupported": True},
        {"code": "kn-IN", "label": "Kannada (ಕನ್ನಡ)", "sttSupported": True, "ttsSupported": True},
        {"code": "hi-IN", "label": "Hindi (हिन्दी)", "sttSupported": True, "ttsSupported": True},
        {"code": "te-IN", "label": "Telugu (తెలుగు)", "sttSupported": True, "ttsSupported": True},
        {"code": "ta-IN", "label": "Tamil (தமிழ்)", "sttSupported": True, "ttsSupported": True},
        {"code": "ml-IN", "label": "Malayalam (മലയാളം)", "sttSupported": True, "ttsSupported": True},
    ]


@router.get("/memory")
def get_memory_summary(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    count = (
        db.query(ConversationModel)
        .filter(ConversationModel.user_id == user["user_id"], ConversationModel.archived.is_(False))
        .count()
    )
    return {"count": count, "items": []}


@router.get("/notifications/preferences")
def get_notification_preferences(
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(UserSettingsModel).filter(UserSettingsModel.user_id == user["user_id"]).first()
    return (row.settings_json or {}).get("notifications", {}) if row else {}


@router.patch("/notifications/preferences")
def update_notification_preferences(
    payload: dict,
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    row = db.query(UserSettingsModel).filter(UserSettingsModel.user_id == user["user_id"]).first()
    if row is None:
        row = UserSettingsModel(user_id=user["user_id"], settings_json={"notifications": payload})
        db.add(row)
    else:
        existing = dict(row.settings_json or {})
        existing["notifications"] = payload
        row.settings_json = existing
    db.commit()
    return payload
