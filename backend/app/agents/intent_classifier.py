"""Runtime NLU Intent Classifier loader for agent routing (FR-03)."""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib

BASE_DIR = Path(__file__).resolve().parent.parent.parent
MODEL_PATH = BASE_DIR / "artifacts" / "intent_classifier.joblib"
META_PATH = BASE_DIR / "artifacts" / "intent_metadata.json"


@dataclass
class IntentPrediction:
    intent: str
    category: str
    confidence: float


class IntentClassifierService:
    def __init__(self) -> None:
        self._pipeline: Any | None = None
        self._intent_to_category: dict[str, str] = {}
        self._load_if_available()

    def _load_if_available(self) -> None:
        if MODEL_PATH.exists():
            self._pipeline = joblib.load(MODEL_PATH)
        if META_PATH.exists():
            meta = json.loads(META_PATH.read_text(encoding="utf-8"))
            self._intent_to_category = meta.get("intent_to_category", {})

    @property
    def is_ready(self) -> bool:
        return self._pipeline is not None

    def predict(self, utterance: str) -> IntentPrediction | None:
        if not self._pipeline or not utterance.strip():
            return None
        probs = self._pipeline.predict_proba([utterance])[0]
        best_idx = int(probs.argmax())
        intent = str(self._pipeline.classes_[best_idx])
        confidence = float(probs[best_idx])
        category = self._intent_to_category.get(intent, "GENERAL")
        return IntentPrediction(intent=intent, category=category, confidence=confidence)
