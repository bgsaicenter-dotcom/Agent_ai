"""Backend LLM provider router supporting local LLM (Ollama/OpenAI-compatible), OpenAI, Gemini, and Anthropic."""
import httpx
from app.config.settings import get_settings


def get_configured_providers() -> list[str]:
    settings = get_settings()
    providers: list[str] = []
    if settings.local_llm_base_url:
        providers.append("local")
    if settings.openai_api_key:
        providers.append("openai")
    if settings.gemini_api_key:
        providers.append("gemini")
    if settings.anthropic_api_key:
        providers.append("anthropic")
    return providers


async def generate_llm_reply(
    message: str,
    model: str = "auto",
    system_prompt: str | None = None,
    history: list[dict[str, str]] | None = None,
) -> str:
    """Route a conversation turn to the configured local or cloud LLM provider."""
    settings = get_settings()
    sys_msg = system_prompt or settings.assistant_system_instruction
    messages: list[dict[str, str]] = [{"role": "system", "content": sys_msg}]
    for item in history or []:
        if item.get("role") in ("user", "assistant") and item.get("content"):
            messages.append({"role": item["role"], "content": item["content"]})
    messages.append({"role": "user", "content": message})

    async with httpx.AsyncClient(timeout=45.0) as client:
        # 1. Local LLM (Ollama / vLLM / LM Studio OpenAI-compatible endpoint)
        if settings.local_llm_base_url and (
            model == "auto" or model == settings.local_llm_model or not (settings.openai_api_key or settings.gemini_api_key or settings.anthropic_api_key)
        ):
            base = settings.local_llm_base_url.rstrip("/")
            target_model = settings.local_llm_model if model == "auto" else model
            if base.endswith("/v1"):
                url = f"{base}/chat/completions"
                resp = await client.post(url, json={"model": target_model, "messages": messages})
                resp.raise_for_status()
                return resp.json()["choices"][0]["message"]["content"].strip()
            url = f"{base}/api/chat"
            resp = await client.post(
                url,
                json={"model": target_model, "messages": messages, "stream": False},
            )
            resp.raise_for_status()
            return resp.json()["message"]["content"].strip()

        # 2. OpenAI
        if settings.openai_api_key and (model.startswith("gpt") or model == "auto"):
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                json={"model": "gpt-4o-mini" if model == "auto" else model, "messages": messages},
            )
            resp.raise_for_status()
            return resp.json()["choices"][0]["message"]["content"].strip()

        # 3. Google Gemini
        if settings.gemini_api_key and (model.startswith("gemini") or model == "auto"):
            target_model = "gemini-2.5-flash" if model == "auto" else model
            gemini_contents = [
                {
                    "role": "model" if m["role"] == "assistant" else "user",
                    "parts": [{"text": m["content"]}],
                }
                for m in messages
                if m["role"] != "system"
            ]
            resp = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:generateContent",
                params={"key": settings.gemini_api_key},
                json={
                    "systemInstruction": {"parts": [{"text": sys_msg}]},
                    "contents": gemini_contents,
                },
            )
            resp.raise_for_status()
            return resp.json()["candidates"][0]["content"]["parts"][0]["text"].strip()

        # 4. Anthropic Claude
        if settings.anthropic_api_key:
            claude_msgs = [m for m in messages if m["role"] != "system"]
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.anthropic_api_key,
                    "anthropic-version": "2023-06-01",
                },
                json={
                    "model": "claude-sonnet-4-20250514" if model == "auto" else model,
                    "max_tokens": 1024,
                    "system": sys_msg,
                    "messages": claude_msgs,
                },
            )
            resp.raise_for_status()
            return resp.json()["content"][0]["text"].strip()

    raise RuntimeError("No local or cloud LLM provider is configured in backend .env.")
