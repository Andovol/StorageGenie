"""SG-394 G4: the repair script heals old dairy/meat kinds on scratch only (D65/F4).

R1 dry run prints `selected=3 skipped_owner_confirmed=1` and writes nothing;
R2 `--apply` repairs the 3 selected items (kind `food_beverages`/`pantry`,
one `repair:d65` proposed assertion each, audit actor `repair-d65`) and leaves
every other `asset`/`assertion`/`asset_kind` row byte-identical; R3 repairs 0;
R4 refuses live paths before opening; R5 rolls everything back on a mid-run
failure. The live repair is SG-396, the owner's — never run here.
"""

from __future__ import annotations

import hashlib
import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base
from app.models import Household
from app.models.assertion import Assertion
from app.models.asset import Asset
from app.models.asset_kind import AssetKind
from app.models.audit_event import AuditEvent
from app.plugins.expiry_tracker import CLASSIFICATION_FIELD

BACKEND_DIR = Path(__file__).resolve().parent.parent
SCRIPT = BACKEND_DIR / "scripts" / "repair_food_kind.py"
TABLES = ("household", "asset", "assertion", "asset_kind", "audit_event")


def _script_module():  # type: ignore[no-untyped-def]
    spec = importlib.util.spec_from_file_location("repair_food_kind", SCRIPT)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules["repair_food_kind"] = module
    spec.loader.exec_module(module)
    return module


def _seed() -> tuple[Session, sessionmaker, str, list[str]]:
    """Scratch DB with 7 items; returns (session, factory, household_id, repaired_ids)."""
    from app.services.asset_kind import refresh_asset_kind  # noqa: PLC0415

    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-394 Repair Household")
    session.add(household)
    session.flush()
    household_id = household.id

    def asset(asset_type: str, display_name: str) -> Asset:
        row = Asset(
            household_id=household_id,
            display_name=display_name,
            asset_type=asset_type,
            status="ACTIVE",
        )
        session.add(row)
        session.flush()
        return row

    def proposed(item: Asset, kind: str, source: str = "extraction") -> Assertion:
        row = Assertion(
            asset_id=item.id,
            field_path="asset_type",
            value_json=json.dumps(kind),
            source_type=source,
            review_state="proposed",
            confidence=0.9,
        )
        session.add(row)
        session.flush()
        return row

    # The 3 repaired items: raw dairy/meat, only a proposed asset_type row.
    repaired = [asset("dairy", "repair-a"), asset("dairy", "repair-b"), asset("meat", "repair-c")]
    for item in repaired:
        proposed(item, str(item.asset_type))
    # Accepted classification: not selected (source_assertion_id set).
    classified = asset("dairy", "repair-classified")
    proposed(classified, "dairy")
    accepted_classification = Assertion(
        asset_id=classified.id,
        field_path=CLASSIFICATION_FIELD,
        value_json=json.dumps({"category": "food_beverages"}),
        source_type="user",
        review_state="accepted",
    )
    session.add(accepted_classification)
    session.flush()
    # Owner-confirmed kind: an accepted asset_type row -> skipped, counted.
    confirmed = asset("meat", "repair-confirmed")
    session.add(
        Assertion(
            asset_id=confirmed.id,
            field_path="asset_type",
            value_json=json.dumps("meat"),
            source_type="user",
            review_state="accepted",
        )
    )
    session.flush()
    # Untouched kinds.
    beverage = asset("beverage", "repair-beverage")
    proposed(beverage, "beverage")
    already = asset("food_beverages", "repair-already")
    proposed(already, "food_beverages")
    for item in (classified, confirmed, beverage, already):
        session.flush()
    for item in session.query(Asset).all():
        refresh_asset_kind(session, item)
    session.commit()
    repaired_ids = [str(item.id) for item in repaired]
    return session, factory, household_id, repaired_ids


def _dump(session: Session, table: str, order: str) -> list[dict[str, str]]:
    result = session.execute(text(f"SELECT * FROM {table} ORDER BY {order}"))
    cols = list(result.keys())
    return [dict(zip(cols, [str(value) for value in row])) for row in result.fetchall()]


def _checksum(session: Session) -> str:
    payload = {table: _dump(session, table, "rowid") for table in TABLES}
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


def _checksum_excluding(session: Session, exclude: list[str]) -> str:
    excluded = set(exclude)
    assets = [r for r in _dump(session, "asset", "id") if r["id"] not in excluded]
    assertions = [
        r for r in _dump(session, "assertion", "id") if r["asset_id"] not in excluded
    ]
    kinds = [
        r for r in _dump(session, "asset_kind", "asset_id") if r["asset_id"] not in excluded
    ]
    payload = {"asset": assets, "assertion": assertions, "asset_kind": kinds}
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


def _env(db_path: Path) -> dict[str, str]:
    env = dict(os.environ)
    env["DATABASE_URL"] = f"sqlite:///{db_path}"
    storage = db_path.parent / "storage"
    storage.mkdir(parents=True, exist_ok=True)
    env["STORAGE_ROOT"] = str(storage)
    return env


def _persist(seed_session: Session, db_path: Path) -> sessionmaker:
    """Copy the seeded in-memory DB to a scratch file DB the script can open."""
    engine = create_engine(f"sqlite:///{db_path}")
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    target: Session = factory()
    try:
        for model in (Household, Asset, Assertion, AssetKind, AuditEvent):
            cols = [c.key for c in model.__table__.columns]
            for row in seed_session.query(model).all():
                target.add(model(**{c: getattr(row, c) for c in cols}))
        target.commit()
    finally:
        target.close()
    return factory


def test_r1_dry_run_counts_and_writes_nothing(tmp_path: Path) -> None:
    assert SCRIPT.exists(), "repair script missing (G4 not yet)"
    session, _factory, _household_id, _repaired = _seed()
    try:
        db_path = tmp_path / "repair-r1.db"
        factory = _persist(session, db_path)
        with factory() as probe:
            before = _checksum(probe)
        dry = subprocess.run(
            [sys.executable, "scripts/repair_food_kind.py", "--db", str(db_path)],
            cwd=BACKEND_DIR,
            env=_env(db_path),
            capture_output=True,
            text=True,
            timeout=120,
        )
        assert dry.returncode == 0, dry.stderr[-3000:]
        assert "selected=3 skipped_owner_confirmed=1" in dry.stdout, dry.stdout
        with factory() as after_session:
            assert _checksum(after_session) == before, "dry run must write nothing"
    finally:
        session.close()


def test_r2_apply_repairs_three_and_leaves_the_rest(tmp_path: Path) -> None:
    session, _factory, _household_id, repaired_ids = _seed()
    try:
        db_path = tmp_path / "repair-r2.db"
        factory = _persist(session, db_path)
        probe: Session = factory()
        try:
            before_excluding = _checksum_excluding(probe, repaired_ids)
            audit_before = probe.query(AuditEvent).count()
            classification_before = (
                probe.query(Assertion).filter_by(field_path=CLASSIFICATION_FIELD).count()
            )
        finally:
            probe.close()
        first = subprocess.run(
            [
                sys.executable,
                "scripts/repair_food_kind.py",
                "--db",
                str(db_path),
                "--apply",
            ],
            cwd=BACKEND_DIR,
            env=_env(db_path),
            capture_output=True,
            text=True,
            timeout=120,
        )
        assert first.returncode == 0, first.stderr[-3000:]
        assert "repaired=3" in first.stdout, first.stdout
        check: Session = factory()
        try:
            for asset_id in repaired_ids:
                item = check.get(Asset, asset_id)
                assert item is not None
                assert item.asset_type == "food_beverages"
                assert item.version == 1, "the repair never bumps version by hand"
                kind_row = check.query(AssetKind).filter_by(asset_id=asset_id).one()
                assert kind_row.kind == "food_beverages"
                assert kind_row.module == "pantry"
                assert kind_row.source_assertion_id is None
                live = (
                    check.query(Assertion)
                    .filter_by(asset_id=asset_id, field_path="asset_type")
                    .filter(Assertion.review_state != "superseded")
                    .all()
                )
                assert len(live) == 1, "exactly one non-superseded asset_type row"
                assert live[0].source_type == "repair:d65"
                assert live[0].review_state == "proposed"
                assert json.loads(live[0].value_json) == "food_beverages"
                assert live[0].confidence is None
                assert live[0].source_evidence_ids is None
                assert live[0].model_json is None
                old = (
                    check.query(Assertion)
                    .filter_by(
                        asset_id=asset_id, field_path="asset_type", review_state="superseded"
                    )
                    .all()
                )
                assert len(old) == 1, "the old proposed row is superseded"
            repair_audits = check.query(AuditEvent).filter_by(actor="repair-d65").all()
            assert len(repair_audits) == 3
            for event in repair_audits:
                assert event.action == "asset.kind_repair"
                assert event.entity_type == "asset"
                assert event.entity_id in repaired_ids
                assert json.loads(event.before_json or "{}")["asset_type"] in ("dairy", "meat")
                after = json.loads(event.after_json or "{}")
                assert after["asset_type"] == "food_beverages"
                assert after["assertion_id"]
            assert check.query(AuditEvent).count() == audit_before + 3
            assert (
                check.query(Assertion).filter_by(field_path=CLASSIFICATION_FIELD).count()
                == classification_before
            ), "no classification assertion is added anywhere"
            assert _checksum_excluding(check, repaired_ids) == before_excluding
        finally:
            check.close()
    finally:
        session.close()


def test_r3_second_apply_repairs_zero(tmp_path: Path) -> None:
    session, _factory, _household_id, _repaired = _seed()
    try:
        db_path = tmp_path / "repair-r3.db"
        factory = _persist(session, db_path)
        first = subprocess.run(
            [
                sys.executable,
                "scripts/repair_food_kind.py",
                "--db",
                str(db_path),
                "--apply",
            ],
            cwd=BACKEND_DIR,
            env=_env(db_path),
            capture_output=True,
            text=True,
            timeout=120,
        )
        assert first.returncode == 0, first.stderr[-3000:]
        assert "repaired=3" in first.stdout, first.stdout
        with factory() as probe:
            after_first = _checksum(probe)
        second = subprocess.run(
            [
                sys.executable,
                "scripts/repair_food_kind.py",
                "--db",
                str(db_path),
                "--apply",
            ],
            cwd=BACKEND_DIR,
            env=_env(db_path),
            capture_output=True,
            text=True,
            timeout=120,
        )
        assert second.returncode == 0, second.stderr[-3000:]
        assert "repaired=0" in second.stdout, second.stdout
        with factory() as verify:
            assert _checksum(verify) == after_first, "a no-op apply writes nothing"
    finally:
        session.close()


def test_r4_refuses_live_paths_before_opening() -> None:
    # String-only paths: refusing happens before opening, so nothing is
    # created, listed or read — the live paths are never touched at all.
    assert SCRIPT.exists(), "repair script missing (G4 not yet)"
    env = dict(os.environ)
    for bad in ("/data/db/storagegenie.db", "data/x.db"):
        result = subprocess.run(
            [sys.executable, "scripts/repair_food_kind.py", "--db", bad],
            cwd=BACKEND_DIR,
            env=env,
            capture_output=True,
            text=True,
            timeout=120,
        )
        assert result.returncode == 2, f"{bad} must be refused with exit 2"
        assert "refus" in (result.stdout + result.stderr).lower(), result.stdout + result.stderr


def test_r5_mid_run_failure_rolls_everything_back(tmp_path: Path, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    module = _script_module()
    session, _factory, _household_id, repaired_ids = _seed()
    try:
        db_path = tmp_path / "repair-r5.db"
        factory = _persist(session, db_path)
        real_refresh = module.refresh_asset_kind
        calls = {"n": 0}

        def flaky(sess, asset):  # type: ignore[no-untyped-def]
            calls["n"] += 1
            if calls["n"] == 2:
                raise RuntimeError("SG-394 R5 forced failure")
            return real_refresh(sess, asset)

        monkeypatch.setattr(module, "refresh_asset_kind", flaky)
        with factory() as probe:
            before = _checksum(probe)
        with pytest.raises(RuntimeError, match="SG-394 R5 forced failure"):
            module.apply_repairs(db_path)
        with factory() as after:
            assert _checksum(after) == before, "a failed run rolls everything back"
    finally:
        session.close()
