"""Model-independent intent router with optional dynamic JSON dataset loading."""
from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from app.agents.intent_classifier import IntentClassifierService

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATASET_PATH = BASE_DIR / "data" / "aether_realtime_intents_v3.json"
FALLBACK_DATASET_PATH = BASE_DIR.parent / "frontend" / "public" / "data" / "aether_realtime_intents_v3.json"

_classifier = IntentClassifierService()


@dataclass
class RouteDecision:
    pipeline: str  # "voice_control" | "general_conversation" | "knowledge_retrieval" | "external_mcp"
    intent: str
    control_action: str | None = None
    few_shot_context: str = ""


def load_conversation_dataset() -> dict:
    target = DATASET_PATH if DATASET_PATH.exists() else FALLBACK_DATASET_PATH
    if not target.exists():
        return {"intents": []}
    try:
        return json.loads(target.read_text(encoding="utf-8"))
    except Exception:
        return {"intents": []}


def _normalize(text: str) -> str:
    return re.sub(r"[^\w\s\u0900-\u097F\u0C80-\u0CFF]", "", text.lower()).strip()


def route_turn_intent(
    utterance: str,
    allowed_connectors: list[str] | None = None,
    has_knowledge_docs: bool = False,
) -> RouteDecision:
    dataset = load_conversation_dataset()
    norm = _normalize(utterance)

    # 1. Check validated voice control intents from dynamic v2 JSON if present
    for item in dataset.get("intents", []):
        if item.get("category") == "voice_control" and item.get("action"):
            for phrase in item.get("utterances", []):
                if _normalize(phrase) == norm or norm.startswith(_normalize(phrase)):
                    return RouteDecision(
                        pipeline="voice_control",
                        intent=item.get("id", "voice_control"),
                        control_action=item.get("action"),
                    )

    # 2. Check external MCP connector intent when connectors are enabled
    if allowed_connectors:
        for slug in allowed_connectors:
            if slug.replace("-", " ") in norm or slug in norm:
                return RouteDecision(
                    pipeline="external_mcp",
                    intent="external_application_access",
                )

    # 3. Check knowledge retrieval intent only when documents exist and query asks for docs/knowledge
    if has_knowledge_docs and re.search(
        r"\b(document|knowledge base|file|pdf|policy|policies|uploaded|summarize|spec)\b",
        norm,
    ):
        return RouteDecision(
            pipeline="knowledge_retrieval",
            intent="knowledge_retrieval",
        )

    # 4. Optional trained NLU classifier fallback (only if user explicitly trained a custom model)
    pred = _classifier.predict(utterance)
    if pred and pred.confidence >= 0.7:
        return RouteDecision(
            pipeline="general_conversation",
            intent=pred.intent,
        )

    return RouteDecision(
        pipeline="general_conversation",
        intent="general_conversation",
    )
