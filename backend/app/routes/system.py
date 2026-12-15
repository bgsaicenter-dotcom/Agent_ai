from fastapi import APIRouter
from app.config.settings import get_settings

router = APIRouter(tags=["system"])


@router.get("/system/capabilities")
def get_system_capabilities() -> dict:
    s = get_settings()
    has_llm = bool(
        s.local_llm_base_url or s.openai_api_key or s.gemini_api_key or s.anthropic_api_key
    )
    has_stt = bool(s.stt_api_key or s.deepgram_api_key or s.openai_api_key)
    has_tts = bool(s.tts_api_key or s.elevenlabs_api_key or s.openai_api_key)

    return {
        "apiVersion": "v1",
        "auth": True,
        "mcp": True,
        "composio": False,
        "zapier": False,
        "agents": True,
        "llm": has_llm,
        "stt": has_stt,
        "tts": has_tts,
        "memory": True,
        "knowledgeBase": True,
        "rag": bool(s.local_llm_base_url or s.openai_api_key or s.gemini_api_key),
        "workflows": True,
        "automations": True,
        "activityLogs": True,
        "websocket": True,
    }


@router.get("/llm/models")
def list_available_models() -> list[dict]:
    """Return models dynamically based on configured backend provider keys."""
    s = get_settings()
    models: list[dict] = []

    if s.local_llm_base_url:
        models.append(
            {
                "id": s.local_llm_model,
                "name": f"{s.local_llm_model} (Local)",
                "provider": "Local LLM",
                "available": True,
                "capabilities": {
                    "reasoning": True,
                    "toolCalling": True,
                    "multilingual": True,
                    "vision": False,
                    "streaming": True,
                },
                "contextWindow": 32768,
            }
        )
    if s.openai_api_key:
        models.append(
            {
                "id": "gpt-4o",
                "name": "GPT-4o",
                "provider": "OpenAI",
                "available": True,
                "capabilities": {
                    "reasoning": True,
                    "toolCalling": True,
                    "multilingual": True,
                    "vision": True,
                    "streaming": True,
                },
                "contextWindow": 128000,
            }
        )
    if s.gemini_api_key:
        models.append(
            {
                "id": "gemini-2.5-pro",
                "name": "Gemini 2.5 Pro",
                "provider": "Google",
                "available": True,
                "capabilities": {
                    "reasoning": True,
                    "toolCalling": True,
                    "multilingual": True,
                    "vision": True,
                    "streaming": True,
                },
                "contextWindow": 1000000,
            }
        )
    if s.anthropic_api_key:
        models.append(
            {
                "id": "claude-sonnet-4",
                "name": "Claude Sonnet 4",
                "provider": "Anthropic",
                "available": True,
                "capabilities": {
                    "reasoning": True,
                    "toolCalling": True,
                    "multilingual": True,
                    "vision": True,
                    "streaming": True,
                },
                "contextWindow": 200000,
            }
        )
    return models
