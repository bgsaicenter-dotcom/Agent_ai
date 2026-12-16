from functools import lru_cache
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized backend configuration loaded exclusively from environment variables."""

    app_env: str = Field(default="development", alias="APP_ENV")
    port: int = Field(default=8000, alias="PORT")
    api_v1_prefix: str = "/api/v1"

    # Database & Cache
    database_url: str = Field(default="", alias="DATABASE_URL")
    redis_url: str = Field(default="", alias="REDIS_URL")
    supabase_url: str = Field(default="", alias="SUPABASE_URL")
    supabase_anon_key: str = Field(default="", alias="SUPABASE_ANON_KEY")
    supabase_service_role_key: str = Field(default="", alias="SUPABASE_SERVICE_ROLE_KEY")
    mongodb_uri: str = Field(default="", alias="MONGODB_URI")
    mongodb_db_name: str = Field(default="aether_ai", alias="MONGODB_DB_NAME")

    # Security & JWT
    jwt_secret: str = Field(default="", alias="JWT_SECRET")
    jwt_algorithm: str = Field(default="HS256", alias="JWT_ALGORITHM")
    jwt_expire_minutes: int = 60

    # LLM Providers (Backend-only)
    local_llm_base_url: str = Field(default="", alias="LOCAL_LLM_BASE_URL")
    local_llm_model: str = Field(default="", alias="LOCAL_LLM_MODEL")
    assistant_system_instruction: str = Field(
        default=(
            "You are Aether, a professional, friendly, concise, and intelligent voice AI assistant. "
            "Respond naturally in the user's language, use conversation context for follow-ups, "
            "and never fabricate completed external actions or unsupported facts."
        ),
        alias="ASSISTANT_SYSTEM_INSTRUCTION",
    )
    openai_api_key: str = Field(default="", alias="OPENAI_API_KEY")
    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    anthropic_api_key: str = Field(default="", alias="ANTHROPIC_API_KEY")

    # Speech & Realtime Transport
    stt_api_key: str = Field(default="", alias="STT_API_KEY")
    deepgram_api_key: str = Field(default="", alias="DEEPGRAM_API_KEY")
    tts_api_key: str = Field(default="", alias="TTS_API_KEY")
    elevenlabs_api_key: str = Field(default="", alias="ELEVENLABS_API_KEY")
    zonos_repo_url: str = Field(default="", alias="ZONOS_REPO_URL")
    zonos_model_id: str = Field(default="", alias="ZONOS_MODEL_ID")
    zonos_device: str = Field(default="auto", alias="ZONOS_DEVICE")
    livekit_url: str = Field(default="", alias="LIVEKIT_URL")
    livekit_api_key: str = Field(default="", alias="LIVEKIT_API_KEY")
    livekit_api_secret: str = Field(default="", alias="LIVEKIT_API_SECRET")
    langsmith_api_key: str = Field(default="", alias="LANGSMITH_API_KEY")

    # MCP Host
    mcp_server_url: str = Field(default="", alias="MCP_SERVER_URL")
    mcp_auth_token: str = Field(default="", alias="MCP_AUTH_TOKEN")

    # n8n Caller Automation (Backend-only)
    n8n_caller_webhook_url: str = Field(default="", alias="N8N_CALLER_WEBHOOK_URL")
    n8n_webhook_secret: str = Field(default="", alias="N8N_WEBHOOK_SECRET")

    # Email / SMTP Notifications (Backend-only)
    smtp_host: str = Field(default="", alias="SMTP_HOST")
    smtp_port: int = Field(default=587, alias="SMTP_PORT")
    smtp_user: str = Field(default="", alias="SMTP_USER")
    smtp_password: str = Field(default="", alias="SMTP_PASSWORD")
    smtp_from: str = Field(default="", alias="SMTP_FROM")

    # Cloud / Storage
    aws_region: str = Field(default="", alias="AWS_REGION")
    aws_s3_bucket: str = Field(default="", alias="AWS_S3_BUCKET")

    # CORS
    cors_allowed_origins: str = Field(
        default="http://localhost:5173", alias="CORS_ALLOWED_ORIGINS"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_allowed_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
