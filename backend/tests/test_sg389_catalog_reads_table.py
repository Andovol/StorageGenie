"""SG-389 G2 — the catalog reads an item's kind from `asset_kind`.

Drift tests: build items through the app's own paths (create route +
classification route, as `test_sg385_asset_kind.py` does), then plant drift by
updating the item's `asset_kind.kind` row directly to a different taxonomy slug
so the table and the assertions disagree. The catalog must follow the table on
every read:

- (a) detail `kind` equals the planted value;
- (b) `kind=<planted>` lists it, `kind=<rule value>` does not;
- (c) facet counts it under the planted kind;
- (d) list item's `kind` equals the planted value;
- (e) unclassified item with NO `asset_kind` row falls back to `asset_type`;
- (f) `category=` follows the newest accepted classification only;
- (g) `asset_type=` filter + facet still follow raw `asset_type`.
"""

from __future__ import annotations

import datetime
import json

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Household

EXP = "/v1/plugins/expiry-tracker"
CLASS_FIELD = "plugin:expiry-tracker/classification"
RULE_KIND = "food_beverages"
PLANTED_KIND = "cosmetics_personal_care"
NEWER_KIND = "medicine_pharma"


@__import__("pytest").fixture
def sg389_db(tmp_path, monkeypatch):  # type: ignore[no-untyped-def]
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg389.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-389 Household")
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


def _plant_kind(session: Session, asset_id: str, kind: str) -> None:
    from app.models.asset_kind import AssetKind  # noqa: PLC0415

    session.flush()
    row = session.query(AssetKind).filter_by(asset_id=asset_id).one_or_none()
    assert row is not None, f"asset_kind row missing for {asset_id}"
    row.kind = kind
    session.commit()


def _make_drift_item(sg389_db) -> str:  # type: ignore[no-untyped-def]
    session, hh, _factory = sg389_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Drift Milk", asset_type="unknown")
        _classify(client, aid, hh, RULE_KIND)
    _plant_kind(session, aid, PLANTED_KIND)
    return aid


def test_a_detail_follows_table(sg389_db) -> None:  # type: ignore[no-untyped-def]
    _session, hh, _factory = sg389_db
    aid = _make_drift_item(sg389_db)
    with TestClient(app) as client:
        r = client.get(f"/v1/assets/{aid}", params={"household_id": hh})
        assert r.status_code == 200, r.text
        assert r.json()["kind"] == PLANTED_KIND, (
            f"detail kind {r.json()['kind']!r} != planted {PLANTED_KIND!r}"
        )


def test_b_kind_filter_follows_table(sg389_db) -> None:  # type: ignore[no-untyped-def]
    _session, hh, _factory = sg389_db
    aid = _make_drift_item(sg389_db)
    with TestClient(app) as client:
        r = client.get(
            "/v1/assets", params={"household_id": hh, "kind": PLANTED_KIND}
        )
        assert r.status_code == 200, r.text
        ids = [it["id"] for it in r.json()["items"]]
        assert aid in ids, f"planted kind filter missed {aid}: {ids}"
        r2 = client.get("/v1/assets", params={"household_id": hh, "kind": RULE_KIND})
        assert r2.status_code == 200, r2.text
        ids2 = [it["id"] for it in r2.json()["items"]]
        assert aid not in ids2, f"rule kind filter still lists drift item {aid}: {ids2}"


def test_c_facet_counts_planted_kind(sg389_db) -> None:  # type: ignore[no-untyped-def]
    _session, hh, _factory = sg389_db
    _make_drift_item(sg389_db)
    with TestClient(app) as client:
        r = client.get("/v1/assets/facets", params={"household_id": hh})
        assert r.status_code == 200, r.text
        kinds = r.json()["kind"]
        assert kinds.get(PLANTED_KIND, 0) == 1, f"facet {kinds!r} missing planted count 1"
        assert kinds.get(RULE_KIND, 0) == 0, f"facet {kinds!r} still counts rule kind"


def test_d_list_item_kind_follows_table(sg389_db) -> None:  # type: ignore[no-untyped-def]
    _session, hh, _factory = sg389_db
    aid = _make_drift_item(sg389_db)
    with TestClient(app) as client:
        r = client.get("/v1/assets", params={"household_id": hh})
        assert r.status_code == 200, r.text
        rows = {it["id"]: it for it in r.json()["items"]}
        assert aid in rows, f"drift item {aid} missing from list"
        assert rows[aid]["kind"] == PLANTED_KIND, (
            f"list kind {rows[aid]['kind']!r} != planted {PLANTED_KIND!r}"
        )


def test_e_unclassified_without_row_falls_back(sg389_db) -> None:  # type: ignore[no-untyped-def]
    from app.models.asset_kind import AssetKind  # noqa: PLC0415

    session, hh, _factory = sg389_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Plain Chair", asset_type="furniture")
        session.query(AssetKind).filter_by(asset_id=aid).delete()
        session.commit()
        # (a) detail
        r = client.get(f"/v1/assets/{aid}", params={"household_id": hh})
        assert r.status_code == 200, r.text
        assert r.json()["kind"] == "furniture", r.json()
        # (b) kind filter follows fallback
        rf = client.get("/v1/assets", params={"household_id": hh, "kind": "furniture"})
        assert rf.status_code == 200, rf.text
        assert aid in [it["id"] for it in rf.json()["items"]]
        # (c) facet counts fallback
        rfac = client.get("/v1/assets/facets", params={"household_id": hh})
        assert rfac.status_code == 200, rfac.text
        assert rfac.json()["kind"].get("furniture", 0) == 1, rfac.json()
        # (d) list item kind
        rl = client.get("/v1/assets", params={"household_id": hh})
        assert rl.status_code == 200, rl.text
        rows = {it["id"]: it for it in rl.json()["items"]}
        assert rows[aid]["kind"] == "furniture", rows[aid]


def test_f_category_follows_newest_accepted_only(sg389_db) -> None:  # type: ignore[no-untyped-def]
    # Hand-made: the route cannot hold two ACCEPTED rows (the second classify
    # supersedes the first via `_write_assertion`), so both rows are inserted
    # directly with distinct timestamps, as `test_sg385_asset_kind.py` case (g)
    # does for its tie case.
    from app.models.assertion import Assertion  # noqa: PLC0415

    session, hh, _factory = sg389_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Two Accept", asset_type="unknown")
        t0 = datetime.datetime(2026, 3, 3, 12, 0, 0)
        session.add(
            Assertion(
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
                asset_id=aid,
                field_path=CLASS_FIELD,
                value_json=json.dumps({"category": NEWER_KIND, "label": "b", "profile": {}}),
                source_type="user",
                review_state="accepted",
                created_at=t0 + datetime.timedelta(seconds=60),
            )
        )
        session.commit()
        from app.services.asset_kind import refresh_asset_kind  # noqa: PLC0415
        from app.models.asset import Asset  # noqa: PLC0415

        asset = session.query(Asset).filter_by(id=aid).one()
        refresh_asset_kind(session, asset)
        session.commit()
        # newest accepted wins: listed under medicine, NOT under food.
        r_new = client.get(
            "/v1/assets", params={"household_id": hh, "category": NEWER_KIND}
        )
        assert r_new.status_code == 200, r_new.text
        assert aid in [it["id"] for it in r_new.json()["items"]], r_new.json()
        r_old = client.get(
            "/v1/assets", params={"household_id": hh, "category": "food_beverages"}
        )
        assert r_old.status_code == 200, r_old.text
        assert aid not in [it["id"] for it in r_old.json()["items"]], (
            f"category still matches older accepted row: {r_old.json()}"
        )
        assert True  # newest-accepted part ends here; unclassified part is the next test.


def test_f2_category_unclassified_type_not_listed(sg389_db) -> None:  # type: ignore[no-untyped-def]
    # Unclassified case (accepted classifications only, as today): an item
    # whose raw asset_type equals a category slug is NOT listed under it.
    _session, hh, _factory = sg389_db
    with TestClient(app) as client:
        raw = _create(client, hh, "Raw Food Type", asset_type="food_beverages")
        r_raw = client.get(
            "/v1/assets", params={"household_id": hh, "category": "food_beverages"}
        )
        assert r_raw.status_code == 200, r_raw.text
        assert raw not in [it["id"] for it in r_raw.json()["items"]], r_raw.json()


def test_g_asset_type_filter_and_facet_unchanged(sg389_db) -> None:  # type: ignore[no-untyped-def]
    _session, hh, _factory = sg389_db
    with TestClient(app) as client:
        a_tool = _create(client, hh, "Hammer", asset_type="tool")
        a_furn = _create(client, hh, "Chair", asset_type="furniture")
        _classify(client, a_tool, hh, RULE_KIND)
        # asset_type= filter still follows the raw column, not the kind.
        r = client.get("/v1/assets", params={"household_id": hh, "asset_type": "tool"})
        assert r.status_code == 200, r.text
        ids = [it["id"] for it in r.json()["items"]]
        assert a_tool in ids, ids
        assert a_furn not in ids, ids
        # asset_type facet still counts raw asset_type.
        rf = client.get("/v1/assets/facets", params={"household_id": hh})
        assert rf.status_code == 200, rf.text
        at = rf.json()["asset_type"]
        assert at.get("tool", 0) == 1, at
        assert at.get("furniture", 0) == 1, at
