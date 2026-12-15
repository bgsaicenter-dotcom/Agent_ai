from datetime import datetime, timezone
from fastapi import APIRouter
from app.config.settings import get_settings
from app.database.mongodb_client import mongodb_service
from app.database.supabase_client import supabase_service
from app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        environment=settings.app_env,
        database_configured=bool(settings.database_url or settings.supabase_url or settings.mongodb_uri),
        redis_configured=bool(settings.redis_url),
        timestamp=datetime.now(timezone.utc),
    )


@router.get("/health/databases")
async def database_health_check() -> dict:
    """Real connection health checks for Supabase (PostgreSQL) and MongoDB."""
    supabase_status = await supabase_service.check_health()
    mongodb_status = await mongodb_service.check_health()
    return {
        "supabase": supabase_status,
        "mongodb": mongodb_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
