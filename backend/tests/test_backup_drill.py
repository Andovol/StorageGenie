"""SG-086 G3: backup/restore drill, proven on temporary fixtures only.

Every database and storage artifact here lives under pytest's ``tmp_path``. The
production proof (the live SQLite file and the ``storagegenie_storage_data``
volume) stays in ``docs/worklogs/SG-086_verify.log``; this test re-proves the
same method against fixtures so the drill outlives the slice. The helpers under
test are loaded from ``backend/scripts/backup_restore_drill.py``, the operator
tooling the README runbook invokes. SG-189 adds the ``_guard`` geometry cases:
both containment directions, equality, disjoint and missing, each rejected or
accepted with a message naming its true geometry (F-SG182-1).
"""

from __future__ import annotations

import importlib.util
import shutil
import sqlite3
from pathlib import Path
from types import ModuleType

import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
DRILL_PATH = BACKEND_DIR / "scripts" / "backup_restore_drill.py"


def _load_drill() -> ModuleType:
    spec = importlib.util.spec_from_file_location("sg086_backup_restore_drill", DRILL_PATH)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


DRILL = _load_drill()


def _write_fixture_db(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(path) as connection:
        connection.execute("PRAGMA journal_mode=WAL")
        connection.execute("CREATE TABLE household (id TEXT PRIMARY KEY, name TEXT NOT NULL)")
        connection.execute(
            "CREATE TABLE asset (id TEXT PRIMARY KEY, household_id TEXT NOT NULL, display_name TEXT)"
        )
        connection.execute("INSERT INTO household VALUES ('h1', 'Popescu Household')")
        for index in range(5):
            connection.execute(
                "INSERT INTO asset VALUES (?, 'h1', ?)", (f"a{index}", f"Asset {index}")
            )
        connection.commit()


def test_consistent_backup_restores_byte_equal_with_matching_state(tmp_path: Path) -> None:
    source = tmp_path / "live" / "storagegenie.db"
    _write_fixture_db(source)
    source_hash_before = DRILL.sha256_file(source)
    with DRILL.read_only_connection(source) as connection:
        before = DRILL.table_counts(connection)
        assert DRILL.integrity_check(connection) == "ok"

    backup = tmp_path / "backup" / "storagegenie.db"
    DRILL.consistent_backup(source, backup)
    restored = tmp_path / "restore" / "storagegenie.db"
    restored.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(backup, restored)

    assert DRILL.assert_byte_equal(backup, restored) == DRILL.sha256_file(backup)
    with DRILL.read_only_connection(restored) as connection:
        assert DRILL.integrity_check(connection) == "ok"
        assert DRILL.table_counts(connection) == before
        named_rows = connection.execute("SELECT id, display_name FROM asset ORDER BY id").fetchall()

    assert named_rows == [
        ("a0", "Asset 0"),
        ("a1", "Asset 1"),
        ("a2", "Asset 2"),
        ("a3", "Asset 3"),
        ("a4", "Asset 4"),
    ]
    assert DRILL.sha256_file(source) == source_hash_before


def test_storage_copy_is_byte_equal(tmp_path: Path) -> None:
    source = tmp_path / "live-storage"
    (source / "h1" / "ab").mkdir(parents=True)
    (source / "h1" / "ab" / "photo.png").write_bytes(b"\x89PNG\r\n\x1a\nfixture")
    (source / "h1" / "manifest.json").write_text('{"files": 1}', encoding="utf-8")

    backup = tmp_path / "backup-storage"
    DRILL.copy_tree(source, backup)
    restored = tmp_path / "restore-storage"
    DRILL.copy_tree(backup, restored)

    assert DRILL.storage_manifest(source) == DRILL.storage_manifest(backup)
    assert DRILL.storage_manifest(backup) == DRILL.storage_manifest(restored)


def test_byte_equality_gate_rejects_a_corrupted_copy(tmp_path: Path) -> None:
    source = tmp_path / "live" / "storagegenie.db"
    _write_fixture_db(source)
    backup = tmp_path / "backup" / "storagegenie.db"
    DRILL.consistent_backup(source, backup)

    assert DRILL.assert_byte_equal(backup, backup) == DRILL.sha256_file(backup)

    corrupted = tmp_path / "restore" / "corrupted.db"
    corrupted.parent.mkdir(parents=True, exist_ok=True)
    payload = bytearray(backup.read_bytes())
    payload[len(payload) // 2] ^= 0xFF
    corrupted.write_bytes(bytes(payload))

    with pytest.raises(AssertionError):
        DRILL.assert_byte_equal(backup, corrupted)


def _scratch_prod_pair(tmp_path: Path) -> tuple[Path, Path]:
    """A scratch production DB file + storage dir pair; never a production path."""
    prod_db = tmp_path / "prod" / "db" / "storagegenie.db"
    prod_db.parent.mkdir(parents=True)
    prod_db.write_bytes(b"fixture-db")
    storage = tmp_path / "prod" / "storage"
    storage.mkdir()
    return prod_db, storage


def test_guard_rejects_work_dir_equal_to_production_storage(tmp_path: Path) -> None:
    prod_db, storage = _scratch_prod_pair(tmp_path)
    with pytest.raises(SystemExit, match="equals production storage"):
        DRILL._guard(prod_db, storage, storage)


def test_guard_rejects_work_dir_enclosing_production_storage(tmp_path: Path) -> None:
    prod_db = tmp_path / "prod" / "db" / "storagegenie.db"
    prod_db.parent.mkdir(parents=True)
    prod_db.write_bytes(b"fixture-db")
    work = tmp_path / "work"
    storage = work / "storage"
    storage.mkdir(parents=True)
    with pytest.raises(SystemExit, match=r"production storage .* is inside work-dir"):
        DRILL._guard(prod_db, storage, work)


def test_guard_rejects_work_dir_inside_production_storage(tmp_path: Path) -> None:
    prod_db, storage = _scratch_prod_pair(tmp_path)
    work = storage / "work"
    with pytest.raises(SystemExit, match=r"work-dir .* is inside production storage"):
        DRILL._guard(prod_db, storage, work)


def test_guard_allows_a_disjoint_work_dir(tmp_path: Path) -> None:
    prod_db, storage = _scratch_prod_pair(tmp_path)
    work = tmp_path / "work"
    DRILL._guard(prod_db, storage, work)
    assert work.is_dir()


def test_guard_rejects_a_missing_production_db_on_a_scratch_path(tmp_path: Path) -> None:
    _, storage = _scratch_prod_pair(tmp_path)
    with pytest.raises(SystemExit, match="production DB not found"):
        DRILL._guard(tmp_path / "prod" / "db" / "absent.db", storage, tmp_path / "work")


# ---------------------------------------------------------------------------
# SG-374 synthetic mode: guard + semantic manifest (append-only; 8 above untouched)
# ---------------------------------------------------------------------------

import json as _sg374_json  # noqa: E402
import os as _sg374_os  # noqa: E402
import subprocess as _sg374_subprocess  # noqa: E402
import sys as _sg374_sys  # noqa: E402
from unittest import mock as _sg374_mock  # noqa: E402


def _sg374_scratch_paths(tmp_path: Path, *, create: bool = True) -> tuple[Path, Path, Path, Path, Path]:
    """Scratch root + 4 path args inside it; restore does NOT exist."""
    scratch = tmp_path / "sg374-scratch"
    source_db = scratch / "src" / "storagegenie.db"
    source_storage = scratch / "src-storage"
    work = scratch / "work"
    restore = scratch / "restore"
    if create:
        source_db.parent.mkdir(parents=True, exist_ok=True)
        source_db.write_bytes(b"sg374-fixture")
        source_storage.mkdir(parents=True, exist_ok=True)
    return scratch, source_db, source_storage, work, restore


def _sg374_run_alembic_head(db_path: Path, storage_root: Path) -> None:
    env = _sg374_os.environ.copy()
    env["DATABASE_URL"] = f"sqlite:///{db_path}"
    env["STORAGE_ROOT"] = str(storage_root)
    env["SG_PROVIDER_ID"] = "fake"
    env["SG_MODEL_ID"] = ""
    env["OPENCODE_API_KEY"] = ""
    env["JINA_API_KEY"] = ""
    env["OPENROUTER_API_KEY"] = ""
    env["SG_CONSENT"] = "false"
    proc = _sg374_subprocess.run(
        [_sg374_sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert proc.returncode == 0, f"alembic upgrade head failed: {proc.stdout}\n{proc.stderr}"


def _sg374_seed_fixture(db_path: Path, storage_root: Path, monkeypatch: pytest.MonkeyPatch) -> dict[str, object]:
    """Alembic head on a scratch file + ORM inserts; two real storage files."""
    from app.config import settings as _settings

    monkeypatch.setattr(_settings, "storage_root", str(storage_root))
    monkeypatch.setattr(_settings, "sg_provider_id", "fake")
    monkeypatch.setattr(_settings, "sg_consent", False)
    monkeypatch.setattr(_settings, "opencode_api_key", None)
    monkeypatch.setattr(_settings, "jina_api_key", None)
    monkeypatch.setattr(_settings, "openrouter_api_key", None)
    monkeypatch.setattr(_settings, "sg_model_id", "")

    storage_root.mkdir(parents=True, exist_ok=True)
    _sg374_run_alembic_head(db_path, storage_root)

    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker

    engine = create_engine(f"sqlite:///{db_path}")
    factory = sessionmaker(bind=engine)
    session = factory()
    try:
        from app.models import Assertion, Asset, Evidence, Household
        from app.models.evidence import asset_evidence

        import hashlib as _hashlib

        hh = Household(id="h-synth-1", name="Synthetic Household")
        session.add(hh)
        session.flush()

        file1_rel = "h-synth-1/photo1.png"
        file2_rel = "h-synth-1/photo2.png"
        file1_bytes = b"\x89PNG\r\n\x1a\nsynthetic-photo-one-001"
        file2_bytes = b"\x89PNG\r\n\x1a\nsynthetic-photo-two-002"
        for rel, data in ((file1_rel, file1_bytes), (file2_rel, file2_bytes)):
            target = storage_root / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        sha1 = _hashlib.sha256(file1_bytes).hexdigest()
        sha2 = _hashlib.sha256(file2_bytes).hexdigest()
        e1 = Evidence(
            id="e-synth-1",
            household_id=hh.id,
            sha256=sha1,
            media_type="image/png",
            storage_key=file1_rel,
            original_filename="photo1.png",
            source_kind="upload",
            size_bytes=len(file1_bytes),
        )
        e2 = Evidence(
            id="e-synth-2",
            household_id=hh.id,
            sha256=sha2,
            media_type="image/png",
            storage_key=file2_rel,
            original_filename="photo2.png",
            source_kind="upload",
            size_bytes=len(file2_bytes),
        )
        session.add_all([e1, e2])
        session.flush()

        a1 = Asset(
            id="a-synth-1",
            household_id=hh.id,
            display_name="Red Jacket Winter",
            asset_type="clothing",
            status="ACTIVE",
            quantity=2.0,
            unit="pcs",
            condition="good",
            version=1,
        )
        a2 = Asset(
            id="a-synth-2",
            household_id=hh.id,
            display_name="Blue Jeans Slim",
            asset_type="clothing",
            status="ACTIVE",
            quantity=1.0,
            unit="pcs",
            condition="new",
            version=1,
        )
        a3 = Asset(
            id="a-synth-3",
            household_id=hh.id,
            display_name="Green Scarf Wool",
            asset_type="accessory",
            status="ARCHIVED",
            quantity=5.0,
            unit="pcs",
            condition="worn",
            version=3,
        )
        session.add_all([a1, a2, a3])
        session.flush()

        session.execute(asset_evidence.insert().values(asset_id=a1.id, evidence_id=e1.id))
        session.execute(asset_evidence.insert().values(asset_id=a2.id, evidence_id=e1.id))
        session.execute(asset_evidence.insert().values(asset_id=a3.id, evidence_id=e2.id))

        as1 = Assertion(
            id="as-synth-1",
            asset_id=a1.id,
            field_path="color",
            value_json='{"value": "red"}',
            source_type="user",
            confidence=0.99,
            review_state="accepted",
            source_evidence_ids=None,
        )
        as2 = Assertion(
            id="as-synth-2",
            asset_id=a2.id,
            field_path="size",
            value_json='{"tags": ["a", "b"], "value": "M"}',
            source_type="ai",
            confidence=0.71,
            review_state="pending",
            source_evidence_ids='["e-synth-1"]',
        )
        as3 = Assertion(
            id="as-synth-3",
            asset_id=a3.id,
            field_path="material",
            value_json='{"value": "wool"}',
            source_type="user",
            confidence=None,
            review_state="pending",
            source_evidence_ids=None,
        )
        session.add_all([as1, as2, as3])
        session.commit()
    finally:
        session.close()
        engine.dispose()
    return {"household_id": "h-synth-1", "db": db_path, "storage": storage_root}


def test_sg374_synthetic_guard_allow_and_deny(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    # Accepted: scratch root inside tmp_path and paths inside it.
    scratch, source_db, source_storage, work, restore = _sg374_scratch_paths(tmp_path)
    DRILL.check_synthetic_paths(
        scratch, source_db, source_storage, work, restore, allowed_parent=tmp_path
    )

    # Source outside the scratch root -> STOP naming the path.
    outside = tmp_path / "outside.db"
    outside.write_bytes(b"x")
    with pytest.raises(SystemExit, match=r"STOP: .*outside\.db"):
        DRILL.check_synthetic_paths(
            scratch, outside, source_storage, work, tmp_path / "sg374-scratch" / "restore2",
            allowed_parent=tmp_path,
        )

    # Symlink inside the root pointing outside -> STOP (resolve follows symlinks).
    link = scratch / "link.db"
    if link.exists() or link.is_symlink():
        link.unlink()
    link.symlink_to(outside)
    with pytest.raises(SystemExit, match=r"STOP: .*link\.db"):
        DRILL.check_synthetic_paths(
            scratch, link, source_storage, work, tmp_path / "sg374-scratch" / "restore3",
            allowed_parent=tmp_path,
        )
    link.unlink()

    # Each deny-list path, simulated with a tmp_path stand-in through the same
    # check function (never the real /data): a candidate inside the stand-in
    # deny root -> STOP.
    for index in range(5):
        standin = tmp_path / f"sg374-fake-deny-{index}"
        standin.mkdir(parents=True, exist_ok=True)
        candidate = standin / "candidate.db"
        candidate.write_bytes(b"x")
        with pytest.raises(SystemExit, match=r"STOP: .*candidate\.db"):
            DRILL.check_synthetic_paths(
                scratch,
                candidate,
                source_storage,
                work,
                tmp_path / "sg374-scratch" / f"restore-deny-{index}",
                allowed_parent=tmp_path,
                deny_roots=[standin],
            )

    # Nothing opened before the STOP: mock the open/connect call
    # (DRILL.sqlite3.connect); it must never fire on a refusal.
    with _sg374_mock.patch.object(DRILL.sqlite3, "connect") as connect_mock:
        with pytest.raises(SystemExit, match=r"STOP:"):
            DRILL.check_synthetic_paths(
                scratch, outside, source_storage, work, tmp_path / "sg374-scratch" / "restore4",
                allowed_parent=tmp_path,
            )
        connect_mock.assert_not_called()
    # Path.open must not fire either on a refusal.
    with _sg374_mock.patch.object(Path, "open", autospec=True) as open_mock:
        with pytest.raises(SystemExit, match=r"STOP:"):
            DRILL.check_synthetic_paths(
                scratch, outside, source_storage, work, tmp_path / "sg374-scratch" / "restore5",
                allowed_parent=tmp_path,
            )
        open_mock.assert_not_called()


def test_sg374_semantic_manifest_sections(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    db_path = tmp_path / "sg374-t2.db"
    storage_root = tmp_path / "sg374-t2-storage"
    _sg374_seed_fixture(db_path, storage_root, monkeypatch)

    manifest = DRILL.build_semantic_manifest(db_path, storage_root)
    # JSON-serialisable canonical form.
    _sg374_json.dumps(manifest, sort_keys=True)

    assert len(manifest["assets"]) == 3
    assert len(manifest["assertions"]) == 3
    assert len(manifest["asset_evidence"]) == 3
    assert len(manifest["evidence"]) == 2
    assert len(manifest["evidence_file_checks"]) == 2
    assert len(manifest["storage_files"]) == 2
    from alembic.script import ScriptDirectory as _sg387_ScriptDirectory
    _sg387_heads = _sg387_ScriptDirectory(str(BACKEND_DIR / "alembic")).get_heads()
    assert len(_sg387_heads) == 1, _sg387_heads
    assert manifest["alembic_version"] == _sg387_heads[0]
    types_names = {(row["type"], row["name"]) for row in manifest["schema_objects"]}
    assert ("table", "asset") in types_names
    assert ("table", "asset_fts") in types_names
    assert ("view", "asset_fts_content") in types_names
    assert manifest["fts_probe"]["error"] is None
    assert manifest["fts_probe"]["token"] == "Red"
    assert len(manifest["fts_probe"]["rowids"]) >= 1
    source_types = {row["source_type"] for row in manifest["assertions"]}
    review_states = {row["review_state"] for row in manifest["assertions"]}
    assert source_types == {"user", "ai"}
    assert review_states == {"accepted", "pending"}
    # Two assets share one evidence.
    pairs = [(row["asset_id"], row["evidence_id"]) for row in manifest["asset_evidence"]]
    assert ("a-synth-1", "e-synth-1") in pairs
    assert ("a-synth-2", "e-synth-1") in pairs


def test_sg374_manifest_equal_after_backup_copy(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    db_path = tmp_path / "sg374-t3.db"
    storage_root = tmp_path / "sg374-t3-storage"
    _sg374_seed_fixture(db_path, storage_root, monkeypatch)

    before = DRILL.build_semantic_manifest(db_path, storage_root)
    backup_db = tmp_path / "sg374-t3-backup.db"
    DRILL.consistent_backup(db_path, backup_db)
    backup_storage = tmp_path / "sg374-t3-backup-storage"
    shutil.copytree(storage_root, backup_storage)
    after = DRILL.build_semantic_manifest(backup_db, backup_storage)

    assert DRILL.compare_manifests(before, after) == []
    assert DRILL.compare_manifests(before, before) == []


def test_sg374_manifest_seen_to_fail_names_one_thing(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    import sqlite3 as _sqlite3

    db_path = tmp_path / "sg374-t4.db"
    storage_root = tmp_path / "sg374-t4-storage"
    _sg374_seed_fixture(db_path, storage_root, monkeypatch)
    before = DRILL.build_semantic_manifest(db_path, storage_root)

    def _copy_pair(tag: str) -> tuple[Path, Path]:
        copied_db = tmp_path / f"sg374-t4-{tag}.db"
        copied_storage = tmp_path / f"sg374-t4-{tag}-storage"
        if copied_storage.exists():
            shutil.rmtree(copied_storage)
        shutil.copy2(db_path, copied_db)
        shutil.copytree(storage_root, copied_storage)
        return copied_db, copied_storage

    # (1) one asset quantity.
    cdb, cst = _copy_pair("quantity")
    with _sqlite3.connect(cdb) as connection:
        connection.execute("UPDATE asset SET quantity = 99.0 WHERE id = 'a-synth-1'")
        connection.commit()
    after = DRILL.build_semantic_manifest(cdb, cst)
    diffs = DRILL.compare_manifests(before, after)
    assert diffs, "quantity change must yield differences"
    assert all("assets" in line and "a-synth-1" in line for line in diffs), diffs
    assert all("assert" not in line.split("assets")[0] for line in diffs), diffs
    assert not any("storage_files" in line or "asset_evidence" in line for line in diffs), diffs

    # (2) one assertion source_type.
    cdb, cst = _copy_pair("sourcetype")
    with _sqlite3.connect(cdb) as connection:
        connection.execute("UPDATE assertion SET source_type = 'system' WHERE id = 'as-synth-2'")
        connection.commit()
    after = DRILL.build_semantic_manifest(cdb, cst)
    diffs = DRILL.compare_manifests(before, after)
    assert diffs, "source_type change must yield differences"
    assert all("assertions" in line and "as-synth-2" in line for line in diffs), diffs
    assert not any("assets[" in line or "storage_files" in line for line in diffs), diffs

    # (3) drop one asset_evidence pair.
    cdb, cst = _copy_pair("pair")
    with _sqlite3.connect(cdb) as connection:
        connection.execute(
            "DELETE FROM asset_evidence WHERE asset_id = 'a-synth-1' AND evidence_id = 'e-synth-1'"
        )
        connection.commit()
    after = DRILL.build_semantic_manifest(cdb, cst)
    diffs = DRILL.compare_manifests(before, after)
    assert diffs, "dropped pair must yield differences"
    assert all("asset_evidence" in line for line in diffs), diffs
    assert any("a-synth-1" in line and "e-synth-1" in line for line in diffs), diffs
    assert not any(line.startswith("assets[") or line.startswith("assertions[") for line in diffs), diffs

    # (4) flip one byte of one stored file: appears in both (e) and (e2).
    cdb, cst = _copy_pair("byteflip")
    target = cst / "h-synth-1" / "photo1.png"
    payload = bytearray(target.read_bytes())
    payload[10] ^= 0xFF
    target.write_bytes(bytes(payload))
    after = DRILL.build_semantic_manifest(cdb, cst)
    diffs = DRILL.compare_manifests(before, after)
    assert diffs, "flipped byte must yield differences"
    assert any("evidence_file_checks" in line and "e-synth-1" in line for line in diffs), diffs
    assert any("storage_files" in line and "photo1.png" in line for line in diffs), diffs
    assert not any("a-synth-1" in line.split("evidence_file_checks")[0] if "evidence_file_checks" not in line else False for line in diffs), diffs

    # (5) drop the view.
    cdb, cst = _copy_pair("view")
    with _sqlite3.connect(cdb) as connection:
        connection.execute("DROP VIEW asset_fts_content")
        connection.commit()
    after = DRILL.build_semantic_manifest(cdb, cst)
    diffs = DRILL.compare_manifests(before, after)
    assert diffs, "dropped view must yield differences"
    assert any("asset_fts_content" in line for line in diffs), diffs
    assert all(
        "schema_objects" in line or "fts_probe" in line for line in diffs
    ), diffs
