import uuid
from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.auth.dependencies import SESSION_COOKIE_NAME, get_optional_user
from app.auth.jwt import create_access_token
from app.auth.passwords import hash_password, verify_password
from app.config.settings import get_settings
from app.database.session import get_db
from app.models.entities import UserModel

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    displayName: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    phoneNumber: str | None = Field(default=None, max_length=32)


class NotificationContactUpdateRequest(BaseModel):
    phoneNumber: str | None = Field(default=None, max_length=32)


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=8, max_length=128)


def _set_session_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.app_env == "production",
        max_age=settings.jwt_expire_minutes * 60,
        path="/",
    )


@router.get("/session")
def get_session(
    current: dict | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> dict:
    if not current:
        return {"authenticated": False, "user": None}
    user = db.query(UserModel).filter(UserModel.id == current["user_id"]).first()
    if not user or not user.is_active:
        return {"authenticated": False, "user": None}
    return {
        "authenticated": True,
        "user": {
            "id": user.id,
            "displayName": user.display_name,
            "email": user.email,
            "phoneNumber": user.phone_number,
        },
    }


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> dict:
    email = payload.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=400, detail="Enter a valid email address.")
    existing = db.query(UserModel).filter(UserModel.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    clean_phone = (payload.phoneNumber or "").strip()
    user = UserModel(
        id=f"usr_{uuid.uuid4().hex[:12]}",
        display_name=payload.displayName.strip(),
        email=email,
        phone_number=clean_phone or None,
        password_hash=hash_password(payload.password),
        role="user",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    _set_session_cookie(response, token)
    return {
        "authenticated": True,
        "user": {
            "id": user.id,
            "displayName": user.display_name,
            "email": user.email,
            "phoneNumber": user.phone_number,
        },
    }


@router.post("/login")
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> dict:
    email = payload.email.strip().lower()
    user = db.query(UserModel).filter(UserModel.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled.")

    token = create_access_token(user.id)
    _set_session_cookie(response, token)
    return {
        "authenticated": True,
        "user": {
            "id": user.id,
            "displayName": user.display_name,
            "email": user.email,
            "phoneNumber": user.phone_number,
        },
    }


@router.patch("/notification-contact")
def update_notification_contact(
    payload: NotificationContactUpdateRequest,
    user: UserModel = Depends(require_current_user),
    db: Session = Depends(get_db),
):
    clean_phone = (payload.phoneNumber or "").strip()
    user.phone_number = clean_phone or None
    db.add(user)
    db.commit()
    db.refresh(user)
    return {
        "updated": True,
        "user": {
            "id": user.id,
            "displayName": user.display_name,
            "email": user.email,
            "phoneNumber": user.phone_number,
        },
    }


@router.post("/logout")
def logout(response: Response) -> dict:
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"success": True}


@router.get("/oauth/{provider}")
def oauth_start(provider: str) -> dict:
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail=f"OAuth provider '{provider}' requires client credentials in backend .env.",
    )
