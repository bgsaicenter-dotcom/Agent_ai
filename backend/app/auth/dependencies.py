from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.auth.jwt import decode_access_token

SESSION_COOKIE_NAME = "aether_session"
bearer_scheme = HTTPBearer(auto_error=False)


def _extract_token(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None,
) -> str | None:
    if credentials and credentials.credentials:
        return credentials.credentials
    return request.cookies.get(SESSION_COOKIE_NAME)


def get_optional_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict | None:
    """Decode JWT from Bearer header or httpOnly session cookie if present."""
    token = _extract_token(request, credentials)
    if not token:
        return None
    payload = decode_access_token(token)
    if payload is None or "sub" not in payload:
        return None
    return {"user_id": payload["sub"], "role": payload.get("role", "user")}


def get_current_user(
    user: dict | None = Depends(get_optional_user),
) -> dict:
    """Require an authenticated user via Bearer token or httpOnly cookie."""
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided or are invalid.",
        )
    return user


def require_role(required_role: str):
    """Role-based authorization dependency."""

    def _checker(user: dict = Depends(get_current_user)) -> dict:
        if user.get("role") != required_role and user.get("role") != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{required_role}' is required for this operation.",
            )
        return user

    return _checker
