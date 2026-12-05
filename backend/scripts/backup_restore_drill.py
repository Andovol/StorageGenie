#!/usr/bin/env python3
"""SG-086 backup/restore drill: consistent read-only copy, restore-to-temp proof.

Read-only against production by construction: the live SQLite database is opened
with ``mode=ro`` and copied through SQLite's native backup API (a raw ``cp`` of a
WAL database is not a backup), and the storage directory is only read. The drill
never issues ``UPDATE``/``DELETE``/``INSERT``, never forces a WAL checkpoint and
never restarts a container. Every artifact it writes lands under the work
directory, and a work directory it creates itself is removed when the proof
finishes (hashes/counts stay on stdout, i.e. in the committed verification log).

Restoring production from backup is an incident, never silent cleanup (CO-42).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import sqlite3
import sys
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

READ_BLOCK_BYTES = 1 << 20

# SG-374 synthetic mode: restore proof on made-up data only. The live database
# (/data/db), the live photo store (/data/storage), the repo data dirs and the
# Docker volume root are never opened, listed, hashed or copied -- the
# deny-list is checked first, before the allow-list and before any existence
# check, and every refusal prints ``STOP: ...`` naming the path and exits
# non-zero before any file is opened.
REPO_ROOT = Path(__file__).resolve().parents[2]

# Kinds whose Evidence.sha256 is an artifact digest, not the file bytes
# (backend/app/api/v1/evidence.py:~32). For those, (e) checks existence only.
_ARTIFACT_DIGEST_SOURCE_KINDS = frozenset({"transcript"})

_SYNTHETIC_LABELS = ("scratch-root", "source-db", "source-storage", "work-dir", "restore-dir")


def _default_allowed_parent() -> Path:
    return REPO_ROOT / "output"


def _default_deny_roots() -> list[Path]:
    return [
        Path("/data/db"),
        Path("/data/storage"),
        REPO_ROOT / "data",
        REPO_ROOT / "backend" / "data",
        Path("/var/lib/docker/volumes"),
    ]


def _is_within(child: Path, parent: Path) -> bool:
    try:
        child.relative_to(parent)
        return True
    except ValueError:
        return False


def _deny_match(candidate_resolved: Path, deny_roots: list[Path]) -> Path | None:
    for deny in deny_roots:
        try:
            deny_resolved = deny.resolve()
        except OSError:
            continue
        if candidate_resolved == deny_resolved or deny_resolved in candidate_resolved.parents:
            return deny
        try:
            if candidate_resolved.exists() and deny_resolved.exists():
                candidate_stat = candidate_resolved.stat()
                deny_stat = deny_resolved.stat()
                if (candidate_stat.st_dev, candidate_stat.st_ino) == (
                    deny_stat.st_dev,
                    deny_stat.st_ino,
                ):
                    return deny
        except OSError:
            continue
    return None


def check_synthetic_paths(  # noqa: C901
    scratch_root: Path,
    source_db: Path,
    source_storage: Path,
    work_dir: Path,
    restore_dir: Path,
    allowed_parent: Path | None = None,
    deny_roots: list[Path] | None = None,
) -> dict[str, Path]:
    """SG-374 G1 test seam: refuse any live path, allow only the scratch tree.

    ``allowed_parent`` defaults to the repository ``output/`` directory; the CLI
    passes that default and exposes no flag to change it. Tests pass an explicit
    ``tmp_path``. ``deny_roots`` defaults to the five live paths; tests pass
    ``tmp_path`` stand-ins through this same function, never the real ``/data``.
    Deny-list first, then allow-list, then existence -- no file is opened.
    """

    allowed_resolved = (allowed_parent if allowed_parent is not None else _default_allowed_parent()).resolve()
    roots = deny_roots if deny_roots is not None else _default_deny_roots()
    raw: dict[str, Path] = {
        "scratch-root": Path(scratch_root),
        "source-db": Path(source_db),
        "source-storage": Path(source_storage),
        "work-dir": Path(work_dir),
        "restore-dir": Path(restore_dir),
    }
    resolved: dict[str, Path] = {}
    for label, original in raw.items():
        try:
            resolved[label] = original.resolve()
        except OSError:
            raise SystemExit(f"STOP: {label} cannot be resolved: {original}")
    for label, candidate in resolved.items():
        denied = _deny_match(candidate, roots)
        if denied is not None:
            raise SystemExit(f"STOP: {label} {raw[label]} resolves to denied path {denied} ({candidate})")
    scratch_resolved = resolved["scratch-root"]
    if scratch_resolved != allowed_resolved and allowed_resolved not in scratch_resolved.parents:
        raise SystemExit(
            f"STOP: scratch-root {raw['scratch-root']} ({scratch_resolved}) "
            f"is outside the allowed parent {allowed_resolved}"
        )
    for label, candidate in resolved.items():
        if label == "scratch-root":
            continue
        if candidate != scratch_resolved and scratch_resolved not in candidate.parents:
            raise SystemExit(
                f"STOP: {label} {raw[label]} ({candidate}) is outside scratch-root {scratch_resolved}"
            )
    if not scratch_resolved.exists():
        raise SystemExit(f"STOP: scratch-root not found: {scratch_resolved}")
    if not resolved["source-db"].exists():
        raise SystemExit(f"STOP: source-db not found: {resolved['source-db']}")
    if not resolved["source-storage"].exists():
        raise SystemExit(f"STOP: source-storage not found: {resolved['source-storage']}")
    if resolved["restore-dir"].exists():
        raise SystemExit(f"STOP: restore-dir must not exist before the run: {resolved['restore-dir']}")
    work_dir_resolved = resolved["work-dir"]
    work_dir_resolved.mkdir(parents=True, exist_ok=True)
    return resolved


def _canonical_value_json(raw: str | None) -> str | None:
    if raw is None:
        return None
    try:
        parsed = json.loads(raw)
    except (json.JSONDecodeError, TypeError):
        return raw
    return json.dumps(parsed, sort_keys=True, separators=(",", ":"))


def build_semantic_manifest(db_path: Path, storage_root: Path) -> dict:  # noqa: C901
    """SG-374 G2: canonical, sorted, JSON-serialisable manifest (read-only)."""

    db_file = Path(db_path)
    store = Path(storage_root)
    with read_only_connection(db_file) as connection:
        assets = [
            {
                "id": row[0],
                "household_id": row[1],
                "display_name": row[2],
                "asset_type": row[3],
                "status": row[4],
                "quantity": row[5],
                "unit": row[6],
                "condition": row[7],
                "version": row[8],
            }
            for row in connection.execute(
                "SELECT id, household_id, display_name, asset_type, status,"
                " quantity, unit, condition, version FROM asset ORDER BY id"
            )
        ]
        assertions = [
            {
                "id": row[0],
                "asset_id": row[1],
                "field_path": row[2],
                "value_json": _canonical_value_json(row[3]),
                "source_type": row[4],
                "review_state": row[5],
                "confidence": row[6],
                "source_evidence_ids": row[7],
            }
            for row in connection.execute(
                "SELECT id, asset_id, field_path, value_json, source_type,"
                " review_state, confidence, source_evidence_ids"
                " FROM assertion ORDER BY id"
            )
        ]
        asset_evidence_pairs = [
            {"asset_id": row[0], "evidence_id": row[1]}
            for row in connection.execute("SELECT asset_id, evidence_id FROM asset_evidence ORDER BY asset_id, evidence_id")
        ]
        try:
            evidence_columns = [row[1] for row in connection.execute("PRAGMA table_info(evidence)")]
        except sqlite3.Error:
            evidence_columns = []
        has_source_kind = "source_kind" in evidence_columns
        evidence_select = (
            "SELECT id, household_id, sha256, storage_key, size_bytes, media_type, source_kind"
            " FROM evidence ORDER BY id"
            if has_source_kind
            else "SELECT id, household_id, sha256, storage_key, size_bytes, media_type FROM evidence ORDER BY id"
        )
        evidence_rows: list[dict] = []
        evidence_kinds: dict[str, str] = {}
        for row in connection.execute(evidence_select):
            if has_source_kind:
                row_id, household_id, sha256, storage_key, size_bytes, media_type, source_kind = row
            else:
                row_id, household_id, sha256, storage_key, size_bytes, media_type = row
                source_kind = "upload"
            evidence_rows.append(
                {
                    "id": row_id,
                    "household_id": household_id,
                    "sha256": sha256,
                    "storage_key": storage_key,
                    "size_bytes": size_bytes,
                    "media_type": media_type,
                }
            )
            evidence_kinds[row_id] = str(source_kind)
        try:
            alembic_rows = connection.execute("SELECT version_num FROM alembic_version ORDER BY version_num").fetchall()
        except sqlite3.Error:
            alembic_rows = []
        if len(alembic_rows) == 1:
            alembic_version: str | list[str] | None = str(alembic_rows[0][0])
        elif alembic_rows:
            alembic_version = sorted(str(row[0]) for row in alembic_rows)
        else:
            alembic_version = None
        schema_objects = [
            {"type": row[0], "name": row[1]}
            for row in connection.execute(
                "SELECT type, name FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY type, name"
            )
        ]
        first_name_row = connection.execute("SELECT display_name FROM asset ORDER BY id LIMIT 1").fetchone()
        first_name = str(first_name_row[0]) if first_name_row and first_name_row[0] else ""
        token: str | None = None
        for part in first_name.split():
            if any(ch.isalnum() for ch in part):
                token = part
                break
        if token is not None:
            try:
                probe_rows = connection.execute(
                    "SELECT rowid FROM asset_fts WHERE asset_fts MATCH ?", (token,)
                ).fetchall()
                fts_probe: dict = {
                    "token": token,
                    "rowids": sorted(int(row[0]) for row in probe_rows),
                    "error": None,
                }
            except sqlite3.Error as error:
                fts_probe = {"token": token, "rowids": [], "error": f"{type(error).__name__}: {error}"}
        else:
            fts_probe = {"token": None, "rowids": [], "error": None}

    storage_files: dict[str, str] = {}
    if store.exists():
        for path in sorted(store.rglob("*")):
            if not path.is_file():
                continue
            name = path.name
            if name.endswith(("-wal", "-shm", "-journal")) or path.suffix in (".wal", ".shm", ".journal"):
                continue
            storage_files[path.relative_to(store).as_posix()] = sha256_file(path)

    evidence_file_checks: list[dict] = []
    for entry in sorted(evidence_rows, key=lambda row: str(row["id"])):
        row_id = str(entry["id"])
        storage_key = str(entry["storage_key"])
        expected = str(entry["sha256"])
        kind = evidence_kinds.get(row_id, "upload")
        candidate = store / storage_key
        if kind in _ARTIFACT_DIGEST_SOURCE_KINDS:
            if not candidate.is_file():
                evidence_file_checks.append(
                    {
                        "id": row_id,
                        "storage_key": storage_key,
                        "source_kind": kind,
                        "expected_sha256": expected,
                        "actual_sha256": None,
                        "status": "missing",
                    }
                )
            else:
                evidence_file_checks.append(
                    {
                        "id": row_id,
                        "storage_key": storage_key,
                        "source_kind": kind,
                        "expected_sha256": expected,
                        "actual_sha256": sha256_file(candidate),
                        "status": "ok",
                    }
                )
        else:
            if not candidate.is_file():
                evidence_file_checks.append(
                    {
                        "id": row_id,
                        "storage_key": storage_key,
                        "source_kind": kind,
                        "expected_sha256": expected,
                        "actual_sha256": None,
                        "status": "missing",
                    }
                )
            else:
                actual = sha256_file(candidate)
                evidence_file_checks.append(
                    {
                        "id": row_id,
                        "storage_key": storage_key,
                        "source_kind": kind,
                        "expected_sha256": expected,
                        "actual_sha256": actual,
                        "status": "ok" if actual == expected else "mismatch",
                    }
                )

    return {
        "assets": sorted(assets, key=lambda row: str(row["id"])),
        "assertions": sorted(assertions, key=lambda row: str(row["id"])),
        "asset_evidence": sorted(
            asset_evidence_pairs, key=lambda row: (str(row["asset_id"]), str(row["evidence_id"]))
        ),
        "evidence": sorted(evidence_rows, key=lambda row: str(row["id"])),
        "evidence_file_checks": sorted(evidence_file_checks, key=lambda row: str(row["id"])),
        "storage_files": dict(sorted(storage_files.items())),
        "alembic_version": alembic_version,
        "schema_objects": sorted(schema_objects, key=lambda row: (str(row["type"]), str(row["name"]))),
        "fts_probe": fts_probe,
    }


def compare_manifests(before: dict, after: dict) -> list[str]:  # noqa: C901
    """SG-374 G3: empty on equality, else one line per difference naming section+key."""

    diffs: list[str] = []

    def _index(rows: object, key: str) -> dict[str, dict]:
        indexed: dict[str, dict] = {}
        if isinstance(rows, list):
            for row in rows:
                if isinstance(row, dict) and key in row:
                    indexed[str(row[key])] = row
        return indexed

    for section, key, fields in (
        (
            "assets",
            "id",
            ("household_id", "display_name", "asset_type", "status", "quantity", "unit", "condition", "version"),
        ),
        (
            "assertions",
            "id",
            ("asset_id", "field_path", "value_json", "source_type", "review_state", "confidence", "source_evidence_ids"),
        ),
        (
            "evidence",
            "id",
            ("household_id", "sha256", "storage_key", "size_bytes", "media_type"),
        ),
        (
            "evidence_file_checks",
            "id",
            ("storage_key", "source_kind", "expected_sha256", "actual_sha256", "status"),
        ),
    ):
        before_map = _index(before.get(section), key)
        after_map = _index(after.get(section), key)
        for row_id in sorted(set(before_map) | set(after_map)):
            if row_id not in before_map:
                diffs.append(f"{section}[{row_id}]: missing in before, present in after")
            elif row_id not in after_map:
                diffs.append(f"{section}[{row_id}]: present in before, missing in after")
            else:
                for field in fields:
                    if before_map[row_id].get(field) != after_map[row_id].get(field):
                        diffs.append(
                            f"{section}[{row_id}].{field}: {before_map[row_id].get(field)!r}"
                            f" != {after_map[row_id].get(field)!r}"
                        )

    before_pairs = {
        (str(row.get("asset_id")), str(row.get("evidence_id")))
        for row in before.get("asset_evidence", [])
        if isinstance(row, dict)
    }
    after_pairs = {
        (str(row.get("asset_id")), str(row.get("evidence_id")))
        for row in after.get("asset_evidence", [])
        if isinstance(row, dict)
    }
    for asset_id, evidence_id in sorted(before_pairs - after_pairs):
        diffs.append(f"asset_evidence[{asset_id}/{evidence_id}]: present in before, missing in after")
    for asset_id, evidence_id in sorted(after_pairs - before_pairs):
        diffs.append(f"asset_evidence[{asset_id}/{evidence_id}]: missing in before, present in after")

    before_files = before.get("storage_files", {}) if isinstance(before.get("storage_files"), dict) else {}
    after_files = after.get("storage_files", {}) if isinstance(after.get("storage_files"), dict) else {}
    for rel in sorted(set(before_files) | set(after_files)):
        if rel not in before_files:
            diffs.append(f"storage_files[{rel}]: missing in before, present in after")
        elif rel not in after_files:
            diffs.append(f"storage_files[{rel}]: present in before, missing in after")
        elif before_files[rel] != after_files[rel]:
            diffs.append(f"storage_files[{rel}]: {before_files[rel]!r} != {after_files[rel]!r}")

    if before.get("alembic_version") != after.get("alembic_version"):
        diffs.append(f"alembic_version: {before.get('alembic_version')!r} != {after.get('alembic_version')!r}")

    def _schema_set(manifest: dict) -> set[tuple[str, str]]:
        entries = manifest.get("schema_objects", [])
        names: set[tuple[str, str]] = set()
        if isinstance(entries, list):
            for row in entries:
                if isinstance(row, dict):
                    names.add((str(row.get("type")), str(row.get("name"))))
        return names

    for kind, name in sorted(_schema_set(before) - _schema_set(after)):
        diffs.append(f"schema_objects[{kind}/{name}]: present in before, missing in after")
    for kind, name in sorted(_schema_set(after) - _schema_set(before)):
        diffs.append(f"schema_objects[{kind}/{name}]: missing in before, present in after")

    before_probe = before.get("fts_probe", {}) if isinstance(before.get("fts_probe"), dict) else {}
    after_probe = after.get("fts_probe", {}) if isinstance(after.get("fts_probe"), dict) else {}
    for field in ("token", "rowids", "error"):
        if before_probe.get(field) != after_probe.get(field):
            diffs.append(f"fts_probe.{field}: {before_probe.get(field)!r} != {after_probe.get(field)!r}")

    return diffs


def run_synthetic(
    scratch_root: Path,
    source_db: Path,
    source_storage: Path,
    work_dir: Path,
    restore_dir: Path,
) -> int:
    """SG-374 G1 synthetic mode: guard, backup-API copy, storage copy, manifest compare."""

    resolved = check_synthetic_paths(
        scratch_root, source_db, source_storage, work_dir, restore_dir,
        allowed_parent=_default_allowed_parent(),
    )
    work = resolved["work-dir"]
    restore = resolved["restore-dir"]
    source_db_resolved = resolved["source-db"]
    source_storage_resolved = resolved["source-storage"]
    log(f"synthetic scratch-root = {resolved['scratch-root']}")
    log(f"synthetic source-db    = {source_db_resolved}")
    log(f"synthetic source-store = {source_storage_resolved}")
    log(f"synthetic work-dir     = {work}")
    log(f"synthetic restore-dir  = {restore}")

    log("[S1] BEFORE semantic manifest (read-only source)")
    before = build_semantic_manifest(source_db_resolved, source_storage_resolved)
    log(f"  assets={len(before['assets'])} assertions={len(before['assertions'])}"
        f" asset_evidence={len(before['asset_evidence'])} evidence={len(before['evidence'])}"
        f" storage_files={len(before['storage_files'])}")

    log("[S2] consistent copy via SQLite native backup API (read-only source)")
    backup_db = work / "backup.db"
    consistent_backup(source_db_resolved, backup_db)
    restore.mkdir(parents=True, exist_ok=False)
    restored_db = restore / "storagegenie.db"
    shutil.copy2(backup_db, restored_db)
    copy_tree(source_storage_resolved, restore / "storage")

    log("[S3] AFTER semantic manifest (restored copy)")
    after = build_semantic_manifest(restored_db, restore / "storage")
    diffs = compare_manifests(before, after)
    if diffs:
        for line in diffs:
            log(f"  DIFF {line}")
        raise SystemExit("STOP: synthetic restore manifest differs:\n" + "\n".join(diffs))
    log("  synthetic restore manifest identical: BEFORE == AFTER")
    return 0

NAMED_ROW_QUERIES: tuple[tuple[str, str], ...] = (
    ("evidence", "SELECT id, household_id, storage_key FROM evidence ORDER BY id LIMIT 3"),
    ("asset", "SELECT id, household_id, display_name FROM asset ORDER BY id LIMIT 3"),
)


def log(message: str) -> None:
    print(message, flush=True)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(READ_BLOCK_BYTES), b""):
            digest.update(chunk)
    return digest.hexdigest()


@contextmanager
def read_only_connection(path: Path) -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    try:
        yield connection
    finally:
        connection.close()


def table_counts(connection: sqlite3.Connection) -> dict[str, int]:
    names = [
        row[0]
        for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
        )
    ]
    counts: dict[str, int] = {}
    for name in names:
        row = connection.execute(f'SELECT COUNT(*) FROM "{name}"').fetchone()
        counts[name] = int(row[0])
    return counts


def integrity_check(connection: sqlite3.Connection) -> str:
    row = connection.execute("PRAGMA integrity_check").fetchone()
    return str(row[0])


def consistent_backup(source: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination_connection = sqlite3.connect(destination)
    try:
        with read_only_connection(source) as source_connection:
            source_connection.backup(destination_connection)
    finally:
        destination_connection.close()


def assert_byte_equal(left: Path, right: Path) -> str:
    left_hash = sha256_file(left)
    right_hash = sha256_file(right)
    if left_hash != right_hash:
        raise AssertionError(f"byte inequality: {left}={left_hash} vs {right}={right_hash}")
    return left_hash


def copy_tree(source: Path, destination: Path) -> None:
    shutil.copytree(source, destination)


def storage_manifest(root: Path) -> dict[str, str]:
    return {
        str(path.relative_to(root)): sha256_file(path)
        for path in sorted(root.rglob("*"))
        if path.is_file()
    }


def total_bytes(root: Path) -> int:
    return sum(path.stat().st_size for path in root.rglob("*") if path.is_file())


def _print_counts(prefix: str, counts: dict[str, int]) -> None:
    for name, count in counts.items():
        log(f"{prefix} {name}\t{count}")


def _guard(prod_db: Path, prod_storage: Path, work_dir: Path) -> None:
    work_dir.mkdir(parents=True, exist_ok=True)
    work = work_dir.resolve()
    for label, raw in (("production DB", prod_db), ("production storage", prod_storage)):
        resolved = raw.resolve()
        if not resolved.exists():
            raise SystemExit(f"STOP: {label} not found: {resolved}")
        if resolved == work:
            raise SystemExit(f"STOP: work-dir {work} equals {label} {resolved}")
        if work in resolved.parents:
            raise SystemExit(f"STOP: {label} {resolved} is inside work-dir {work}")
        if resolved in work.parents:
            raise SystemExit(f"STOP: work-dir {work} is inside {label} {resolved}")
        if not os.access(resolved, os.R_OK):
            raise SystemExit(f"STOP: {label} not readable: {resolved}")


def _before_phase(prod_db: Path, backup_db: Path) -> dict[str, int]:
    log("[G1.1] BEFORE per-table counts + integrity (read-only, live)")
    with read_only_connection(prod_db) as connection:
        before = table_counts(connection)
        live_integrity = integrity_check(connection)
    _print_counts("  live", before)
    log(f"  live integrity_check={live_integrity}")

    log("[G1.2] consistent copy via SQLite native backup API (read-only source)")
    consistent_backup(prod_db, backup_db)
    with read_only_connection(backup_db) as connection:
        backup_counts = table_counts(connection)
        backup_integrity = integrity_check(connection)
    log(f"  backup sha256={sha256_file(backup_db)} bytes={backup_db.stat().st_size}")
    log(f"  backup integrity_check={backup_integrity}")
    if backup_counts != before:
        raise SystemExit("STOP: backup counts differ from live BEFORE counts")
    return before


def _storage_phase(prod_storage: Path, backup_storage: Path) -> dict[str, str]:
    log("[G1.3] storage recursive copy (read-only source)")
    source_manifest = storage_manifest(prod_storage)
    log(f"  source files={len(source_manifest)} bytes={total_bytes(prod_storage)}")
    copy_tree(prod_storage, backup_storage)
    backup_manifest = storage_manifest(backup_storage)
    if backup_manifest != source_manifest:
        raise SystemExit("STOP: storage backup is not byte-equal to the source")
    log(f"  backup files={len(backup_manifest)} bytes={total_bytes(backup_storage)}")
    for relative, digest in sorted(backup_manifest.items())[:3]:
        log(f"  sample {relative} {digest}")
    return backup_manifest


def _restore_phase(
    backup_dir: Path,
    restore_dir: Path,
    backup_db: Path,
    backup_storage_manifest: dict[str, str],
    before: dict[str, int],
) -> None:
    log("[G2.1] restore into a fresh temp dir (never the live paths)")
    copy_tree(backup_dir, restore_dir)
    restored_db = restore_dir / "storagegenie.db"
    log(f"  backup == restored sha256={assert_byte_equal(backup_db, restored_db)}")
    with read_only_connection(restored_db) as connection:
        restored_integrity = integrity_check(connection)
        restored_counts = table_counts(connection)
        named_rows = [
            (label, connection.execute(query).fetchall()) for label, query in NAMED_ROW_QUERIES
        ]
    log(f"  restored integrity_check={restored_integrity}")
    if restored_counts != before:
        raise SystemExit("STOP: restored counts differ from BEFORE counts")
    for label, rows in named_rows:
        for row in rows:
            log(f"  restored {label}: {row}")
    if storage_manifest(restore_dir / "storage") != backup_storage_manifest:
        raise SystemExit("STOP: restored storage is not byte-equal to the backup")
    log("  storage backup == restored: file hashes identical")


def _corruption_phase(backup_db: Path, restore_dir: Path) -> None:
    log("[G2.2] seen-to-fail: a deliberately corrupted temp copy must fail the equality gate")
    corrupted = restore_dir / "corrupted.db"
    payload = bytearray(backup_db.read_bytes())
    payload[len(payload) // 2] ^= 0xFF
    corrupted.write_bytes(bytes(payload))
    try:
        assert_byte_equal(backup_db, corrupted)
    except AssertionError as error:
        log(f"  equality gate FAILED as expected: {error}")
    else:
        raise SystemExit("STOP: corrupted copy passed the equality gate")
    corrupted.unlink()
    log("  corrupted artifact discarded")


def _after_phase(prod_db: Path, before: dict[str, int]) -> None:
    log("[G1.4] AFTER per-table counts + integrity (read-only, live)")
    with read_only_connection(prod_db) as connection:
        after = table_counts(connection)
        after_integrity = integrity_check(connection)
    _print_counts("  live", after)
    log(f"  live integrity_check={after_integrity}")
    if after != before:
        raise SystemExit("STOP: production logical state moved during the drill")
    log("  production-untouched: BEFORE == AFTER (counts identical)")


def run_drill(prod_db: Path, prod_storage: Path, work_dir: Path, remove_work: bool) -> int:
    _guard(prod_db, prod_storage, work_dir)
    backup_dir = work_dir / "backup"
    restore_dir = work_dir / "restore"
    backup_db = backup_dir / "storagegenie.db"
    log(f"work-dir    = {work_dir}")
    log(f"backup-dir  = {backup_dir}")
    log(f"restore-dir = {restore_dir}")

    before = _before_phase(prod_db, backup_db)
    backup_storage_manifest = _storage_phase(prod_storage, backup_dir / "storage")
    _restore_phase(backup_dir, restore_dir, backup_db, backup_storage_manifest, before)
    _corruption_phase(backup_db, restore_dir)
    _after_phase(prod_db, before)

    if remove_work:
        shutil.rmtree(work_dir)
        log(f"work-dir removed: {work_dir}")
    else:
        log(f"work-dir kept: {work_dir}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prod-db", required=True, type=Path)
    parser.add_argument("--prod-storage", required=True, type=Path)
    parser.add_argument("--work-dir", type=Path, default=None)
    parser.add_argument("--synthetic", action="store_true")
    parser.add_argument("--scratch-root", required=False, default=None, type=Path)
    parser.add_argument("--source-db", required=False, default=None, type=Path)
    parser.add_argument("--source-storage", required=False, default=None, type=Path)
    parser.add_argument("--restore-dir", required=False, default=None, type=Path)
    # SG-374: the SG-086 flags stay required=True so the runbook guard still
    # derives them; synthetic mode relaxes them before parsing.
    raw_argv = argv if argv is not None else sys.argv[1:]
    if "--synthetic" in raw_argv:
        for action in parser._actions:
            if action.dest in ("prod_db", "prod_storage"):
                action.required = False
    args = parser.parse_args(argv)
    if args.synthetic:
        missing = [
            name
            for name, value in (
                ("--scratch-root", args.scratch_root),
                ("--source-db", args.source_db),
                ("--source-storage", args.source_storage),
                ("--work-dir", args.work_dir),
                ("--restore-dir", args.restore_dir),
            )
            if value is None
        ]
        if missing:
            parser.error("synthetic mode requires " + ", ".join(missing))
        assert args.scratch_root is not None
        assert args.source_db is not None
        assert args.source_storage is not None
        assert args.work_dir is not None
        assert args.restore_dir is not None
        return run_synthetic(
            args.scratch_root, args.source_db, args.source_storage, args.work_dir, args.restore_dir
        )
    if args.prod_db is None or args.prod_storage is None:
        parser.error("--prod-db and --prod-storage are required without --synthetic")
    assert args.prod_db is not None
    assert args.prod_storage is not None
    if args.work_dir is None:
        args.work_dir = Path(tempfile.mkdtemp(prefix="sg086-drill-"))
        remove_work = True
    else:
        args.work_dir = args.work_dir.resolve()
        remove_work = False
    return run_drill(args.prod_db, args.prod_storage, args.work_dir, remove_work)


if __name__ == "__main__":
    sys.exit(main())
