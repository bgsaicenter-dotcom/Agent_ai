"""Text-to-Speech synthesis service interface."""
from __future__ import annotations

from dataclasses import dataclass


@dataclass
class TtsSynthesisResult:
    audio_bytes: bytes
    mime_type: str
    provider: str
    status: str


class TextToSpeechService:
    """Modular TTS facade supporting Browser Web Speech and configured backend TTS providers."""

    async def synthesize(
        self,
        text: str,
        voice_id: str = "default",
        language: str = "en-US",
        provider: str = "browser_speech",
    ) -> TtsSynthesisResult:
        _ = (text, voice_id, language)
        return TtsSynthesisResult(
            audio_bytes=b"",
            mime_type="audio/mpeg",
            provider=provider,
            status="not_configured",
        )
