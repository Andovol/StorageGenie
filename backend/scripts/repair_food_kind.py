#!/usr/bin/env python3
"""SG-394 G4: repair old food items whose kind stayed a raw sub-kind (D65/F4).

For every `asset` whose `asset_type` is exactly `dairy` or `meat`, whose
`asset_kind.source_assertion_id` IS NULL (no accepted classification), and
that has no `accepted` `asset_type` assertion (an accepted one is the owner's
confirmed kind: skipped, counted as `skipped_owner_confirmed`):

1. every `proposed` `asset_type` assertion of that item -> `superseded`;
2. one new assertion (`field_path="asset_type"`, value `"food_beverages"`,
   `source_type="repair:d65"`, `review_state="proposed"`);
3. `asset.asset_type = "food_beverages"` (no hand bump of `version`/`updated_at`);
4. one audit event (`actor="repair-d65"`, `action="asset.kind_repair"`);
5. `refresh_asset_kind` (the row reads `food_beverages`/`pantry`, source NULL).

**Dry run by default**: prints the counts it would repair and writes nothing.
`--apply` repairs in ONE transaction for the whole run (any error rolls
everything back). Idempotent: a second `--apply` repairs 0. Never calls
`update_asset`/`upsert_assertion` (those would record the repair as the
owner's `source_type="user"` choice).

Safety: any `--db` under `/data` (or relative `data/`) or named
`storagegenie.db` outside an `output/` path is refused with exit 2 BEFORE
opening, unless `--allow-live` is passed. `--allow-live` is owner-word only:
the live repair runs once, after a fresh backup, as its own approved slice
(SG-396). The exact production command, for that word, is printed by
`--print-production-command` and also on every run:

    docker exec storagegenie-backend-1 python /app/scripts/repair_food_kind.py \
        --db /data/db/storagegenie.db --apply --allow-live
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.services.asset_kind import refresh_asset_kind  # noqa: E402

PRODUCTION_COMMAND = (
    "docker exec storagegenie-backend-1 python /app/scripts/repair_food_kind.py "
    "--db /data/db/storagegenie.db --apply --allow-live"
)

REPAIR_SOURCE = "repair:d65"
REPAIR_ACTOR = "repair-d65"
REPAIR_ACTION = "asset.kind_repair"
TARGET_TYPES = ("dairy", "meat")
NEW_KIND = "food_beverages"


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


def select(session):  # type: ignore[no-untyped-def]
    """`(selected_ids, skipped_owner_confirmed, by_old_type)` under the rules above."""
    from app.models.asset import Asset
    from app.models.asset_kind import AssetKind
    from app.models.assertion import Assertion

    selected: list[str] = []
    skipped_owner_confirmed = 0
    by_old: Counter = Counter()
    candidates = (
        session.query(Asset)
        .filter(Asset.asset_type.in_(TARGET_TYPES))
        .order_by(Asset.id)
        .all()
    )
    for asset in candidates:
        kind_row = session.query(AssetKind).filter_by(asset_id=asset.id).one_or_none()
        if kind_row is not None and kind_row.source_assertion_id is not None:
            continue
        accepted = (
            session.query(Assertion)
            .filter_by(asset_id=asset.id, field_path="asset_type", review_state="accepted")
            .first()
        )
        if accepted is not None:
            skipped_owner_confirmed += 1
            continue
        selected.append(asset.id)
        by_old[str(asset.asset_type)] += 1
    return selected, skipped_owner_confirmed, by_old


def plan(db_path: Path) -> tuple[list[str], int, Counter]:
    """Dry-run selection without writing (a fresh session, closed on return)."""
    engine = create_engine(f"sqlite:///{db_path}")
    try:
        session = sessionmaker(bind=engine)()
        try:
            return select(session)
        finally:
            session.close()
    finally:
        engine.dispose()


def apply_repairs(db_path: Path) -> int:
    """Repair every selected item in ONE transaction; return items repaired."""
    from app.models.assertion import Assertion
    from app.services import audit_service

    from app.models.asset import Asset

    engine = create_engine(f"sqlite:///{db_path}")
    try:
        session = sessionmaker(bind=engine)()
        try:
            selected, _skipped, _by_old = select(session)
            for asset_id in selected:
                asset = session.query(Asset).filter_by(id=asset_id).one()
                old = str(asset.asset_type)
                for row in (
                    session.query(Assertion)
                    .filter_by(
                        asset_id=asset.id, field_path="asset_type", review_state="proposed"
                    )
                    .all()
                ):
                    row.review_state = "superseded"
                new = Assertion(
                    asset_id=asset.id,
                    field_path="asset_type",
                    value_json=json.dumps(NEW_KIND, ensure_ascii=False),
                    source_type=REPAIR_SOURCE,
                    review_state="proposed",
                    confidence=None,
                    source_evidence_ids=None,
                    model_json=None,
                )
                session.add(new)
                session.flush()
                asset.asset_type = NEW_KIND
                audit_service.record(
                    session,
                    actor=REPAIR_ACTOR,
                    action=REPAIR_ACTION,
                    entity_type="asset",
                    entity_id=asset.id,
                    before={"asset_type": old},
                    after={"asset_type": NEW_KIND, "assertion_id": new.id},
                    household_id=asset.household_id,
                )
                refresh_asset_kind(session, asset)
            session.commit()
            return len(selected)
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
    selected, skipped, by_old = plan(db_path)
    log(f"selected={len(selected)} skipped_owner_confirmed={skipped}")
    log(f"by old asset_type={dict(sorted(by_old.items()))}")
    if apply:
        repaired = apply_repairs(db_path)
        log(f"APPLIED repaired={repaired}")
    else:
        log(f"DRY-RUN would repair {len(selected)}")
        log("dry-run: nothing written (pass --apply to write)")
    log(f"production command (owner word required): {PRODUCTION_COMMAND}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=False, default=None, type=Path)
    parser.add_argument("--apply", action="store_true", help="repair the selected rows")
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
