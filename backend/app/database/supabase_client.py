"""Supabase PostgreSQL relational client and connection health check."""
from __future__ import annotations

import time
import httpx
from app.config.settings import get_settings


class SupabaseService:
    """Backend-only Supabase client wrapper using environment credentials."""

    def __init__(self) -> None:
        self._settings = get_settings()

    @property
    def is_configured(self) -> bool:
        return bool(self._settings.supabase_url and self._settings.supabase_service_role_key)

    async def check_health(self) -> dict:
        if not self.is_configured:
            return {
                "provider": "supabase",
                "configured": False,
                "connected": False,
                "latencyMs": None,
                "error": "SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured.",
            }

        start = time.perf_counter()
        url = f"{self._settings.supabase_url.rstrip('/')}/rest/v1/"
        headers = {
            "apikey": self._settings.supabase_service_role_key,
            "Authorization": f"Bearer {self._settings.supabase_service_role_key}",
        }
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(url, headers=headers)
            latency_ms = round((time.perf_counter() - start) * 1000, 1)
            connected = resp.status_code < 500
            return {
                "provider": "supabase",
                "configured": True,
                "connected": connected,
                "latencyMs": latency_ms,
                "error": None if connected else f"HTTP {resp.status_code}",
            }
        except Exception as exc:
            return {
                "provider": "supabase",
                "configured": True,
                "connected": False,
                "latencyMs": None,
                "error": str(exc),
            }


supabase_service = SupabaseService()
