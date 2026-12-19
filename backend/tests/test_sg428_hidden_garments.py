"""SG-428 — with the Wardrobe switched off, only what the Wardrobe made is
hidden, and it is hidden on every item route.

R1 general part-word items stay visible with the switch off; R2 a Wardrobe
garment W hides from list/facets/search/module= and returns when the switch
flips on; R3 every mounted route whose path contains {asset_id} answers
404 "Asset not found" for W and writes nothing; R4 the same walk over
general shoes/food items never answers "Asset not found"; R5 a patched
colour still hides and another household's garment answers the same 404;
R6 the export still carries W; R7 the chat catalogue/unclassified count
leave W out; R8 no per-item queries and no dependency query with the
switch on.
"""

from __future__ import annotations

import re
import types
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.db import Base, get_db
from app.main import app
from app.models import Household

PARTS = ["top", "jacket", "bottom", "one-piece", "shoes", "accessory"]


def _set_flag(monkeypatch: pytest.MonkeyPatch, name: str, value: bool) -> None:
    if hasattr(settings, name):
        monkeypatch.setattr(settings, name, value)


def _wardrobe(monkeypatch: pytest.MonkeyPatch, value: bool) -> None:
    _set_flag(monkeypatch, "sg_wardrobe_enabled", value)


@pytest.fixture
def sg428_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    _wardrobe(monkeypatch, True)
    _set_flag(monkeypatch, "sg_consent", False)
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg428.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    h1 = Household(name="SG428 H1")
    h2 = Household(name="SG428 H2")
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
        yield {
            "client": TestClient(app),
            "session": session,
            "h1": h1.id,
            "h2": h2.id,
            "factory": factory,
            "engine": engine,
        }
    finally:
        app.dependency_overrides.pop(get_db, None)
        session.close()
        engine.dispose()


def _make_garment(client: TestClient, h: str, name: str = "SG428WardenTop",
                  part: str = "top", colour: str = "navy") -> str:
    r = client.post(
        f"/v1/wardrobe/garments?household_id={h}",
        json={"part": part, "colour": colour, "display_name": name},
    )
    assert r.status_code == 201, r.text
    return r.json()["id"]


def _make_general(client: TestClient, h: str, asset_type: str, name: str) -> str:
    r = client.post(
        f"/v1/assets?household_id={h}",
        json={"display_name": name, "asset_type": asset_type},
    )
    assert r.status_code == 201, r.text
    return r.json()["id"]


def _list_ids(client: TestClient, h: str, extra: str = "") -> list[str]:
    r = client.get(f"/v1/assets?household_id={h}&limit=100{extra}")
    assert r.status_code == 200, r.text
    return [it["id"] for it in r.json()["items"]]


def _detail(resp) -> str:
    try:
        return str(resp.json().get("detail", ""))
    except Exception:
        return resp.text[:200]


def _asset_routes() -> list[tuple[str, str]]:
    """Every (method, path template) with {asset_id}, flattened from app.routes."""
    out: list[tuple[str, str]] = []

    def walk(routes, prefix: str = "") -> None:
        for r in routes:
            if type(r).__name__ == "_IncludedRouter":
                walk(r.original_router.routes, prefix + (r.include_context.prefix or ""))
            else:
                path = getattr(r, "path", None)
                if path and "{asset_id}" in path:
                    for m in sorted(getattr(r, "methods", []) or []):
                        out.append((m.lower(), prefix + path))

    walk(app.routes)
    return out


def _call_route(client: TestClient, method: str, template: str, asset_id: str,
                h: str, bodies: dict) -> object:
    path = template.replace("{asset_id}", asset_id)
    path = path.replace("{location_id}", bodies["__location_id__"])
    path = path.replace("{relation_id}", "sg428-no-relation")
    url = f"{path}?household_id={h}"
    key = (method, template)
    if key in bodies:
        body = bodies[key]
    elif method in ("post", "patch", "put"):
        body = {}
    else:
        body = None
    fn = {"get": client.get, "post": client.post, "patch": client.patch,
          "delete": client.delete, "put": client.put}[method]
    if body is None:
        return fn(url)
    return fn(url, json=body)


def _walk_ctx(client: TestClient, h: str, other_id: str) -> dict:
    _set_flag_locations_relations()
    r = client.post(f"/v1/locations?household_id={h}", json={"name": "SG428 room"})
    assert r.status_code == 201, r.text
    loc_id = r.json()["id"]
    bodies = {
        "__location_id__": loc_id,
        ("patch", "/v1/assets/{asset_id}"): {"display_name": "SG428 renamed"},
        ("post", "/v1/assets/{asset_id}/merge"): {"merged_into": other_id},
        ("post", "/v1/assets/{asset_id}/gone"): {"reason": "used_up"},
        ("post", "/v1/assets/{asset_id}/evidence"): {"evidence_ids": ["sg428-no-evidence"]},
        ("post", "/v1/assets/{asset_id}/events"): {"type": "sg428test"},
        ("post", "/v1/assets/{asset_id}/locations"): {"location_id": loc_id},
        ("post", "/v1/assets/{asset_id}/relations"): {
            "to_asset_id": other_id, "relation_type": "related_to"},
        ("post", "/v1/plugins/expiry-tracker/assets/{asset_id}/classification"): {
            "category": "food_beverages"},
        ("post", "/v1/plugins/expiry-tracker/assets/{asset_id}/expiry"): {
            "expiry_date": "2027-06-01"},
        ("post", "/v1/plugins/expiry-tracker/assets/{asset_id}/opened"): {
            "opened_date": "2026-06-01"},
    }
    return bodies


_WALK_MONKEYPATCH: pytest.MonkeyPatch | None = None


def _set_flag_locations_relations() -> None:
    if _WALK_MONKEYPATCH is not None:
        _set_flag(_WALK_MONKEYPATCH, "sg_locations_enabled", True)
        _set_flag(_WALK_MONKEYPATCH, "sg_relations_enabled", True)


def test_r1_general_part_items_visible_switch_off(sg428_db, monkeypatch) -> None:
    c: TestClient = sg428_db["client"]
    h1 = sg428_db["h1"]
    _wardrobe(monkeypatch, False)
    ids: dict[str, str] = {}
    names: dict[str, str] = {}
    for part in PARTS:
        tag = re.sub(r"[^A-Za-z0-9]", "", part).capitalize()
        names[part] = f"SG428{tag}Item"
        ids[part] = _make_general(c, h1, part, names[part])
    listed = _list_ids(c, h1)
    for part in PARTS:
        assert ids[part] in listed, part
    r = c.get(f"/v1/assets/facets?household_id={h1}")
    assert r.status_code == 200, r.text
    counts = r.json()["asset_type"]
    for part in PARTS:
        assert counts.get(part, 0) >= 1, part
    for part in PARTS:
        found = _list_ids(c, h1, f"&q={names[part]}")
        assert ids[part] in found, part
        assert c.get(f"/v1/assets/{ids[part]}?household_id={h1}").status_code == 200
    global _WALK_MONKEYPATCH
    _WALK_MONKEYPATCH = monkeypatch


def test_r2_garment_hidden_switch_off_shown_switch_on(sg428_db, monkeypatch) -> None:
    c: TestClient = sg428_db["client"]
    h1 = sg428_db["h1"]
    w = _make_garment(c, h1)
    gen = _make_general(c, h1, "top", "SG428GeneralTop")
    _wardrobe(monkeypatch, False)
    assert w not in _list_ids(c, h1)
    assert gen in _list_ids(c, h1)
    r = c.get(f"/v1/assets/facets?household_id={h1}")
    assert r.status_code == 200, r.text
    assert r.json()["kind"].get("top", 0) == 1
    assert w not in _list_ids(c, h1, "&q=SG428WardenTop")
    clothing = _list_ids(c, h1, "&module=clothing")
    assert gen in clothing
    assert w not in clothing
    assert c.get(f"/v1/assets/{w}?household_id={h1}").status_code == 404
    _wardrobe(monkeypatch, True)
    assert w in _list_ids(c, h1)
    assert c.get(f"/v1/assets/{w}?household_id={h1}").status_code == 200


def test_r3_every_asset_route_404_for_hidden(sg428_db, monkeypatch) -> None:
    global _WALK_MONKEYPATCH
    _WALK_MONKEYPATCH = monkeypatch
    from app.models.assertion import Assertion
    from app.models.asset import Asset
    from app.models.audit_event import AuditEvent

    c: TestClient = sg428_db["client"]
    h1 = sg428_db["h1"]
    factory = sg428_db["factory"]
    w = _make_garment(c, h1)
    other = _make_general(c, h1, "product", "SG428 OtherItem")
    bodies = _walk_ctx(c, h1, other)
    # Locations/relations switches OFF for the walk: the hidden dependency
    # must still answer "Asset not found" before those routers' own switches.
    _set_flag(monkeypatch, "sg_locations_enabled", False)
    _set_flag(monkeypatch, "sg_relations_enabled", False)
    _wardrobe(monkeypatch, False)
    s = factory()
    try:
        before_version = s.query(Asset).filter_by(id=w).one().version
        before_assertions = s.query(Assertion).filter_by(asset_id=w).count()
        before_audits = s.query(AuditEvent).filter_by(entity_id=w).count()
    finally:
        s.close()
    routes = _asset_routes()
    walked = 0
    for method, template in routes:
        resp = _call_route(c, method, template, w, h1, bodies)
        walked += 1
        assert resp.status_code == 404, (method, template, resp.status_code, resp.text[:200])
        assert _detail(resp) == "Asset not found", (method, template, _detail(resp))
    assert walked > 20, walked
    assert walked == 24, walked
    s = factory()
    try:
        assert s.query(Asset).filter_by(id=w).one().version == before_version
        assert s.query(Assertion).filter_by(asset_id=w).count() == before_assertions
        assert s.query(AuditEvent).filter_by(entity_id=w).count() == before_audits
    finally:
        s.close()


def test_r4_control_items_never_asset_not_found(sg428_db, monkeypatch) -> None:
    global _WALK_MONKEYPATCH
    _WALK_MONKEYPATCH = monkeypatch
    c: TestClient = sg428_db["client"]
    h1 = sg428_db["h1"]
    other = _make_general(c, h1, "product", "SG428 WinnerItem")
    bodies = _walk_ctx(c, h1, other)
    w = _make_garment(c, h1)
    _wardrobe(monkeypatch, False)
    routes = _asset_routes()
    assert len(routes) > 20
    n = 0
    for method, template in routes:
        for asset_type, label in (("shoes", "shoes"), ("food_beverages", "food")):
            n += 1
            fresh = _make_general(c, h1, asset_type, f"SG428Ctrl{label}{n}")
            resp = _call_route(c, method, template, fresh, h1, bodies)
            bad = resp.status_code == 404 and _detail(resp) == "Asset not found"
            assert not bad, (method, template, label, resp.status_code, resp.text[:200])
    _wardrobe(monkeypatch, True)
    assert c.get(f"/v1/assets/{w}?household_id={h1}").status_code == 200


def test_r5_patched_colour_and_other_household(sg428_db, monkeypatch) -> None:
    from app.models.assertion import Assertion

    c: TestClient = sg428_db["client"]
    h1, h2 = sg428_db["h1"], sg428_db["h2"]
    factory = sg428_db["factory"]
    w = _make_garment(c, h1)
    first_id = None
    s = factory()
    try:
        rows = (
            s.query(Assertion)
            .filter_by(asset_id=w, field_path="plugin:wardrobe/colour")
            .order_by(Assertion.created_at, Assertion.id)
            .all()
        )
        first_id = rows[0].id
    finally:
        s.close()
    r = c.patch(f"/v1/wardrobe/garments/{w}?household_id={h1}", json={"colour": "red"})
    assert r.status_code == 200, r.text
    s = factory()
    try:
        first = s.query(Assertion).filter_by(id=first_id).one()
        assert first.review_state == "superseded"
    finally:
        s.close()
    other = _make_garment(c, h2, name="SG428OtherTop")
    _wardrobe(monkeypatch, False)
    assert w not in _list_ids(c, h1)
    r = c.get(f"/v1/assets/{w}?household_id={h1}")
    assert r.status_code == 404 and _detail(r) == "Asset not found", r.text
    for hh in (h1, h2):
        r = c.get(f"/v1/assets/{other}?household_id={hh}")
        assert r.status_code == 404 and _detail(r) == "Asset not found", (hh, r.text)


def test_r6_export_still_carries_hidden(sg428_db, monkeypatch) -> None:
    c: TestClient = sg428_db["client"]
    h1 = sg428_db["h1"]
    w = _make_garment(c, h1)
    _wardrobe(monkeypatch, False)
    r = c.get(f"/v1/export?household_id={h1}")
    assert r.status_code == 200, r.text
    body = r.json()
    row = [a for a in body["assets"] if a["id"] == w]
    assert row and row[0]["module"] == "clothing", row
    assert any(
        a["asset_id"] == w and a["field_path"] == "plugin:wardrobe/colour"
        for a in body["assertions"]
    )


def test_r7_chat_leaves_hidden_out(sg428_db, monkeypatch) -> None:
    from app.services.chat.service import _unclassified_count, build_catalog

    c: TestClient = sg428_db["client"]
    h1 = sg428_db["h1"]
    factory = sg428_db["factory"]
    w = _make_garment(c, h1)
    shoes = _make_general(c, h1, "shoes", "SG428 ShoesGeneral")
    _wardrobe(monkeypatch, False)
    s = factory()
    try:
        assert _unclassified_count(s, h1) == 1
        catalogue = build_catalog(s, h1, "food")
        assert w not in [e["id"] for e in catalogue]
        assert shoes in _list_ids(c, h1)
    finally:
        s.close()


def test_r8_query_counts(sg428_db, monkeypatch) -> None:
    c: TestClient = sg428_db["client"]
    h1 = sg428_db["h1"]
    engine = sg428_db["engine"]
    factory = sg428_db["factory"]
    statements: list[str] = []

    @event.listens_for(engine, "before_cursor_execute")
    def _count(conn, cursor, statement, parameters, context, executemany):
        statements.append(statement)

    try:
        general = _make_general(c, h1, "product", "SG428CountOne")
        _wardrobe(monkeypatch, False)
        statements.clear()
        assert c.get(f"/v1/assets?household_id={h1}&limit=100").status_code == 200
        count_one = len(statements)
        for i in range(19):
            _make_general(c, h1, "product", f"SG428CountX{i}")
        statements.clear()
        assert c.get(f"/v1/assets?household_id={h1}&limit=100").status_code == 200
        count_twenty = len(statements)
        assert count_one == count_twenty, (count_one, count_twenty)

        from app.api.hidden_garments import reject_hidden_garment

        s = factory()
        try:
            req = types.SimpleNamespace(path_params={"asset_id": general})
            _wardrobe(monkeypatch, True)
            statements.clear()
            assert reject_hidden_garment(req, s) is None
            assert len(statements) == 0, statements
            _wardrobe(monkeypatch, False)
            statements.clear()
            assert reject_hidden_garment(req, s) is None
            assert len(statements) == 1, statements
            no_param = types.SimpleNamespace(path_params={})
            statements.clear()
            assert reject_hidden_garment(no_param, s) is None
            assert len(statements) == 0, statements
        finally:
            s.close()
    finally:
        event.remove(engine, "before_cursor_execute", _count)
