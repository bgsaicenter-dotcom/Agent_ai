from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.router import api_router
from app.config.settings import get_settings
from app.database.mongodb_client import mongodb_service
from app.database.session import init_db
from app.middleware.security import SecurityHeadersMiddleware
from app.routes import health
from app.websocket.manager import ws_router

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    if mongodb_service.is_configured:
        try:
            await mongodb_service.ensure_indexes()
        except Exception:
            pass
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="Agentic AI Voice Assistant API",
        version="1.0.0",
        docs_url="/docs" if settings.app_env != "production" else None,
        redoc_url=None,
        lifespan=lifespan,
    )

    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Root /health matches frontend VITE_BACKEND_HEALTH_URL
    app.include_router(health.router)
    app.include_router(api_router, prefix=settings.api_v1_prefix)
    app.include_router(ws_router)
    return app


app = create_app()
