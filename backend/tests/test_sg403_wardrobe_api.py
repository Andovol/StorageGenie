"""SG-403 W-b1 — hidden Wardrobe API (flag-gated), tests first.

R1 flag off -> 404 each; R2 palette exact; R3 create 201 shape + kind/assertions;
R4 validation 422 + unknown household 404; R5 list scope/order/filters;
R6 read one; R7 never Pantry/expiry, visible under module=clothing.
No import of the new modules at collection: pre-G3 the routes simply 404.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.db import Base, get_db
from app.main import app
from app.models import Household

PALETTE = [
    "black", "white", "grey", "navy", "blue", "light-blue",
    "green", "olive", "yellow", "orange", "red", "pink",
    "purple", "brown", "beige", "cream",
]


def _set_flag(monkeypatch: pytest.MonkeyPatch, value: bool) -> None:
    if hasattr(settings, "sg_wardrobe_enabled"):
        monkeypatch.setattr(settings, "sg_wardrobe_enabled", value)


@pytest.fixture
def sg403_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    _set_flag(monkeypatch, True)
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg403.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    h1 = Household(name="SG403 H1")
    h2 = Household(name="SG403 H2")
    session.add_all([h1, h2])
    session.commit()

    def override_get_db():
        s: Session = factory()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        client = TestClient(app)
        # Users through the existing route (packet requirement).
        r = client.post(f"/v1/households/{h1.id}/users", json={"display_name": "Alice"})
        assert r.status_code == 201, r.text
        u1 = r.json()["id"]
        r = client.post(f"/v1/households/{h2.id}/users", json={"display_name": "Bob"})
        assert r.status_code == 201, r.text
        u2 = r.json()["id"]
        yield {"client": client, "session": session, "h1": h1.id, "h2": h2.id,
               "u1": u1, "u2": u2, "factory": factory}
    finally:
        app.dependency_overrides.pop(get_db, None)
        session.close()
        engine.dispose()


def _asset_count(factory) -> int:
    from app.models.asset import Asset

    s = factory()
    try:
        return s.query(Asset).count()
    finally:
        s.close()


def test_r1_flag_off_404(sg403_db, monkeypatch: pytest.MonkeyPatch) -> None:
    _set_flag(monkeypatch, False)
    c: TestClient = sg403_db["client"]
    h1 = sg403_db["h1"]
    assert c.get("/v1/wardrobe/palette").status_code == 404
    assert c.post(f"/v1/wardrobe/garments?household_id={h1}", json={"part": "top", "colour": "navy"}).status_code == 404
    assert c.get(f"/v1/wardrobe/garments?household_id={h1}").status_code == 404
    assert c.get(f"/v1/wardrobe/garments/anything?household_id={h1}").status_code == 404


def test_r2_palette_exact(sg403_db) -> None:
    c: TestClient = sg403_db["client"]
    r = c.get("/v1/wardrobe/palette")
    assert r.status_code == 200, r.text
    assert r.json()["items"] == PALETTE


def test_r3_create_full_shape(sg403_db) -> None:
    from app.models.asset_kind import AssetKind
    from app.models.assertion import Assertion

    c: TestClient = sg403_db["client"]
    h1, u1 = sg403_db["h1"], sg403_db["u1"]
    factory = sg403_db["factory"]
    body = {"part": "top", "colour": "navy", "colour2": "white", "size": "M",
            "wearer_id": u1, "display_name": "Shirt"}
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}", json=body)
    assert r.status_code == 201, r.text
    data = r.json()
    assert data["display_name"] == "Shirt"
    assert data["part"] == "top"
    assert data["colour"] == "navy"
    assert data["colour2"] == "white"
    assert data["size"] == "M"
    assert data["wearer_id"] == u1
    assert "id" in data
    assert data["sources"] == {"colour": "user", "colour2": "user", "size": "user", "wearer_id": "user"}
    gid = data["id"]
    s = factory()
    try:
        kind_row = s.query(AssetKind).filter_by(asset_id=gid).one()
        assert kind_row.kind == "top"
        assert kind_row.module == "clothing"
        rows = s.query(Assertion).filter(
            Assertion.asset_id == gid, Assertion.review_state == "accepted").all()
        by_field = {row.field_path: row for row in rows}
        assert by_field["plugin:wardrobe/colour"] is not None
        assert by_field["plugin:wardrobe/colour2"] is not None
        assert by_field["plugin:wardrobe/size"] is not None
        assert by_field["plugin:wardrobe/wearer"] is not None
        import json as _json
        assert _json.loads(by_field["plugin:wardrobe/colour"].value_json) == "navy"
        assert _json.loads(by_field["plugin:wardrobe/wearer"].value_json) == u1
        assert all(row.source_type == "user" for row in rows
                   if row.field_path.startswith("plugin:wardrobe/"))
    finally:
        s.close()


def test_r3_display_name_optional(sg403_db) -> None:
    c: TestClient = sg403_db["client"]
    h1 = sg403_db["h1"]
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}", json={"part": "shoes", "colour": "black"})
    assert r.status_code == 201, r.text
    data = r.json()
    assert data["display_name"] is None
    assert data["part"] == "shoes"
    assert data["colour"] == "black"
    assert data["colour2"] is None
    assert data["size"] is None
    assert data["wearer_id"] is None
    assert data["sources"] == {"colour": "user"}


def test_r4_validation_422_nothing_written(sg403_db) -> None:
    c: TestClient = sg403_db["client"]
    h1, h2 = sg403_db["h1"], sg403_db["h2"]
    u2 = sg403_db["u2"]
    factory = sg403_db["factory"]
    bad_bodies = [
        {"part": "hat", "colour": "navy"},
        {"part": "top", "colour": "magenta"},
        {"part": "top", "colour": "navy", "colour2": "magenta"},
        {"part": "top", "colour": "navy", "size": "1234567890123"},
        {"part": "top", "colour": "navy", "wearer_id": u2},
        {"part": "top", "colour": "navy", "wearer_id": "no-such-user"},
        {"part": "top"},
    ]
    for body in bad_bodies:
        before = _asset_count(factory)
        r = c.post(f"/v1/wardrobe/garments?household_id={h1}", json=body)
        assert r.status_code == 422, (body, r.status_code, r.text)
        assert _asset_count(factory) == before


def test_r4_unknown_household_404(sg403_db) -> None:
    c: TestClient = sg403_db["client"]
    r = c.post("/v1/wardrobe/garments?household_id=no-such-hh", json={"part": "top", "colour": "navy"})
    assert r.status_code == 404, r.text
    r = c.get("/v1/wardrobe/garments?household_id=no-such-hh")
    assert r.status_code == 404, r.text


def test_r5_list_scope_order_filters(sg403_db) -> None:
    c: TestClient = sg403_db["client"]
    h1, h2 = sg403_db["h1"], sg403_db["h2"]
    u1 = sg403_db["u1"]
    # food item of h1 (must be absent from wardrobe list)
    r = c.post(f"/v1/assets?household_id={h1}", json={"display_name": "Milk", "asset_type": "product"})
    assert r.status_code == 201, r.text
    food_id = r.json()["id"]
    # garment of other household (must be absent)
    r = c.post(f"/v1/wardrobe/garments?household_id={h2}",
               json={"part": "top", "colour": "blue", "display_name": "Other"})
    assert r.status_code == 201, r.text
    other_gid = r.json()["id"]
    # three garments of h1 in order
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "top", "colour": "navy", "colour2": "white", "size": "M",
                     "wearer_id": u1, "display_name": "G1"})
    assert r.status_code == 201, r.text
    g1 = r.json()["id"]
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "bottom", "colour": "black", "size": "L", "display_name": "G2"})
    assert r.status_code == 201, r.text
    g2 = r.json()["id"]
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "jacket", "colour": "red", "colour2": "navy", "display_name": "G3"})
    assert r.status_code == 201, r.text
    g3 = r.json()["id"]

    r = c.get(f"/v1/wardrobe/garments?household_id={h1}")
    assert r.status_code == 200, r.text
    ids = [it["id"] for it in r.json()["items"]]
    assert ids == [g3, g2, g1]
    assert food_id not in ids
    assert other_gid not in ids

    def _ids(qs: str):
        rr = c.get(f"/v1/wardrobe/garments?household_id={h1}&{qs}")
        assert rr.status_code == 200, rr.text
        return [it["id"] for it in rr.json()["items"]]

    assert _ids("part=top") == [g1]
    assert _ids("colour=navy") == [g3, g1]
    assert _ids(f"wearer={u1}") == [g1]
    assert _ids("wearer=unassigned") == [g3, g2]


def test_r6_read_one(sg403_db) -> None:
    c: TestClient = sg403_db["client"]
    h1, h2 = sg403_db["h1"], sg403_db["h2"]
    u1 = sg403_db["u1"]
    r = c.post(f"/v1/assets?household_id={h1}", json={"display_name": "Milk", "asset_type": "product"})
    assert r.status_code == 201, r.text
    food_id = r.json()["id"]
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "top", "colour": "navy", "wearer_id": u1, "display_name": "Shirt"})
    assert r.status_code == 201, r.text
    gid = r.json()["id"]
    created = r.json()
    r = c.post(f"/v1/wardrobe/garments?household_id={h2}",
               json={"part": "shoes", "colour": "black"})
    assert r.status_code == 201, r.text
    other_gid = r.json()["id"]

    r = c.get(f"/v1/wardrobe/garments/{gid}?household_id={h1}")
    assert r.status_code == 200, r.text
    data = r.json()
    for key in ("id", "display_name", "part", "colour", "colour2", "size", "wearer_id", "sources"):
        assert key in data
    assert data == created
    assert c.get(f"/v1/wardrobe/garments/{food_id}?household_id={h1}").status_code == 404
    assert c.get(f"/v1/wardrobe/garments/{other_gid}?household_id={h1}").status_code == 404


def test_r7_never_pantry_or_expiry(sg403_db) -> None:
    c: TestClient = sg403_db["client"]
    h1, u1 = sg403_db["h1"], sg403_db["u1"]
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "top", "colour": "navy", "wearer_id": u1, "display_name": "Shirt"})
    assert r.status_code == 201, r.text
    gid = r.json()["id"]
    r = c.get(f"/v1/plugins/expiry-tracker/status?household_id={h1}")
    assert r.status_code == 200, r.text
    assert gid not in r.text
    r = c.get(f"/v1/assets?household_id={h1}&module=pantry")
    assert r.status_code == 200, r.text
    assert gid not in [it["id"] for it in r.json()["items"]]
    r = c.get(f"/v1/assets?household_id={h1}&module=clothing")
    assert r.status_code == 200, r.text
    assert gid in [it["id"] for it in r.json()["items"]]
