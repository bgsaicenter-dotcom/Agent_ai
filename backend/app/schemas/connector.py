from pydantic import BaseModel, Field


class CustomConnectorCreateSchema(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = ""
    transport_type: str = Field(pattern="^(streamable-http|stdio-backend-managed)$")
    server_url: str = ""
    command_hint: str = ""
    auth_method: str = "none"
    credential_ref: str = ""
    timeout_seconds: int = Field(default=30, ge=5, le=300)
    permission_level: str = Field(default="read", pattern="^(read|write|admin)$")
