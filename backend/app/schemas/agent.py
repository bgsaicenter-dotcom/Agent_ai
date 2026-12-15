from pydantic import BaseModel, Field


class AgentMemorySchema(BaseModel):
    enabled: bool = True
    scope: str = "session"
    max_context_tokens: int = Field(default=8192, ge=512, le=128000)


class AgentPermissionsSchema(BaseModel):
    can_execute_external_tools: bool = True
    can_modify_records: bool = False
    can_delete_resources: bool = False
    require_human_approval: bool = True


class AgentCreateSchema(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = ""
    category: str
    model: str
    system_instructions: str = ""
    assigned_mcp_tools: list[str] = []
    memory: AgentMemorySchema = AgentMemorySchema()
    permissions: AgentPermissionsSchema = AgentPermissionsSchema()
    max_execution_steps: int = Field(default=10, ge=1, le=100)
    timeout_seconds: int = Field(default=45, ge=5, le=600)
    max_retries: int = Field(default=2, ge=0, le=10)
    enabled: bool = True
