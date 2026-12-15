"""Safe, idempotent migration of approved JSON intent datasets into MongoDB.

Usage:
    python backend/scripts/migrate_datasets_to_mongodb.py --dry-run
    python backend/scripts/migrate_datasets_to_mongodb.py --backup
"""
from __future__ import annotations

import argparse
import asyncio
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.database.mongodb_client import mongodb_service

DATASET_FILES = [
    ("aether_realtime_intents_v3", BACKEND_DIR.parent / "frontend" / "public" / "data" / "aether_realtime_intents_v3.json"),
    ("aether_call_intents", BACKEND_DIR.parent / "frontend" / "public" / "data" / "aether_call_intents.json"),
]


async def run_migration(dry_run: bool, create_backup: bool) -> dict:
    report: dict = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "dryRun": dry_run,
        "datasets": [],
    }

    if create_backup:
        backup_dir = BACKEND_DIR / "backups" / datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        backup_dir.mkdir(parents=True, exist_ok=True)
        for _, path in DATASET_FILES:
            if path.exists():
                shutil.copy2(path, backup_dir / path.name)
        report["backupDir"] = str(backup_dir)

    for dataset_name, path in DATASET_FILES:
        if not path.exists():
            report["datasets"].append({"name": dataset_name, "status": "missing", "count": 0})
            continue
        payload = json.loads(path.read_text(encoding="utf-8"))
        intents = payload.get("intents", [])
        report["datasets"].append(
            {
                "name": dataset_name,
                "version": payload.get("version"),
                "count": len(intents),
                "status": "ready" if dry_run else "migrated",
            }
        )

        if not dry_run:
            if not mongodb_service.is_configured:
                raise RuntimeError("MONGODB_URI must be configured to run live migration.")
            await mongodb_service.ensure_indexes()
            db = mongodb_service.get_db()
            col = db["realtime_intents"]
            for item in intents:
                await col.update_one(
                    {"intent_id": item["id"], "dataset_name": dataset_name},
                    {
                        "$set": {
                            "intent_id": item["id"],
                            "dataset_name": dataset_name,
                            "version": payload.get("version", 3),
                            "category": item.get("category", "basic_knowledge"),
                            "handler": item.get("handler", "static_response"),
                            "topic": item.get("topic"),
                            "utterances": item.get("utterances", []),
                            "responses": item.get("responses", []),
                            "updated_at": datetime.now(timezone.utc),
                        }
                    },
                    upsert=True,
                )

    print(json.dumps(report, indent=2))
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Inspect and report without writing.")
    parser.add_argument("--backup", action="store_true", help="Create timestamped JSON backup.")
    args = parser.parse_args()
    asyncio.run(run_migration(dry_run=args.dry_run, create_backup=args.backup))


if __name__ == "__main__":
    main()
