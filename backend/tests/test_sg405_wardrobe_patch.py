"""SG-405 W-b2 — edit a garment, one commit, hidden from general catalog (tests first)."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.db import Base, get_db
from app.main import app
from app.models import Household


def _set_flag(monkeypatch: pytest.MonkeyPatch, value: bool) -> None:
    if hasattr(settings, "sg_wardrobe_enabled"):
        monkeypatch.setattr(settings, "sg_wardrobe_enabled", value)


@pytest.fixture
def sg405_db(tmp_path, monkeypatch: pytest.MonkeyPatch):
    _set_flag(monkeypatch, True)
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg405.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    h1 = Household(name="SG405 H1")
    h2 = Household(name="SG405 H2")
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


def _mk_garment(client: TestClient, h: str, body: dict | None = None) -> dict:
    base = {"part": "top", "colour": "navy", "colour2": "white",
            "size": "M", "display_name": "Shirt"}
    if body:
        base.update(body)
    r = client.post(f"/v1/wardrobe/garments?household_id={h}", json=base)
    assert r.status_code == 201, r.text
    return r.json()


def _accepted_counts(factory, gid: str) -> dict[str, int]:
    from app.models.assertion import Assertion
    s = factory()
    try:
        rows = s.query(Assertion).filter(
            Assertion.asset_id == gid, Assertion.review_state == "accepted").all()
        out: dict[str, int] = {}
        for row in rows:
            out[row.field_path] = out.get(row.field_path, 0) + 1
        return out
    finally:
        s.close()


def _asset_version(factory, gid: str) -> int:
    from app.models.asset import Asset
    s = factory()
    try:
        return int(s.query(Asset).filter_by(id=gid).one().version)
    finally:
        s.close()


def test_p1_flag_off_404(sg405_db, monkeypatch: pytest.MonkeyPatch) -> None:
    _set_flag(monkeypatch, False)
    c: TestClient = sg405_db["client"]
    h1 = sg405_db["h1"]
    assert c.patch(f"/v1/wardrobe/garments/anything?household_id={h1}",
                   json={"size": "L"}).status_code == 404


def test_p2_patch_facts_version(sg405_db) -> None:
    c: TestClient = sg405_db["client"]
    h1, u1 = sg405_db["h1"], sg405_db["u1"]
    factory = sg405_db["factory"]
    body = {"part": "top", "colour": "navy", "colour2": "white",
            "size": "M", "wearer_id": u1, "display_name": "Shirt"}
    created = _mk_garment(c, h1, body)
    assert "version" in created, "POST returns version"
    assert created["version"] == 1
    gid = created["id"]
    r = c.get(f"/v1/wardrobe/garments/{gid}?household_id={h1}")
    assert r.status_code == 200, r.text
    assert r.json()["version"] == 1
    assert r.json() == {**created}
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"colour": "red", "size": "L"})
    assert r.status_code == 200, r.text
    data = r.json()
    for key in ("id", "display_name", "part", "colour", "colour2",
                "size", "wearer_id", "sources", "version"):
        assert key in data, f"missing {key}"
    assert data["colour"] == "red"
    assert data["size"] == "L"
    assert data["part"] == "top"
    assert data["colour2"] == "white"
    assert data["wearer_id"] == u1
    assert data["display_name"] == "Shirt"
    assert data["version"] == 2, "fact-only edit bumps version by exactly one"
    counts = _accepted_counts(factory, gid)
    for fp in ("plugin:wardrobe/colour", "plugin:wardrobe/colour2",
               "plugin:wardrobe/size", "plugin:wardrobe/wearer"):
        assert counts.get(fp, 0) == 1, f"{fp} has exactly one accepted"


def test_p3_patch_part_moves_kind(sg405_db) -> None:
    from app.models.assertion import Assertion
    from app.models.asset_kind import AssetKind
    c: TestClient = sg405_db["client"]
    h1 = sg405_db["h1"]
    factory = sg405_db["factory"]
    created = _mk_garment(c, h1, {"part": "top", "colour": "navy"})
    gid = created["id"]
    v0 = _asset_version(factory, gid)
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"part": "jacket"})
    assert r.status_code == 200, r.text
    assert r.json()["part"] == "jacket"
    s = factory()
    try:
        kind_row = s.query(AssetKind).filter_by(asset_id=gid).one()
        assert kind_row.kind == "jacket"
        assert kind_row.module == "clothing"
        v1 = _asset_version(factory, gid)
        assert v1 == v0 + 1
        rows = s.query(Assertion).filter(
            Assertion.asset_id == gid, Assertion.field_path == "asset_type").all()
        accepted = [x for x in rows if x.review_state == "accepted"]
        assert len(accepted) == 1 and "jacket" in accepted[0].value_json
        assert any(x.review_state == "superseded" for x in rows)
    finally:
        s.close()


def test_p4_clearing(sg405_db) -> None:
    from app.models.assertion import Assertion
    c: TestClient = sg405_db["client"]
    h1, u1 = sg405_db["h1"], sg405_db["u1"]
    factory = sg405_db["factory"]
    created = _mk_garment(c, h1, {"part": "top", "colour": "navy",
                                  "colour2": "white", "size": "M",
                                  "wearer_id": u1})
    gid = created["id"]
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"wearer_id": None})
    assert r.status_code == 200, r.text
    assert r.json()["wearer_id"] is None
    assert "wearer_id" not in r.json()["sources"]
    s = factory()
    try:
        left = s.query(Assertion).filter(
            Assertion.asset_id == gid,
            Assertion.field_path == "plugin:wardrobe/wearer",
            Assertion.review_state == "accepted").all()
        assert left == []
    finally:
        s.close()
    r = c.get(f"/v1/wardrobe/garments?household_id={h1}&wearer=unassigned")
    assert r.status_code == 200, r.text
    assert gid in [it["id"] for it in r.json()["items"]]
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"colour2": None})
    assert r.status_code == 200, r.text
    assert r.json()["colour2"] is None
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"size": None})
    assert r.status_code == 200, r.text
    assert r.json()["size"] is None
    # absent stays
    created2 = _mk_garment(c, h1, {"part": "bottom", "colour": "black",
                                   "wearer_id": u1, "size": "M"})
    gid2 = created2["id"]
    r = c.patch(f"/v1/wardrobe/garments/{gid2}?household_id={h1}",
                json={"size": "S"})
    assert r.status_code == 200, r.text
    assert r.json()["size"] == "S"
    assert r.json()["wearer_id"] == u1


def test_p5_validation_422_nothing_written(sg405_db) -> None:
    c: TestClient = sg405_db["client"]
    h1, u2 = sg405_db["h1"], sg405_db["u2"]
    factory = sg405_db["factory"]
    created = _mk_garment(c, h1, {"part": "top", "colour": "navy",
                                  "colour2": "white", "size": "M"})
    gid = created["id"]
    bad = [
        {"part": "hat"},
        {"part": "product"},
        {"part": None},
        {"colour": None},
        {"colour": "magenta"},
        {"colour2": "magenta"},
        {"size": "1234567890123"},
        {"wearer_id": u2},
        {"wearer_id": "no-such-user"},
    ]
    for body in bad:
        v0 = _asset_version(factory, gid)
        from app.models.assertion import Assertion
        s = factory()
        try:
            n0 = s.query(Assertion).filter(Assertion.asset_id == gid).count()
        finally:
            s.close()
        r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}", json=body)
        assert r.status_code == 422, (body, r.status_code, r.text)
        assert _asset_version(factory, gid) == v0
        s = factory()
        try:
            assert s.query(Assertion).filter(Assertion.asset_id == gid).count() == n0
        finally:
            s.close()


def test_p6_404s(sg405_db) -> None:
    c: TestClient = sg405_db["client"]
    h1, h2 = sg405_db["h1"], sg405_db["h2"]
    r = c.post(f"/v1/assets?household_id={h1}",
               json={"display_name": "Milk", "asset_type": "product"})
    assert r.status_code == 201, r.text
    food_id = r.json()["id"]
    assert c.patch(f"/v1/wardrobe/garments/{food_id}?household_id={h1}",
                   json={"size": "L"}).status_code == 404
    other = _mk_garment(c, h2, {"part": "top", "colour": "blue"})
    assert c.patch(f"/v1/wardrobe/garments/{other['id']}?household_id={h1}",
                   json={"size": "L"}).status_code == 404
    assert c.patch("/v1/wardrobe/garments/no-such-garment?household_id=" + h1,
                   json={"size": "L"}).status_code == 404
    mine = _mk_garment(c, h1, {"part": "top", "colour": "navy"})
    assert c.patch(f"/v1/wardrobe/garments/{mine['id']}?household_id=no-such-hh",
                   json={"size": "L"}).status_code == 404


def test_p7_one_commit_on_create(sg405_db, monkeypatch: pytest.MonkeyPatch) -> None:
    import app.services.wardrobe as wardrobe
    from app.models.assertion import Assertion
    from app.models.asset import Asset
    from app.models.asset_kind import AssetKind
    factory = sg405_db["factory"]
    h1 = sg405_db["h1"]
    s0 = factory()
    try:
        a0 = s0.query(Asset).count()
        k0 = s0.query(AssetKind).count()
        n0 = s0.query(Assertion).count()
    finally:
        s0.close()
    calls = {"n": 0}
    real = wardrobe.upsert_assertion

    def flaky(*a, **k):
        calls["n"] += 1
        if calls["n"] == 2:
            raise RuntimeError("SG405 P7 boom")
        return real(*a, **k)

    monkeypatch.setattr(wardrobe, "upsert_assertion", flaky)
    db = factory()
    try:
        with pytest.raises(RuntimeError):
            wardrobe.create_garment(db, h1, "top", "navy", "white", "M", None, "Shirt")
        db.rollback()
    finally:
        db.close()
    s1 = factory()
    try:
        assert s1.query(Asset).count() == a0, "one commit: no new asset"
        assert s1.query(AssetKind).count() == k0, "one commit: no new kind row"
        assert s1.query(Assertion).count() == n0, "one commit: no new assertion"
    finally:
        s1.close()


def test_p8_one_commit_on_patch(sg405_db, monkeypatch: pytest.MonkeyPatch) -> None:
    import app.services.wardrobe as wardrobe
    from app.models.assertion import Assertion
    from app.models.asset import Asset
    from app.models.asset_kind import AssetKind
    c: TestClient = sg405_db["client"]
    h1 = sg405_db["h1"]
    factory = sg405_db["factory"]
    created = _mk_garment(c, h1, {"part": "top", "colour": "navy",
                                  "colour2": "white", "size": "M"})
    gid = created["id"]
    s = factory()
    try:
        before_part = s.query(Asset).filter_by(id=gid).one().asset_type
        before_ver = int(s.query(Asset).filter_by(id=gid).one().version)
        before_kind = s.query(AssetKind).filter_by(asset_id=gid).one().kind
        before_n = s.query(Assertion).filter(Assertion.asset_id == gid).count()
    finally:
        s.close()
    calls = {"n": 0}
    real = wardrobe.upsert_assertion

    def flaky(*a, **k):
        calls["n"] += 1
        if calls["n"] == 2:
            raise RuntimeError("SG405 P8 boom")
        return real(*a, **k)

    monkeypatch.setattr(wardrobe, "upsert_assertion", flaky)
    db = factory()
    try:
        with pytest.raises(RuntimeError):
            wardrobe.update_garment(db, h1, gid,
                                    {"part": "jacket", "colour": "red", "size": "L"})
        db.rollback()
    finally:
        db.close()
    s = factory()
    try:
        assert s.query(Asset).filter_by(id=gid).one().asset_type == before_part
        assert int(s.query(Asset).filter_by(id=gid).one().version) == before_ver
        assert s.query(AssetKind).filter_by(asset_id=gid).one().kind == before_kind
        assert s.query(Assertion).filter(Assertion.asset_id == gid).count() == before_n
    finally:
        s.close()


def test_p9_catalog_hidden(sg405_db, monkeypatch: pytest.MonkeyPatch) -> None:
    from app.models.asset_kind import AssetKind
    c: TestClient = sg405_db["client"]
    h1 = sg405_db["h1"]
    factory = sg405_db["factory"]
    g = _mk_garment(c, h1, {"part": "top", "colour": "navy"})
    gid = g["id"]
    r = c.post(f"/v1/assets?household_id={h1}",
               json={"display_name": "Milk", "asset_type": "product"})
    assert r.status_code == 201, r.text
    food_id = r.json()["id"]
    r = c.post(f"/v1/assets?household_id={h1}",
               json={"display_name": "Wrench", "asset_type": "tool"})
    assert r.status_code == 201, r.text
    norow_id = r.json()["id"]
    s = factory()
    try:
        s.query(AssetKind).filter_by(asset_id=norow_id).delete()
        s.commit()
    finally:
        s.close()
    _set_flag(monkeypatch, False)
    r = c.get(f"/v1/assets?household_id={h1}")
    assert r.status_code == 200, r.text
    ids = [x["id"] for x in r.json()["items"]]
    assert food_id in ids and norow_id in ids and gid not in ids
    r = c.get(f"/v1/assets?household_id={h1}&module=clothing")
    assert r.status_code == 200, r.text
    assert r.json()["items"] == []
    r = c.get(f"/v1/assets/facets?household_id={h1}")
    assert r.status_code == 200, r.text
    f = r.json()
    assert f["asset_type"] == {"product": 1, "tool": 1}
    assert f["status"] == {"ACTIVE": 2}
    assert f["has_evidence"] == {"with": 0, "without": 2}
    assert f["kind"] == {"product": 1, "tool": 1}
    _set_flag(monkeypatch, True)
    r = c.get(f"/v1/assets?household_id={h1}")
    assert r.status_code == 200, r.text
    assert gid in [x["id"] for x in r.json()["items"]]
    r = c.get(f"/v1/assets?household_id={h1}&module=clothing")
    assert r.status_code == 200, r.text
    assert [x["id"] for x in r.json()["items"]] == [gid]


def test_p11_concurrency(sg405_db) -> None:
    c: TestClient = sg405_db["client"]
    h1 = sg405_db["h1"]
    factory = sg405_db["factory"]
    created = _mk_garment(c, h1, {"part": "top", "colour": "navy"})
    gid = created["id"]
    r = c.get(f"/v1/wardrobe/garments/{gid}?household_id={h1}")
    cur = r.json()["version"]
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"size": "L"}, headers={"If-Match": str(cur)})
    assert r.status_code == 200, r.text
    assert r.json()["version"] == cur + 1
    v1 = r.json()["version"]
    v0_before_stale = v1
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"size": "S"}, headers={"If-Match": str(cur)})
    assert r.status_code == 409, r.text
    assert _asset_version(factory, gid) == v0_before_stale
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"size": "S"}, headers={"If-Match": "abc"})
    assert r.status_code == 422, r.text
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"size": "XL"})
    assert r.status_code == 200, r.text
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}", json={})
    assert r.status_code == 422, r.text


def test_p10_existing_callers_unchanged(sg405_db) -> None:
    from app.models.asset import Asset
    c: TestClient = sg405_db["client"]
    h1 = sg405_db["h1"]
    factory = sg405_db["factory"]
    r = c.post(f"/v1/assets?household_id={h1}",
               json={"display_name": "Beans", "asset_type": "product"})
    assert r.status_code == 201, r.text
    fid = r.json()["id"]
    s = factory()
    try:
        assert s.query(Asset).filter_by(id=fid).one().display_name == "Beans"
    finally:
        s.close()
    r = c.patch(f"/v1/assets/{fid}?household_id={h1}",
                json={"display_name": "Beans2"})
    assert r.status_code == 200, r.text
    s = factory()
    try:
        assert s.query(Asset).filter_by(id=fid).one().display_name == "Beans2"
    finally:
        s.close()
