#!/usr/bin/env python3
"""SG-385 Asset-kind backfill: insert the missing `asset_kind` rows.

Insert-only: for every `asset` row with no `asset_kind` row, insert one via
`refresh_asset_kind` (today's rule exactly — accepted classification wins,
else `asset_type`; module from `MODULE_FOR_KIND`). **Dry run by default**:
prints the counts by module and kind it would insert and writes nothing.
`--apply` inserts only the missing rows; it never updates an existing
`asset_kind` row and never writes `asset` or `assertion` (idempotent: a
second `--apply` inserts 0).

Safety: any `--db` under `/data` (or relative `data/`) or named
`storagegenie.db` outside an `output/` path is refused with exit 2 BEFORE
opening, unless `--allow-live` is passed. `--allow-live` is owner-word only:
the live backfill runs once, after a fresh backup, as its own approved slice
(`--print-production-command` prints that exact command).

The **live** backfill is owned by the owner's word; this slice proves the
script on scratch copies only. The exact production command, for that word,
is printed by `--print-production-command` and also on every run:

    docker exec storagegenie-backend-1 python /app/scripts/backfill_asset_kind.py \
        --db /data/db/storagegenie.db --apply --allow-live
"""

from __future__ import annotations

import argparse
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

PRODUCTION_COMMAND = (
    "docker exec storagegenie-backend-1 python /app/scripts/backfill_asset_kind.py "
    "--db /data/db/storagegenie.db --apply --allow-live"
)


def log(message: str) -> None:
    print(message, flush=True)


def refusal(db_text: str) -> str | None:
    """Why `--db` must not be opened, or None when it may. No filesystem touch."""
    norm = db_text.replace("\\", "/")
    hay = "/" + norm.lstrip("/")
    first = norm.lstrip("/").split("/", 1)[0]
    if norm == "/data" or norm.startswith("/data/") or first == "data":
        return f"refusing live path under /data: {db_text}"
    if norm.rsplit("/", 1)[-1] == "storagegenie.db" and "/output/" not in hay:
        return f"refusing storagegenie.db outside output/: {db_text}"
    return None


def plan_missing(db_path: Path) -> tuple[list[str], Counter, Counter]:
    """`(missing_asset_ids, counts_by_module, counts_by_kind)` if applied now."""
    from app.models.asset import Asset
    from app.models.asset_kind import AssetKind
    from app.models.assertion import Assertion
    from app.services.asset_kind import MODULE_FOR_KIND
    from app.services.effective_kind import kind_and_winner

    engine = create_engine(f"sqlite:///{db_path}")
    try:
        session = sessionmaker(bind=engine)()
        try:
            have = {row[0] for row in session.query(AssetKind.asset_id).all()}
            missing = [
                row[0]
                for row in session.query(Asset.id).order_by(Asset.id).all()
                if row[0] not in have
            ]
            by_module: Counter = Counter()
            by_kind: Counter = Counter()
            for asset_id in missing:
                asset = session.query(Asset).filter_by(id=asset_id).one()
                rows = session.query(Assertion).filter_by(asset_id=asset_id).all()
                kind, _winner = kind_and_winner(rows, asset.asset_type)
                by_module[str(MODULE_FOR_KIND.get(kind))] += 1
                by_kind[kind] += 1
            return missing, by_module, by_kind
        finally:
            session.close()
    finally:
        engine.dispose()


def apply_missing(db_path: Path) -> int:
    """Insert one `asset_kind` row per asset missing it; return rows inserted."""
    from app.models.asset import Asset
    from app.models.asset_kind import AssetKind
    from app.services.asset_kind import refresh_asset_kind

    engine = create_engine(f"sqlite:///{db_path}")
    try:
        session = sessionmaker(bind=engine)()
        try:
            have = {row[0] for row in session.query(AssetKind.asset_id).all()}
            missing = [
                row[0]
                for row in session.query(Asset.id).order_by(Asset.id).all()
                if row[0] not in have
            ]
            for asset_id in missing:
                asset = session.query(Asset).filter_by(id=asset_id).one()
                refresh_asset_kind(session, asset)
            session.commit()
            return len(missing)
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()
    finally:
        engine.dispose()


def run(db_path: Path, apply: bool) -> int:
    if not db_path.exists():
        log(f"STOP: database not found: {db_path}")
        return 2
    log(f"db={db_path}")
    missing, by_module, by_kind = plan_missing(db_path)
    log(f"missing asset_kind rows={len(missing)}")
    log(f"counts by module={dict(sorted(by_module.items()))}")
    log(f"counts by kind={dict(sorted(by_kind.items()))}")
    if apply:
        inserted = apply_missing(db_path)
        log(f"APPLIED inserted={inserted}")
    else:
        log(f"DRY-RUN would insert {len(missing)}")
        log("dry-run: nothing written (pass --apply to write)")
    log(f"production command (owner word required): {PRODUCTION_COMMAND}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=False, default=None, type=Path)
    parser.add_argument("--apply", action="store_true", help="insert the missing rows")
    parser.add_argument(
        "--allow-live",
        action="store_true",
        help="owner word only: permit a live --db refused by default",
    )
    parser.add_argument(
        "--print-production-command",
        action="store_true",
        help="print the owner-word production command and exit",
    )
    args = parser.parse_args(argv)
    if args.print_production_command:
        log(PRODUCTION_COMMAND)
        return 0
    if args.db is None:
        log("STOP: --db is required")
        return 2
    if not args.allow_live:
        blocked = refusal(str(args.db))
        if blocked is not None:
            log(f"STOP: {blocked}")
            return 2
    return run(args.db, args.apply)


if __name__ == "__main__":
    sys.exit(main())
