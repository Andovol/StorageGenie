"""SG-375 — synthetic seeder through the app's own API (FAIL-first).

The seeder (``backend/scripts/drill_seed.py``) creates every manifest section
via HTTP only — household, evidence uploads, asset creates with shared photo,
classification, edit, fake-provider import/candidate flow, gone — on scratch
databases built by ``alembic upgrade head``. No live database or stored photo
is touched; no provider, no network, no ``/tmp``.

- T1 seeding yields the G2 counts (assert each).
- T2 two runs with the same seed on two fresh scratch pairs give manifests
  equal except generated ids (uuid7 from ``app.models.base.new_id``, random
  per run, also embedded in ``storage_key`` paths and
  ``source_evidence_ids`` JSON) — everything else (names, bytes, hashes,
  counts, states, FTS rowids by fixed insert order) must be byte-equal.
- T3 a base URL on port 8003 or a non-local host is refused before any request.
"""

from __future__ import annotations

import importlib.util
import json
import os
import subprocess
import sys
from pathlib import Path
from types import ModuleType

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.db import get_db
from app.main import app
from app.services.providers import reader
from app.services.providers.fake import ScriptedProvider

BACKEND_DIR = Path(__file__).resolve().parent.parent
SEED_SCRIPT = BACKEND_DIR / "scripts" / "drill_seed.py"
DRILL_PATH = BACKEND_DIR / "scripts" / "backup_restore_drill.py"

SEED = 375

# Schema-valid scripted extraction payload served under provider id "fake"
# (the same zero-network double family as FakeProvider, which is
# schema-INVALID by design — see test_provider_conformance.py — so the
# default fake registry entry can never yield an extraction fact).
SCRIPTED_ITEM = {
    "name": "Drill Photo Milk",
    "quantity": 1.0,
    "unit": "bottles",
    "asset_type": "beverage",
    "brand": "DrillDairy",
    "category_proposed": "dairy",
    "transcript": "DrillDairy Semi-skimmed Milk 1 L Best before 2031-03-15",
    "confidence": 1.0,
    "uncertainty_reasons": [],
}
SCRIPTED_PAYLOAD = {"items": [SCRIPTED_ITEM], "unknowns": [], "needs_evidence": False}


def _load(path: Path, name: str) -> ModuleType:
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _run_alembic_head(db_path: Path, storage_root: Path) -> None:
    env = os.environ.copy()
    env["DATABASE_URL"] = f"sqlite:///{db_path}"
    env["STORAGE_ROOT"] = str(storage_root)
    env["SG_PROVIDER_ID"] = "fake"
    env["SG_MODEL_ID"] = ""
    env["OPENCODE_API_KEY"] = ""
    env["JINA_API_KEY"] = ""
    env["OPENROUTER_API_KEY"] = ""
    env["SG_CONSENT"] = "true"
    proc = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert proc.returncode == 0, f"alembic upgrade head failed: {proc.stdout}\n{proc.stderr}"


@pytest.fixture
def drill_pair(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):  # type: ignore[no-untyped-def]
    """One fresh scratch pair: alembic-head DB + scratch storage, app override.

    SG_CONSENT=true is authorised here only with SG_PROVIDER_ID=fake and
    every key blank (packet); the scripted payload is served under provider
    id "fake" through the named seam, and the real adapter is forbidden from
    posting anything (zero-network proof).
    """
    from app.services.providers import opencode_go

    db_path = tmp_path / "drill375.db"
    storage_root = tmp_path / "drill375-storage"
    storage_root.mkdir(parents=True, exist_ok=True)
    _run_alembic_head(db_path, storage_root)

    engine = create_engine(
        f"sqlite:///{db_path}", connect_args={"check_same_thread": False}
    )
    factory = sessionmaker(bind=engine, expire_on_commit=False)

    monkeypatch.setattr(settings, "storage_root", str(storage_root))
    monkeypatch.setattr(settings, "sg_consent", True)
    monkeypatch.setattr(settings, "sg_provider_id", "fake")
    monkeypatch.setattr(settings, "sg_model_id", "")
    monkeypatch.setattr(settings, "opencode_api_key", "")
    monkeypatch.setattr(settings, "jina_api_key", "")
    monkeypatch.setattr(settings, "openrouter_api_key", "")
    monkeypatch.setattr(settings, "sg_prompt_category", "food")

    provider = ScriptedProvider(provider_id="fake", payload=dict(SCRIPTED_PAYLOAD))
    monkeypatch.setattr(reader, "provider_registry", lambda: {"fake": provider})

    network_attempts: list[str] = []

    def _forbidden(self: object, payload: dict[str, object]) -> dict[str, object]:
        network_attempts.append("post")
        raise AssertionError("network must never be attempted in the offline SG-375 tests")

    monkeypatch.setattr(opencode_go.OpenCodeGoProvider, "_post", _forbidden)

    def override_get_db():  # type: ignore[no-untyped-def]
        request_session: Session = factory()
        try:
            yield request_session
        finally:
            request_session.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield db_path, storage_root, provider, network_attempts
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()


def test_t1_seeding_fills_every_manifest_section(drill_pair) -> None:  # type: ignore[no-untyped-def]
    db_path, storage_root, _provider, network = drill_pair
    seeder = _load(SEED_SCRIPT, "sg375_drill_seed_t1")
    drill = _load(DRILL_PATH, "sg375_backup_restore_drill_t1")

    with TestClient(app) as client:
        result = seeder.seed(client, seed=SEED)

    assert network == [], "the fake provider must make no network call"
    assert result["seed"] == SEED
    assert len(result["asset_ids"]) >= 6

    manifest = drill.build_semantic_manifest(db_path, storage_root)
    json.dumps(manifest, sort_keys=True)  # canonical, JSON-serialisable

    assert len(manifest["assets"]) >= 6
    assert len({row["source_type"] for row in manifest["assertions"]}) >= 2
    assert len({row["review_state"] for row in manifest["assertions"]}) >= 2

    # One evidence row linked to two assets (the shared photo).
    by_evidence: dict[str, set[str]] = {}
    for row in manifest["asset_evidence"]:
        by_evidence.setdefault(str(row["evidence_id"]), set()).add(str(row["asset_id"]))
    assert any(len(asset_ids) >= 2 for asset_ids in by_evidence.values())

    # Every evidence file passes SG-374's (e) check; transcript rows exist
    # (existence) beside byte-hashed photos.
    assert manifest["evidence"]
    assert all(check["status"] == "ok" for check in manifest["evidence_file_checks"])
    assert any(check["source_kind"] == "transcript" for check in manifest["evidence_file_checks"])
    assert any(
        check["source_kind"] != "transcript"
        and check["actual_sha256"] == check["expected_sha256"]
        for check in manifest["evidence_file_checks"]
    )


def _generated_sets(manifest: dict) -> tuple[set[str], set[str], set[str], dict]:
    """Household ids, transcript evidence ids, transcript digests, evidence rows."""
    households = {
        str(row.get("household_id"))
        for section in ("assets", "evidence")
        for row in (manifest.get(section) or [])
        if isinstance(row, dict) and row.get("household_id")
    }
    checks = manifest.get("evidence_file_checks") or []
    transcript_ids = {
        str(check.get("id"))
        for check in checks
        if isinstance(check, dict) and check.get("source_kind") == "transcript"
    }
    transcript_digests = {
        str(check.get("expected_sha256"))
        for check in checks
        if isinstance(check, dict)
        and check.get("source_kind") == "transcript"
        and check.get("expected_sha256")
    }
    evidence_by_id = {
        str(row.get("id")): row
        for row in (manifest.get("evidence") or [])
        if isinstance(row, dict) and row.get("id")
    }
    return households, transcript_ids, transcript_digests, evidence_by_id


def _ev_slot(evidence_id: str, transcript_ids: set[str], evidence_by_id: dict) -> str:
    if evidence_id in transcript_ids:
        return "#EV-TRANSCRIPT"
    sha = evidence_by_id.get(evidence_id, {}).get("sha256")
    if isinstance(sha, str) and sha:
        return f"#EV-{sha[:12]}"
    return f"#EV-UNKNOWN-{evidence_id[:8]}"


def _norm_path(path: str, households: set[str], transcript_digests: set[str]) -> str:
    """Household and transcript-digest components become fixed tokens.

    The transcript shard dir (<digest>[:2]) is id-derived too: it comes from
    the same artifact digest, so the whole "<ab>/<digest>" pair goes first.
    """
    for digest in transcript_digests:
        path = path.replace(f"/{digest[:2]}/{digest}", "/#TRANSCRIPT/#TRANSCRIPT")
    for household_id in households:
        path = path.replace(household_id, "#HOUSEHOLD")
    for digest in transcript_digests:
        path = path.replace(digest, "#TRANSCRIPT")
    return path


def _norm_digest(value: object, evidence_id: str, transcript_ids: set[str]) -> object:
    if isinstance(value, str) and evidence_id in transcript_ids:
        return "#TRANSCRIPT-DIGEST"
    return value


def _asset_slots(manifest: dict) -> tuple[list, dict]:
    """Assets sorted by deterministic name; id becomes a name-based slot."""
    assets = sorted(
        (manifest.get("assets") or []), key=lambda row: str(row.get("display_name"))
    )
    slots = {
        str(row.get("id")): f"#ASSET-{index:02d}-{str(row.get('display_name'))}"
        for index, row in enumerate(assets)
        if isinstance(row, dict)
    }
    return assets, slots


def _norm_evs_refs(
    raw: object, transcript_ids: set[str], evidence_by_id: dict
) -> object:
    if not isinstance(raw, str):
        return raw
    try:
        parsed = json.loads(raw)
    except ValueError:
        return raw
    if not isinstance(parsed, list):
        return raw
    return json.dumps(
        [_ev_slot(str(item), transcript_ids, evidence_by_id) for item in parsed],
        sort_keys=True,
    )


def _norm_assertions(
    manifest: dict, asset_slot: dict, transcript_ids: set[str], evidence_by_id: dict
) -> list:
    def _key(row: dict) -> tuple[str, str, str, str, str, str]:
        return (
            asset_slot.get(str(row.get("asset_id")), "#ASSET-??"),
            str(row.get("field_path")),
            str(row.get("review_state")),
            str(row.get("source_type")),
            str(row.get("value_json")),
            str(row.get("confidence")),
        )

    rows = [
        row for row in (manifest.get("assertions") or []) if isinstance(row, dict)
    ]
    rows.sort(key=_key)
    seen: dict[tuple[str, str], int] = {}
    normalised = []
    for row in rows:
        key = (asset_slot.get(str(row.get("asset_id")), "#ASSET-??"), str(row.get("field_path")))
        seen[key] = seen.get(key, 0) + 1
        normalised.append(
            {
                **row,
                "id": f"{key[0]}.{key[1]}.{seen[key]:02d}",
                "asset_id": key[0],
                "source_evidence_ids": _norm_evs_refs(
                    row.get("source_evidence_ids"), transcript_ids, evidence_by_id
                ),
            }
        )
    return normalised


def _normalise_manifest(manifest: dict) -> dict:
    """Role-based normal form: generated values become deterministic slots.

    ``new_id()`` (uuid7) is random per run; the transcript ``Evidence.sha256``
    is likewise generated (``store_text_evidence`` digests household + source
    evidence id + item index + text). Every section is re-sorted by its
    normalised keys. Names, bytes, hashes, counts, states and FTS rowids
    (fixed insert order) must survive untouched.
    """
    households, transcript_ids, transcript_digests, evidence_by_id = _generated_sets(
        manifest
    )
    assets, asset_slot = _asset_slots(manifest)
    norm_assets = [
        {
            **row,
            "id": asset_slot.get(str(row.get("id")), "#ASSET-??"),
            "household_id": "#HOUSEHOLD",
        }
        for row in assets
        if isinstance(row, dict)
    ]
    norm_pairs = sorted(
        {
            (
                asset_slot.get(str(row.get("asset_id")), "#ASSET-??"),
                _ev_slot(str(row.get("evidence_id")), transcript_ids, evidence_by_id),
            )
            for row in (manifest.get("asset_evidence") or [])
            if isinstance(row, dict)
        }
    )
    norm_evidence = sorted(
        [
            {
                **row,
                "id": _ev_slot(str(row.get("id")), transcript_ids, evidence_by_id),
                "household_id": "#HOUSEHOLD",
                "sha256": _norm_digest(
                    row.get("sha256"), str(row.get("id")), transcript_ids
                ),
                "storage_key": _norm_path(
                    str(row.get("storage_key")), households, transcript_digests
                ),
            }
            for row in (manifest.get("evidence") or [])
            if isinstance(row, dict)
        ],
        key=lambda row: str(row.get("id")),
    )
    norm_checks = sorted(
        [
            {
                **check,
                "id": _ev_slot(str(check.get("id")), transcript_ids, evidence_by_id),
                "storage_key": _norm_path(
                    str(check.get("storage_key")), households, transcript_digests
                ),
                "expected_sha256": _norm_digest(
                    check.get("expected_sha256"), str(check.get("id")), transcript_ids
                ),
            }
            for check in (manifest.get("evidence_file_checks") or [])
            if isinstance(check, dict)
        ],
        key=lambda row: str(row.get("id")),
    )
    norm_files = dict(
        sorted(
            (
                _norm_path(key, households, transcript_digests),
                value,
            )
            for key, value in (manifest.get("storage_files") or {}).items()
        )
    )

    return {
        **manifest,
        "assets": norm_assets,
        "assertions": _norm_assertions(manifest, asset_slot, transcript_ids, evidence_by_id),
        "asset_evidence": [
            {"asset_id": asset, "evidence_id": evidence} for asset, evidence in norm_pairs
        ],
        "evidence": norm_evidence,
        "evidence_file_checks": norm_checks,
        "storage_files": norm_files,
    }


def _compact_diff(left: str, right: str, width: int = 160) -> str:
    """The differing snippets of two long canonical strings (bounded)."""
    import difflib

    matcher = difflib.SequenceMatcher(None, left, right, autojunk=False)
    parts: list[str] = []
    for tag, alo, ahi, blo, bhi in matcher.get_opcodes():
        if tag == "equal":
            continue
        parts.append(f"[{tag} left={left[max(0, alo - width):ahi + width]!r}")
        parts.append(f"({tag} right={right[max(0, blo - width):bhi + width]!r}")
        if len(parts) >= 12:
            parts.append("... (truncated)")
            break
    return "\n".join(parts) if parts else "(no differences)"


def test_t2_same_seed_gives_same_manifest_up_to_generated_ids(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:  # type: ignore[no-untyped-def]
    from app.db import get_db
    from app.main import app

    drill = _load(DRILL_PATH, "sg375_backup_restore_drill_t2")

    manifests: list[dict] = []
    raw_texts: list[str] = []
    for tag in ("runA", "runB"):
        pair_dir = tmp_path / tag
        pair_dir.mkdir()
        db_path = pair_dir / "drill375.db"
        storage_root = pair_dir / "drill375-storage"
        storage_root.mkdir(parents=True, exist_ok=True)
        _run_alembic_head(db_path, storage_root)

        from app.config import settings
        from app.services.providers import reader
        from app.services.providers.fake import ScriptedProvider

        engine = create_engine(
            f"sqlite:///{db_path}", connect_args={"check_same_thread": False}
        )
        factory = sessionmaker(bind=engine, expire_on_commit=False)
        monkeypatch.setattr(settings, "storage_root", str(storage_root))
        monkeypatch.setattr(settings, "sg_consent", True)
        monkeypatch.setattr(settings, "sg_provider_id", "fake")
        monkeypatch.setattr(settings, "sg_model_id", "")
        monkeypatch.setattr(settings, "opencode_api_key", "")
        monkeypatch.setattr(settings, "jina_api_key", "")
        monkeypatch.setattr(settings, "openrouter_api_key", "")
        monkeypatch.setattr(settings, "sg_prompt_category", "food")
        provider = ScriptedProvider(provider_id="fake", payload=dict(SCRIPTED_PAYLOAD))
        monkeypatch.setattr(reader, "provider_registry", lambda: {"fake": provider})

        def _make_override(bound: sessionmaker):  # type: ignore[no-untyped-def]
            def override_get_db():  # type: ignore[no-untyped-def]
                request_session: Session = bound()
                try:
                    yield request_session
                finally:
                    request_session.close()

            return override_get_db

        app.dependency_overrides[get_db] = _make_override(factory)
        try:
            with TestClient(app) as client:
                seeder = _load(SEED_SCRIPT, f"sg375_drill_seed_t2_{tag}")
                seeder.seed(client, seed=SEED)
        finally:
            app.dependency_overrides.pop(get_db, None)
            engine.dispose()
        manifest = drill.build_semantic_manifest(db_path, storage_root)
        manifests.append(manifest)
        raw_texts.append(json.dumps(manifest, sort_keys=True))

    # Sanity: the runs really generated distinct ids (normalisation is load-bearing).
    assert raw_texts[0] != raw_texts[1]
    left = _normalise_manifest(manifests[0])
    right = _normalise_manifest(manifests[1])
    assert left == right, "normalised manifests differ:\n" + _compact_diff(
        json.dumps(left, sort_keys=True), json.dumps(right, sort_keys=True)
    )


def test_t3_live_port_and_nonlocal_host_are_refused_before_any_request(
    monkeypatch: pytest.MonkeyPatch,
) -> None:  # type: ignore[no-untyped-def]
    seeder = _load(SEED_SCRIPT, "sg375_drill_seed_t3")

    connections: list[str] = []

    def _must_not_connect(base_url: str) -> object:
        connections.append(base_url)
        raise AssertionError(f"refused target must never connect: {base_url}")

    monkeypatch.setattr(seeder, "_connect", _must_not_connect)

    for refused in (
        "http://127.0.0.1:8003/v1",
        "http://localhost:8003/v1",
        "https://127.0.0.1:8003/v1",
        "http://example.com/v1",
        "http://192.168.1.9:9000/v1",
        "http://10.0.0.2/v1",
    ):
        with pytest.raises(ValueError, match=r"refused"):
            seeder.seed(refused, seed=SEED)

    assert connections == []
