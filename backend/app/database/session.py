from collections.abc import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from app.config.settings import get_settings
from app.database.base import Base

settings = get_settings()


def _resolve_database_url() -> str:
    if settings.database_url:
        return settings.database_url
    if settings.app_env == "production":
        raise RuntimeError("DATABASE_URL must be configured in production.")
    return "sqlite:///./aether_dev.db"


_db_url = _resolve_database_url()
_connect_args = {"check_same_thread": False} if _db_url.startswith("sqlite") else {}

_engine = create_engine(_db_url, pool_pre_ping=True, connect_args=_connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)


def init_db() -> None:
    """Create missing database tables safely without dropping existing records."""
    import app.models.entities  # noqa: F401

    Base.metadata.create_all(bind=_engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
