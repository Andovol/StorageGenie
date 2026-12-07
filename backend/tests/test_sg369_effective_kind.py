"""SG-369: one effective-kind rule for every catalog read.

G5 cases (a)-(i), each checking the SAME answer from item `kind`,
`kind=` filter and `kind` facet. Classifications are created through the
real `POST /v1/plugins/expiry-tracker/assets/{id}/classification` route
unless the case cannot be reached that way — then hand-made rows are used
and the reason is named inline (f: proposed over accepted would supersede
via the write path; g: equal created_at cannot be forced via the route;
h: a slug outside CATEGORIES is rejected by canonical_category).
"""

from __future__ import annotations

import datetime
import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Household

EXP = "/v1/plugins/expiry-tracker"
CLASS_FIELD = "plugin:expiry-tracker/classification"


@pytest.fixture
def sg369_db(tmp_path, monkeypatch: pytest.MonkeyPatch):  # type: ignore[no-untyped-def]
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg369.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-369 Household")
    other = Household(name="SG-369 Other")
    session.add_all([household, other])
    session.commit()

    def override_get_db():  # type: ignore[no-untyped-def]
        s: Session = factory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield session, household.id, other.id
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


def _item_kind(client: TestClient, asset_id: str, household_id: str) -> str:
    r = client.get(f"/v1/assets/{asset_id}", params={"household_id": household_id})
    assert r.status_code == 200, r.text
    body = r.json()
    assert "kind" in body, f"missing kind in detail: {sorted(body.keys())}"
    return str(body["kind"])


def _list_ids(client: TestClient, household_id: str, **params: object) -> list[str]:
    r = client.get("/v1/assets", params={"household_id": household_id, **params})
    assert r.status_code == 200, r.text
    for row in r.json()["items"]:
        assert "kind" in row, f"missing kind in list item: {sorted(row.keys())}"
    return [row["id"] for row in r.json()["items"]]


def _list_kinds(client: TestClient, household_id: str, **params: object) -> dict[str, str]:
    r = client.get("/v1/assets", params={"household_id": household_id, **params})
    assert r.status_code == 200, r.text
    return {row["id"]: row["kind"] for row in r.json()["items"]}


def _facets(client: TestClient, household_id: str, **params: object) -> dict:
    r = client.get("/v1/assets/facets", params={"household_id": household_id, **params})
    assert r.status_code == 200, r.text
    body = r.json()
    assert "kind" in body, f"missing kind facet: {sorted(body.keys())}"
    return body


def _assert_agree(client: TestClient, asset_id: str, household_id: str, expected_kind: str) -> None:
    assert _item_kind(client, asset_id, household_id) == expected_kind
    assert asset_id in _list_ids(client, household_id, kind=expected_kind, limit=100)
    assert asset_id not in _list_ids(client, household_id, kind="__no_such_kind__", limit=100)
    facets = _facets(client, household_id)
    assert facets["kind"].get(expected_kind, 0) >= 1


def test_a_accepted_over_unknown(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Milk", asset_type="unknown")
        _classify(client, aid, hh, "food_beverages")
        _assert_agree(client, aid, hh, "food_beverages")


def test_b_accepted_beats_different_raw(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Tool Jar", asset_type="tool")
        _classify(client, aid, hh, "food_beverages")
        _assert_agree(client, aid, hh, "food_beverages")


def test_c_raw_only(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Chair", asset_type="furniture")
        _assert_agree(client, aid, hh, "furniture")


def test_d_neither_is_unknown(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Mystery", asset_type="unknown")
        _assert_agree(client, aid, hh, "unknown")


def test_e_reclassified_twice_newest_wins(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Rice", asset_type="unknown")
        _classify(client, aid, hh, "food_beverages")
        _classify(client, aid, hh, "medicine_pharma")
        _assert_agree(client, aid, hh, "medicine_pharma")


def test_f_proposed_does_not_beat_accepted(sg369_db) -> None:  # type: ignore[no-untyped-def]
    # Hand-made: the write path supersedes the old row, so accepted+proposed
    # coexisting cannot be reached via classify_asset alone.
    from app.models.assertion import Assertion

    session, hh, _ = sg369_db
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
        _assert_agree(client, aid, hh, "food_beverages")


def test_g_tie_breaker_higher_id(sg369_db) -> None:  # type: ignore[no-untyped-def]
    # Hand-made: the route cannot force two rows to share created_at.
    from app.models.assertion import Assertion

    session, hh, _ = sg369_db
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
        # SG-389: the catalog reads asset_kind; hand-made rows bypass the writer, so the test runs it
        from app.models.asset import Asset
        from app.services.asset_kind import refresh_asset_kind

        refresh_asset_kind(session, session.query(Asset).filter_by(id=aid).one())
        session.commit()
        _assert_agree(client, aid, hh, "medicine_pharma")


def test_h_retired_slug_still_counts(sg369_db) -> None:  # type: ignore[no-untyped-def]
    # Hand-made: canonical_category rejects slugs outside CATEGORIES.
    from app.models.assertion import Assertion

    session, hh, _ = sg369_db
    with TestClient(app) as client:
        aid = _create(client, hh, "Legacy", asset_type="unknown")
        session.add(
            Assertion(
                asset_id=aid,
                field_path=CLASS_FIELD,
                value_json=json.dumps(
                    {"category": "pantry_legacy", "label": "Legacy", "profile": {}}
                ),
                source_type="user",
                review_state="accepted",
            )
        )
        session.commit()
        # SG-389: the catalog reads asset_kind; hand-made rows bypass the writer, so the test runs it
        from app.models.asset import Asset
        from app.services.asset_kind import refresh_asset_kind

        refresh_asset_kind(session, session.query(Asset).filter_by(id=aid).one())
        session.commit()
        _assert_agree(client, aid, hh, "pantry_legacy")


def test_i_other_household_never_listed_or_counted(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, other = sg369_db
    with TestClient(app) as client:
        mine = _create(client, hh, "Mine", asset_type="unknown")
        _classify(client, mine, hh, "food_beverages")
        theirs = _create(client, other, "Theirs", asset_type="unknown")
        _classify(client, theirs, other, "food_beverages")
        assert mine in _list_ids(client, hh, kind="food_beverages", limit=100)
        assert theirs not in _list_ids(client, hh, kind="food_beverages", limit=100)
        facets_mine = _facets(client, hh)
        assert facets_mine["kind"].get("food_beverages", 0) == 1
        facets_other = _facets(client, other)
        assert facets_other["kind"].get("food_beverages", 0) == 1


def test_pagination_filters_before_limit(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        for i in range(10):
            aid = _create(client, hh, f"Classed {i}", asset_type="unknown")
            _classify(client, aid, hh, "food_beverages")
        for i in range(15):
            _create(client, hh, f"Raw {i}", asset_type="food_beverages")
        _create(client, hh, "Other", asset_type="tool")
        first = client.get(
            "/v1/assets",
            params={"household_id": hh, "kind": "food_beverages", "limit": 20},
        )
        assert first.status_code == 200, first.text
        b1 = first.json()
        assert len(b1["items"]) == 20, b1
        assert b1["next_cursor"] is not None
        assert all(row["kind"] == "food_beverages" for row in b1["items"])
        second = client.get(
            "/v1/assets",
            params={
                "household_id": hh,
                "kind": "food_beverages",
                "limit": 20,
                "cursor": b1["next_cursor"],
            },
        )
        assert second.status_code == 200, second.text
        b2 = second.json()
        assert len(b2["items"]) == 5, b2
        assert b2["next_cursor"] is None
        assert all(row["kind"] == "food_beverages" for row in b2["items"])
        seen = {r["id"] for r in b1["items"]} | {r["id"] for r in b2["items"]}
        assert len(seen) == 25


def test_kind_facet_live_gone_parity(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        live_ids = []
        for i in range(3):
            aid = _create(client, hh, f"Live {i}", asset_type="unknown")
            _classify(client, aid, hh, "food_beverages")
            live_ids.append(aid)
        gone_ids = []
        for i in range(2):
            aid = _create(client, hh, f"Gone {i}", asset_type="unknown")
            _classify(client, aid, hh, "food_beverages")
            gone_ids.append(aid)
        for gid in gone_ids:
            d = client.delete(f"/v1/assets/{gid}", params={"household_id": hh})
            assert d.status_code == 200, d.text
        default_facets = _facets(client, hh)
        assert default_facets["kind"].get("food_beverages", 0) == 3, default_facets
        archived_facets = _facets(client, hh, status="ARCHIVED")
        assert archived_facets["kind"].get("food_beverages", 0) == 2, archived_facets
        default_ids = set(_list_ids(client, hh, limit=100))
        assert set(live_ids) <= default_ids
        assert not (set(gone_ids) & default_ids)


def test_kind_batched_no_n_plus_one(sg369_db) -> None:  # type: ignore[no-untyped-def]
    _, hh, _ = sg369_db
    with TestClient(app) as client:
        for i in range(20):
            aid = _create(client, hh, f"Batch {i:02d}", asset_type="unknown")
            _classify(client, aid, hh, "food_beverages")
        from app.db import engine as _engine  # noqa: PLC0415

        seen: list[str] = []

        def _record(conn, cursor, statement, parameters, context, executemany):  # type: ignore[no-untyped-def]
            seen.append(statement)

        event.listen(_engine, "before_cursor_execute", _record)
        try:
            r = client.get("/v1/assets", params={"household_id": hh, "limit": 20})
            assert r.status_code == 200, r.text
            assert len(r.json()["items"]) == 20
            assert all(row["kind"] == "food_beverages" for row in r.json()["items"])
        finally:
            event.remove(_engine, "before_cursor_execute", _record)
        assertion_selects = [
            s for s in seen if s.lstrip().upper().startswith("SELECT") and "assertion" in s.lower()
        ]
        assert len(assertion_selects) <= 3, (
            f"N+1: {len(assertion_selects)} assertion SELECTs for 20 rows"
        )
