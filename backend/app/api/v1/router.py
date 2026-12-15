from fastapi import APIRouter
from app.routes import agents, assistant, auth, caller, connectors, health, settings, system, workspace

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(system.router)
api_router.include_router(auth.router)
api_router.include_router(assistant.router)
api_router.include_router(agents.router)
api_router.include_router(caller.router)
api_router.include_router(connectors.router)
api_router.include_router(settings.router)
api_router.include_router(workspace.router)
