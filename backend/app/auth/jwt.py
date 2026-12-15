import secrets
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from app.config.settings import get_settings

_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(32)


def _resolve_jwt_secret() -> str:
    settings = get_settings()
    if settings.jwt_secret:
        return settings.jwt_secret
    if settings.app_env == "production":
        raise RuntimeError("JWT_SECRET must be configured in production.")
    return _EPHEMERAL_DEV_SECRET


def create_access_token(
    subject: str, role: str = "user", expires_delta: timedelta | None = None
) -> str:
    settings = get_settings()
    secret = _resolve_jwt_secret()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.jwt_expire_minutes)
    )
    payload = {"sub": subject, "role": role, "exp": expire}
    return jwt.encode(payload, secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict | None:
    settings = get_settings()
    secret = _resolve_jwt_secret()
    try:
        return jwt.decode(token, secret, algorithms=[settings.jwt_algorithm])
    except JWTError:
        return None
