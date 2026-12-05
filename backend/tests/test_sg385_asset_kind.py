"""SG-385 G5 — parity: the `asset_kind` side table stays equal to today's rule.

Every item is built through the app's own paths (create route/service,
`classify_asset` or POST classification, `update_asset`/PATCH, candidate
commit) — never hand-made rows — unless the case cannot be reached that way,
then the reason is named inline:

- (f) a newer PROPOSED classification coexisting with an accepted one cannot
  be reached via `classify_asset` (the write path supersedes the old row);
- (g) two ACCEPTED rows sharing `created_at` cannot be forced via the route
  (server timestamps differ), so both rows are hand-set to one timestamp.

After EVERY write the item's `asset_kind.kind` must equal
`effective_kind_expression()` for that item (read via
`effective_kinds_for_ids`), `module` must equal `MODULE_FOR_KIND.get(kind)`,
and `source_assertion_id` must name the winning accepted classification or
be NULL.
"""

from __future__ import annotations

import datetime
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Household

EXP = "/v1/plugins/expiry-tracker"
CLASS_FIELD = "plugin:expiry-tracker/classification"
ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "backend" / "scripts" / "backfill_asset_kind.py"
VERSIONS_GLOB = ROOT / "backend" / "alembic" / "versions"
BACKEND_DIR = str(ROOT / "backend")


def _require_asset_kind_model():  # type: ignore[no-untyped-def]
    try:
        from app.models.asset_kind import AssetKind  # noqa: PLC0415
    except ImportError:
        assert False, "asset_kind model missing (G1 not yet)"
    return AssetKind


def _require_module_map():  # type: ignore[no-untyped-def]
    try:
        from app.services.asset_kind import MODULE_FOR_KIND  # noqa: PLC0415
    except ImportError:
        assert False, "MODULE_FOR_KIND missing (G2 not yet)"
    return MODULE_FOR_KIND


def _require_refresh():  # type: ignore[no-untyped-def]
    try:
        from app.services.asset_kind import refresh_asset_kind  # noqa: PLC0415
    except ImportError:
        assert False, "refresh_asset_kind missing (G2 not yet)"
    return refresh_asset_kind


@pytest.fixture
def sg385_db(tmp_path, monkeypatch: pytest.MonkeyPatch):  # type: ignore[no-untyped-def]
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg385.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-385 Household")
    session.add(household)
    session.commit()

    def override_get_db():  # type: ignore[no-untyped-def]
        s: Session = factory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield session, household.id, factory
    finally:
        app.dependency_overrides.pop(get_db, None)
        session.close()
        engine.dispose()


def _create(client: TestClient, household_id: str, name: str, asset_type: str = "unknown") -> str:
    r = client.post(
        "/v1/assets",
        params={"household_id": household_id},
        json={"display_name": name, "asset_type": asset_type},
    )
    assert r.status_code == 201, r.text
    return str(r.json()["id"])


def _classify(client: TestClient, asset_id: str, household_id: str, category: str) -> None:
    r = client.post(
        f"{EXP}/assets/{asset_id}/classification",
        params={"household_id": household_id},
        json={"category": category},
    )
    assert r.status_code == 200, r.text


def _patch_type(client: TestClient, asset_id: str, household_id: str, asset_type: str) -> None:
    r = client.patch(
        f"/v1/assets/{asset_id}",
        params={"household_id": household_id},
        json={"asset_type": asset_type},
    )
    assert r.status_code == 200, r.text


def _row(session: Session, asset_id: str):  # type: ignore[no-untyped-def]
    AssetKind = _require_asset_kind_model()
    session.flush()
    got = session.query(AssetKind).filter_by(asset_id=asset_id).one_or_none()
    assert got is not None, f"asset_kind row missing for {asset_id} (writer did not refresh)"
    return got


def _expected_kind(session: Session, asset_id: str) -> str:
    from app.services.effective_kind import effective_kinds_for_ids  # noqa: PLC0415

    session.flush()
    return str(effective_kinds_for_ids(session, [asset_id])[asset_id])


def _assert_parity(session: Session, asset_id: str):  # type: ignore[no-untyped-def]
    MODULE_FOR_KIND = _require_module_map()
    got = _row(session, asset_id)
    expected = _expected_kind(session, asset_id)
    assert got.kind == expected, f"kind {got.kind!r} != effective {expected!r}"
    assert got.module == MODULE_FOR_KIND.get(expected), (
        f"module {got.module!r} != map[{expected!r}]"
    )
    # source assertion: the winning accepted classification's id, else NULL.
    from app.models.assertion import Assertion  # noqa: PLC0415

    session.flush()
    rows = (
        session.query(Assertion)
        .filter_by(asset_id=asset_id, field_path=CLASS_FIELD, review_state="accepted")
        .all()
    )
    if not rows:
        assert got.source_assertion_id is None, "no accepted classification so source must be NULL"
    else:
        from app.services.effective_kind import kind_and_winner  # noqa: PLC0415

        _kind, winner = kind_and_winner(rows, "")
        assert got.source_assertion_id == winner, (
            f"source {got.source_assertion_id!r} != winner {winner!r}"
        )
    return got


def test_a_new_raw_unknown(sg385_db) -> None:  # type: ignore[no-untyped-def]
    session, hh, _factory = sg385_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Raw", asset_type="unknown")
    got = _assert_parity(session, aid)
    assert (got.module, got.kind) == (None, "unknown")


def test_b_classified_food(sg385_db) -> None:  # type: ignore[no-untyped-def]
    session, hh, _factory = sg385_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Milk", asset_type="unknown")
        _classify(client, aid, hh, "food_beverages")
    got = _assert_parity(session, aid)
    assert (got.module, got.kind) == ("pantry", "food_beverages")
    assert got.source_assertion_id is not None


def test_c_reclassified_module_none_when_not_food(sg385_db) -> None:  # type: ignore[no-untyped-def]
    session, hh, _factory = sg385_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Rice", asset_type="unknown")
        _classify(client, aid, hh, "food_beverages")
        _classify(client, aid, hh, "medicine_pharma")
    got = _assert_parity(session, aid)
    assert got.kind == "medicine_pharma"
    assert got.module is None


def test_d_type_change_with_accepted_keeps_kind(sg385_db) -> None:  # type: ignore[no-untyped-def]
    session, hh, _factory = sg385_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Milk", asset_type="unknown")
        _classify(client, aid, hh, "food_beverages")
        before = _expected_kind(session, aid)
        _patch_type(client, aid, hh, "tool")
        after = _expected_kind(session, aid)
    assert before == after == "food_beverages"
    got = _assert_parity(session, aid)
    assert got.kind == "food_beverages"


def test_e_type_change_without_classification_follows(sg385_db) -> None:  # type: ignore[no-untyped-def]
    session, hh, _factory = sg385_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Chair", asset_type="furniture")
        _assert_parity(session, aid)
        _patch_type(client, aid, hh, "tool")
    got = _assert_parity(session, aid)
    assert (got.module, got.kind) == (None, "tool")


def test_f_newer_proposed_ignored(sg385_db) -> None:  # type: ignore[no-untyped-def]
    # Hand-made: the write path supersedes, so accepted+proposed coexisting
    # cannot be reached via classify_asset alone.
    from app.models.assertion import Assertion  # noqa: PLC0415

    session, hh, _factory = sg385_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Yogurt", asset_type="unknown")
        _classify(client, aid, hh, "food_beverages")
        t0 = datetime.datetime(2026, 1, 1, 12, 0, 0)
        session.query(Assertion).filter(
            Assertion.asset_id == aid, Assertion.field_path == CLASS_FIELD
        ).update({"created_at": t0}, synchronize_session=False)
        session.commit()
        session.add(
            Assertion(
                asset_id=aid,
                field_path=CLASS_FIELD,
                value_json=json.dumps({"category": "medicine_pharma", "label": "x", "profile": {}}),
                source_type="user",
                review_state="proposed",
                created_at=t0 + datetime.timedelta(seconds=60),
            )
        )
        session.commit()
        # A proposed write is not a kind writer: no refresh is owed here; the
        # row must still read the accepted kind. Recompute parity manually.
        _require_refresh()
        got = _row(session, aid)
        assert got.kind == "food_beverages", got.kind
        assert _expected_kind(session, aid) == "food_beverages"


def test_g_equal_created_at_greater_id_wins(sg385_db) -> None:  # type: ignore[no-untyped-def]
    # Hand-made: the route cannot force two rows to share created_at.
    from app.models.assertion import Assertion  # noqa: PLC0415

    session, hh, _factory = sg385_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Tie", asset_type="unknown")
        t0 = datetime.datetime(2026, 2, 2, 12, 0, 0)
        session.add(
            Assertion(
                id="00000000-0000-0000-0000-000000000001",
                asset_id=aid,
                field_path=CLASS_FIELD,
                value_json=json.dumps({"category": "food_beverages", "label": "a", "profile": {}}),
                source_type="user",
                review_state="accepted",
                created_at=t0,
            )
        )
        session.add(
            Assertion(
                id="ffffffff-ffff-ffff-ffff-ffffffffffff",
                asset_id=aid,
                field_path=CLASS_FIELD,
                value_json=json.dumps({"category": "medicine_pharma", "label": "b", "profile": {}}),
                source_type="user",
                review_state="accepted",
                created_at=t0,
            )
        )
        session.commit()
        refresh = _require_refresh()
        from app.models.asset import Asset  # noqa: PLC0415

        asset = session.query(Asset).filter_by(id=aid).one()
        refresh(session, asset)
        session.commit()
        got = _assert_parity(session, aid)
        assert got.kind == "medicine_pharma", got.kind
        assert got.source_assertion_id == "ffffffff-ffff-ffff-ffff-ffffffffffff"


def test_h_candidate_created_has_row(sg385_db) -> None:  # type: ignore[no-untyped-def]
    from app.models.job import Job  # noqa: PLC0415
    from app.services import candidates as candidates_svc  # noqa: PLC0415
    from app.services.providers.schemas import ExtractionItem, ExtractionOutput  # noqa: PLC0415

    session, hh, _factory = sg385_db
    job = Job(job_type="import", state="RUNNING", config_snapshot=json.dumps({"evidence_ids": []}), household_id=hh)
    session.add(job)
    session.commit()
    extraction = ExtractionOutput(
        items=[ExtractionItem(name="Shirt", confidence=1.0)],
        unknowns=[],
        needs_evidence=False,
    )
    candidate = candidates_svc.build_candidate_from_extraction(
        session,
        job,
        extraction,
        {"provider": "scripted", "model": "m", "prompt_template_version": "v", "provider_call_ids": []},
    )
    session.commit()
    fetched = session.query(candidates_svc.Candidate).filter_by(id=candidate.id).one()
    fetched.state = "accepted"
    session.flush()
    result = candidates_svc.commit_candidate(session, fetched)
    session.commit()
    assert result.get("created") is True
    _assert_parity(session, str(result["asset_id"]))


def _table_checksum(session: Session, table: str, cols: list[str]) -> str:
    rows = session.execute(
        __import__("sqlalchemy").text(f"SELECT {', '.join(cols)} FROM {table} ORDER BY id")
    ).fetchall()
    payload = json.dumps([list(r) for r in rows], default=str, sort_keys=True)
    return hashlib.sha256(payload.encode()).hexdigest()


def test_i_backfill_insert_only_and_idempotent(tmp_path) -> None:  # type: ignore[no-untyped-def]
    assert SCRIPT.exists(), "backfill command missing (G4 not yet)"
    db_path = tmp_path / "backfill.db"
    env = dict(os.environ)
    env["DATABASE_URL"] = f"sqlite:///{db_path}"
    scratch_storage = Path(env.get("STORAGE_ROOT", str(ROOT / "output" / "SG-385-scratch" / "storage-i")))
    scratch_storage.mkdir(parents=True, exist_ok=True)
    env["STORAGE_ROOT"] = str(scratch_storage)
    r = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert r.returncode == 0, r.stderr[-3000:]
    eng = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    fac = sessionmaker(bind=eng, expire_on_commit=False)
    sess: Session = fac()
    try:
        from app.services.asset_service import create_asset  # noqa: PLC0415
        from app.plugins import expiry_tracker  # noqa: PLC0415

        hh = Household(name="SG-385 Backfill Household")
        sess.add(hh)
        sess.commit()
        a1 = create_asset(sess, hh.id, {"display_name": "Milk", "asset_type": "unknown"})
        expiry_tracker.classify_asset(sess, a1, expiry_tracker.CATEGORIES["food_beverages"], None)
        create_asset(sess, hh.id, {"display_name": "Chair", "asset_type": "furniture"})
        sess.commit()
        AssetKind = _require_asset_kind_model()
        n = sess.query(AssetKind).count()
        assert n == 2, f"writers should have left 2 rows, found {n}"
        sess.query(AssetKind).delete()
        sess.commit()
        assert sess.query(AssetKind).count() == 0
        asset_count_before = sess.query(__import__("app.models.asset", fromlist=["Asset"]).Asset).count()
        from app.models.assertion import Assertion  # noqa: PLC0415

        assertion_count_before = sess.query(Assertion).count()
        asset_sum_before = _table_checksum(sess, "asset", ["id", "household_id", "display_name", "asset_type", "status"])
        assertion_sum_before = _table_checksum(
            sess, "assertion", ["id", "asset_id", "field_path", "value_json", "review_state"]
        )
    finally:
        sess.close()
    dry = subprocess.run(
        [sys.executable, "scripts/backfill_asset_kind.py", "--db", str(db_path)],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert dry.returncode == 0, dry.stderr[-3000:]
    assert "module" in dry.stdout.lower() and "kind" in dry.stdout.lower(), dry.stdout
    sess2: Session = fac()
    try:
        AssetKind2 = _require_asset_kind_model()
        assert sess2.query(AssetKind2).count() == 0, "dry run must write nothing"
    finally:
        sess2.close()
    first = subprocess.run(
        [sys.executable, "scripts/backfill_asset_kind.py", "--db", str(db_path), "--apply"],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert first.returncode == 0, first.stderr[-3000:]
    sess3: Session = fac()
    try:
        from app.services.effective_kind import effective_kinds_for_ids  # noqa: PLC0415

        AssetKind3 = _require_asset_kind_model()
        rows = sess3.query(AssetKind3).all()
        assert len(rows) == 2, f"--apply should insert 2, found {len(rows)}"
        for row in rows:
            expected = str(effective_kinds_for_ids(sess3, [row.asset_id])[row.asset_id])
            assert row.kind == expected, f"{row.asset_id}: {row.kind!r} != {expected!r}"
        assert sess3.query(__import__("app.models.asset", fromlist=["Asset"]).Asset).count() == asset_count_before
        assert sess3.query(Assertion).count() == assertion_count_before
        assert _table_checksum(sess3, "asset", ["id", "household_id", "display_name", "asset_type", "status"]) == asset_sum_before
        assert _table_checksum(sess3, "assertion", ["id", "asset_id", "field_path", "value_json", "review_state"]) == assertion_sum_before
    finally:
        sess3.close()
    second = subprocess.run(
        [sys.executable, "scripts/backfill_asset_kind.py", "--db", str(db_path), "--apply"],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert second.returncode == 0, second.stderr[-3000:]
    assert "0" in second.stdout, second.stdout
    sess4: Session = fac()
    try:
        AssetKind4 = _require_asset_kind_model()
        assert sess4.query(AssetKind4).count() == 2, "second --apply must insert 0"
    finally:
        sess4.close()
        eng.dispose()


def test_i2_backfill_refuses_live_paths() -> None:  # type: ignore[no-untyped-def]
    # String-only paths: refusing happens before opening, so nothing is
    # created, listed or read — the live paths are never touched at all.
    assert SCRIPT.exists(), "backfill command missing (G4 not yet)"
    env = dict(os.environ)
    for bad in ("/data/db/storagegenie.db", "/home/andrei/storagegenie.db"):
        r = subprocess.run(
            [sys.executable, "scripts/backfill_asset_kind.py", "--db", bad],
            cwd=BACKEND_DIR,
            env=env,
            capture_output=True,
            text=True,
            timeout=120,
        )
        assert r.returncode != 0, f"{bad} must be refused"
        assert "refus" in (r.stdout + r.stderr).lower(), r.stdout + r.stderr


def test_j_migration_up_down_up(tmp_path) -> None:  # type: ignore[no-untyped-def]
    versions = list(VERSIONS_GLOB.glob("*sg385*.py"))
    assert versions, "SG-385 migration revision missing (G1 not yet)"
    db_path = tmp_path / "mig.db"
    env = dict(os.environ)
    env["DATABASE_URL"] = f"sqlite:///{db_path}"
    env["STORAGE_ROOT"] = str(tmp_path / "storage-j")
    Path(env["STORAGE_ROOT"]).mkdir(parents=True, exist_ok=True)

    def alembic(*args: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [sys.executable, "-m", "alembic", *args],
            cwd=BACKEND_DIR,
            env=env,
            capture_output=True,
            text=True,
            timeout=120,
        )

    assert alembic("upgrade", "head").returncode == 0
    eng = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    try:
        assert inspect(eng).has_table("asset_kind"), "asset_kind missing after upgrade head"
    finally:
        eng.dispose()
    assert alembic("downgrade", "-1").returncode == 0
    eng2 = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    try:
        assert not inspect(eng2).has_table("asset_kind"), "asset_kind present after downgrade -1"
    finally:
        eng2.dispose()
    assert alembic("upgrade", "head").returncode == 0
    eng3 = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    try:
        assert inspect(eng3).has_table("asset_kind"), "asset_kind missing after re-upgrade"
    finally:
        eng3.dispose()
