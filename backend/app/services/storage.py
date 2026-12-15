import os
import re
import uuid
from pathlib import Path
from app.config.settings import get_settings

_SAFE_NAME_RE = re.compile(r"[^a-zA-Z0-9._-]+")
_LOCAL_STORAGE_ROOT = Path(__file__).resolve().parents[2] / "storage" / "uploads"


def sanitize_filename(filename: str) -> str:
    cleaned = _SAFE_NAME_RE.sub("_", Path(filename).name).strip("._")
    return cleaned or f"document_{uuid.uuid4().hex[:8]}"


def store_document_bytes(user_id: str, filename: str, content: bytes) -> str:
    """Persist uploaded document bytes to AWS S3 when configured, or local sandboxed storage."""
    settings = get_settings()
    safe_name = sanitize_filename(filename)
    key = f"knowledge/{user_id}/{uuid.uuid4().hex[:12]}_{safe_name}"

    if settings.aws_s3_bucket and settings.aws_region:
        try:
            import boto3  # type: ignore[import-not-found]

            s3 = boto3.client("s3", region_name=settings.aws_region)
            s3.put_object(Bucket=settings.aws_s3_bucket, Key=key, Body=content)
            return f"s3://{settings.aws_s3_bucket}/{key}"
        except Exception:
            # Fall back to local storage if boto3 is unavailable in dev
            pass

    target_dir = _LOCAL_STORAGE_ROOT / user_id
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / f"{uuid.uuid4().hex[:12]}_{safe_name}"
    target_path.write_bytes(content)
    return str(target_path)


def delete_stored_document(storage_key: str) -> None:
    if not storage_key or storage_key.startswith("s3://"):
        return
    try:
        path = Path(storage_key).resolve()
        if _LOCAL_STORAGE_ROOT.resolve() in path.parents and path.exists():
            os.remove(path)
    except OSError:
        pass
