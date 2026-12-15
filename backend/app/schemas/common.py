from datetime import datetime
from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    environment: str
    database_configured: bool
    redis_configured: bool
    timestamp: datetime


class MessageResponse(BaseModel):
    message: str
