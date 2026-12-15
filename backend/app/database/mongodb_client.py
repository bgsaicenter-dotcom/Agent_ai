"""Asynchronous MongoDB client (PyMongo AsyncMongoClient) for AI document collections."""
from __future__ import annotations

import time
from typing import Any
from app.config.settings import get_settings

MONGODB_COLLECTIONS = (
    "conversations",
    "messages",
    "conversation_memory",
    "knowledge_documents",
    "knowledge_datasets",
    "realtime_intents",
    "response_templates",
    "agent_configs",
    "mcp_connectors",
    "mcp_tools",
    "call_history",
    "call_transcripts",
    "call_summaries",
    "callback_requests",
    "activity_logs",
    "model_configs",
)


class MongoDBService:
    """Backend-only asynchronous MongoDB service."""

    def __init__(self) -> None:
        self._client: Any | None = None

    @property
    def is_configured(self) -> bool:
        return bool(get_settings().mongodb_uri)

    def _get_client(self) -> Any:
        if self._client is not None:
            return self._client
        settings = get_settings()
        if not settings.mongodb_uri:
            raise RuntimeError("MONGODB_URI is not configured.")
        from pymongo import AsyncMongoClient

        self._client = AsyncMongoClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
        return self._client

    def get_db(self) -> Any:
        settings = get_settings()
        return self._get_client()[settings.mongodb_db_name]

    async def ensure_indexes(self) -> None:
        if not self.is_configured:
            return
        db = self.get_db()
        await db["conversations"].create_index([("user_id", 1), ("updated_at", -1)])
        await db["messages"].create_index([("conversation_id", 1), ("created_at", 1)])
        await db["realtime_intents"].create_index([("intent_id", 1), ("dataset_name", 1)], unique=True)
        await db["knowledge_documents"].create_index([("user_id", 1), ("created_at", -1)])
        await db["call_history"].create_index([("user_id", 1), ("started_at", -1)])
        await db["activity_logs"].create_index([("user_id", 1), ("created_at", -1)])

    async def check_health(self) -> dict:
        if not self.is_configured:
            return {
                "provider": "mongodb",
                "configured": False,
                "connected": False,
                "latencyMs": None,
                "error": "MONGODB_URI not configured.",
            }

        start = time.perf_counter()
        try:
            client = self._get_client()
            await client.admin.command("ping")
            latency_ms = round((time.perf_counter() - start) * 1000, 1)
            return {
                "provider": "mongodb",
                "configured": True,
                "connected": True,
                "latencyMs": latency_ms,
                "error": None,
            }
        except Exception as exc:
            return {
                "provider": "mongodb",
                "configured": True,
                "connected": False,
                "latencyMs": None,
                "error": str(exc),
            }


mongodb_service = MongoDBService()
