"""Speech-to-Text, Text-to-Speech, and streaming audio service interfaces."""


class SpeechToTextService:
    async def transcribe(self, audio_bytes: bytes, language: str = "en-US") -> str:
        _ = (audio_bytes, language)
        return ""
