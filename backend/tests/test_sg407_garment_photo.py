"""SG-407 W-c1 — a garment carries its photo and crop (API), tests first.

C1 create with photo+crop; C2 photo without crop / neither; C3 validation 422
with nothing written (incl. I104 shared-sha boundary); C4 patch photo/crop;
C5 list/get return photo with one batched assertion read; C6 no bare asserts
(I102) + SG-405 P2-P4 still pass (gate); C7 flag off -> 404.
"""

from __future__ import annotations

import io

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.db import Base, get_db
from app.main import app
from app.models import Household


def _set_flag(monkeypatch: pytest.MonkeyPatch, value: bool) -> None:
    if hasattr(settings, "sg_wardrobe_enabled"):
        monkeypatch.setattr(settings, "sg_wardrobe_enabled", value)


@pytest.fixture
def sg407_db(tmp_path, monkeypatch: pytest.MonkeyPatch):
    _set_flag(monkeypatch, True)
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg407.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    h1 = Household(name="SG407 H1")
    h2 = Household(name="SG407 H2")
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
               "u1": u1, "u2": u2, "factory": factory, "engine": engine}
    finally:
        app.dependency_overrides.pop(get_db, None)
        session.close()
        engine.dispose()


def _png(color: str = "green") -> bytes:
    from PIL import Image

    image = Image.new("RGB", (48, 48), color)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def _upload_png(client: TestClient, h: str, name: str, color: str = "green") -> str:
    r = client.post(
        "/v1/evidence",
        params={"household_id": h},
        files={"file": (name, _png(color), "image/png")},
    )
    assert r.status_code == 201, r.text
    return str(r.json()["id"])


def _upload_pdf(client: TestClient, h: str, name: str) -> str:
    pdf = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"
    r = client.post(
        "/v1/evidence",
        params={"household_id": h},
        files={"file": (name, pdf, "application/pdf")},
    )
    assert r.status_code == 201, r.text
    assert r.json()["media_type"] == "application/pdf"
    return str(r.json()["id"])


def _counts(factory) -> dict[str, int]:
    from app.models.assertion import Assertion
    from app.models.asset import Asset
    from app.models.evidence import asset_evidence

    s = factory()
    try:
        return {
            "asset": s.query(Asset).count(),
            "assertion": s.query(Assertion).count(),
            "link": s.query(asset_evidence).count(),
        }
    finally:
        s.close()


def _links_for(factory, gid: str) -> list[str]:
    from app.models.evidence import asset_evidence

    s = factory()
    try:
        rows = s.execute(
            asset_evidence.select().where(asset_evidence.c.asset_id == gid)
        ).all()
        return sorted(r.evidence_id for r in rows)
    finally:
        s.close()


def _evidence_row(factory, eid: str) -> dict:
    from app.models.evidence import Evidence

    s = factory()
    try:
        ev = s.query(Evidence).filter_by(id=eid).one()
        return {"size_bytes": ev.size_bytes, "sha256": ev.sha256,
                "household_id": ev.household_id, "media_type": ev.media_type}
    finally:
        s.close()


CROP = {"x": 0.1, "y": 0.2, "w": 0.5, "h": 0.6}


def test_c1_create_with_photo_and_crop(sg407_db) -> None:
    c: TestClient = sg407_db["client"]
    h1 = sg407_db["h1"]
    factory = sg407_db["factory"]
    eid = _upload_png(c, h1, "sg407-shirt.png")
    before_row = _evidence_row(factory, eid)
    before_file = c.get(f"/v1/evidence/{eid}/file",
                        params={"household_id": h1}).content
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "top", "colour": "navy",
                     "evidence_id": eid, "crop": dict(CROP)})
    assert r.status_code == 201, r.text
    data = r.json()
    assert data.get("photo") == {"evidence_id": eid, "crop": CROP}  # C1 photo round-trip
    assert data["sources"]["photo"] == "user"  # C1 photo source
    assert data["sources"]["crop"] == "user"  # C1 crop source
    assert data["display_name"] is None  # C1 unnamed stays unnamed, not the file name
    assert _links_for(factory, data["id"]) == [eid]  # C1 one link row
    assert _evidence_row(factory, eid) == before_row  # C1 evidence row unchanged
    after_file = c.get(f"/v1/evidence/{eid}/file",
                       params={"household_id": h1}).content
    assert after_file == before_file  # C1 stored file unchanged


def test_c2_photo_without_crop_and_neither(sg407_db) -> None:
    c: TestClient = sg407_db["client"]
    h1 = sg407_db["h1"]
    eid = _upload_png(c, h1, "sg407-jacket.png", color="blue")
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "jacket", "colour": "black", "evidence_id": eid})
    assert r.status_code == 201, r.text
    assert r.json().get("photo") == {"evidence_id": eid, "crop": None}  # C2 no-crop
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "shoes", "colour": "white"})
    assert r.status_code == 201, r.text
    assert r.json().get("photo") is None  # C2 W-b behaviour kept (passes pre-change)


def test_c3_validation_422_nothing_written(sg407_db) -> None:
    c: TestClient = sg407_db["client"]
    h1, h2 = sg407_db["h1"], sg407_db["h2"]
    factory = sg407_db["factory"]
    own = _upload_png(c, h1, "sg407-own.png")
    foreign = _upload_png(c, h2, "sg407-foreign.png", color="red")
    pdf = _upload_pdf(c, h1, "sg407-doc.pdf")
    # I104 boundary: B uploads the exact bytes A uploaded first; the route
    # hands B household A's row today (pre-existing bug, not fixed here).
    shared_a = _upload_png(c, h1, "sg407-shared.png", color="yellow")
    r = c.post("/v1/evidence", params={"household_id": h2},
               files={"file": ("sg407-shared.png", _png("yellow"), "image/png")})
    assert r.status_code == 201, r.text
    assert r.json()["id"] == shared_a  # I104 pre-existing global-sha reuse

    def bad(body: dict) -> None:
        n0 = _counts(factory)
        rr = c.post(f"/v1/wardrobe/garments?household_id={h1}", json=body)
        assert rr.status_code == 422, (body, rr.status_code, rr.text)
        assert _counts(factory) == n0, (body, "partial write on 422")

    base = {"part": "top", "colour": "navy"}
    bad({**base, "evidence_id": foreign})  # C3 other household's photo refused
    bad({**base, "evidence_id": "no-such-evidence"})  # C3 unknown evidence id
    bad({**base, "evidence_id": pdf})  # C3 non-image media refused
    # C3 I104: B's garment create with A's row (handed to B by global-sha
    # reuse) is refused — posted as B, the non-owning household.
    n0 = _counts(factory)
    rr = c.post(f"/v1/wardrobe/garments?household_id={h2}",
                json={**base, "evidence_id": shared_a})
    assert rr.status_code == 422, rr.text
    assert _counts(factory) == n0, "partial write on 422"
    bad({**base, "crop": dict(CROP)})  # C3 crop without a photo
    bad({**base, "evidence_id": own,
         "crop": {"x": -0.1, "y": 0.2, "w": 0.5, "h": 0.6}})  # C3 x<0
    bad({**base, "evidence_id": own,
         "crop": {"x": 0.1, "y": 0.2, "w": 0, "h": 0.6}})  # C3 w=0
    bad({**base, "evidence_id": own,
         "crop": {"x": 0.6, "y": 0.2, "w": 0.5, "h": 0.6}})  # C3 x+w>1
    bad({**base, "evidence_id": own,
         "crop": {"x": 0.1, "y": 0.5, "w": 0.5, "h": 0.6}})  # C3 y+h>1
    bad({**base, "evidence_id": own,
         "crop": {"x": 0.1, "y": 0.2, "w": 0.5}})  # C3 missing key
    bad({**base, "evidence_id": own,
         "crop": {"x": "0.1", "y": 0.2, "w": 0.5, "h": 0.6}})  # C3 string value
    bad({**base, "evidence_id": own,
         "crop": {"x": 0.1, "y": 0.2, "w": 0.5, "h": 0.6,
                  "z": 0}})  # C3 extra key


def test_c4_patch_photo_and_crop(sg407_db) -> None:
    c: TestClient = sg407_db["client"]
    h1 = sg407_db["h1"]
    factory = sg407_db["factory"]
    e1 = _upload_png(c, h1, "sg407-p1.png")
    e2 = _upload_png(c, h1, "sg407-p2.png", color="blue")
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "top", "colour": "navy",
                     "evidence_id": e1, "crop": dict(CROP)})
    assert r.status_code == 201, r.text
    gid = r.json()["id"]
    v0 = r.json()["version"]

    # New photo without a crop: evidence changes, old link kept, crop cleared.
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"evidence_id": e2})
    assert r.status_code == 200, r.text
    assert r.json()["photo"] == {"evidence_id": e2, "crop": None}  # C4 crop cleared
    assert r.json()["version"] == v0 + 1  # C4 version +1
    assert _links_for(factory, gid) == sorted([e1, e2])  # C4 old link kept

    # New photo WITH a crop in the same body: crop follows the photo.
    v1 = r.json()["version"]
    crop2 = {"x": 0.0, "y": 0.0, "w": 0.4, "h": 0.4}
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"evidence_id": e1, "crop": crop2})
    assert r.status_code == 200, r.text
    assert r.json()["photo"] == {"evidence_id": e1, "crop": crop2}  # C4 crop kept
    assert r.json()["version"] == v1 + 1  # C4 version +1

    # Crop alone on a garment with a photo: photo kept, crop changes.
    v2 = r.json()["version"]
    crop3 = {"x": 0.2, "y": 0.2, "w": 0.3, "h": 0.3}
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"crop": crop3})
    assert r.status_code == 200, r.text
    assert r.json()["photo"] == {"evidence_id": e1, "crop": crop3}  # C4 crop edit
    assert r.json()["version"] == v2 + 1  # C4 version +1

    # Null crop clears to the whole photo.
    v3 = r.json()["version"]
    r = c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                json={"crop": None})
    assert r.status_code == 200, r.text
    assert r.json()["photo"] == {"evidence_id": e1, "crop": None}  # C4 crop cleared
    assert r.json()["version"] == v3 + 1  # C4 version +1

    # Crop on a garment with no photo, and nulling the photo, are refused.
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "shoes", "colour": "white"})
    assert r.status_code == 201, r.text
    bare = r.json()["id"]
    assert c.patch(f"/v1/wardrobe/garments/{bare}?household_id={h1}",
                   json={"crop": crop3}).status_code == 422  # C4 crop needs a photo
    assert c.patch(f"/v1/wardrobe/garments/{gid}?household_id={h1}",
                   json={"evidence_id": None}).status_code == 422  # C4 photo kept


def test_c5_list_and_get_carry_photo_one_query(sg407_db) -> None:
    c: TestClient = sg407_db["client"]
    h1 = sg407_db["h1"]
    engine = sg407_db["engine"]
    e1 = _upload_png(c, h1, "sg407-l1.png")
    e2 = _upload_png(c, h1, "sg407-l2.png", color="blue")
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "top", "colour": "navy",
                     "evidence_id": e1, "crop": dict(CROP)})
    assert r.status_code == 201, r.text
    g1 = r.json()["id"]
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "bottom", "colour": "black", "evidence_id": e2})
    assert r.status_code == 201, r.text
    g2 = r.json()["id"]
    r = c.post(f"/v1/wardrobe/garments?household_id={h1}",
               json={"part": "jacket", "colour": "red"})
    assert r.status_code == 201, r.text
    g3 = r.json()["id"]

    seen: list[str] = []

    def _watch(conn, cursor, statement, parameters, context, executemany=None) -> None:
        seen.append(str(statement))

    event.listen(engine, "before_cursor_execute", _watch)
    try:
        r = c.get(f"/v1/wardrobe/garments?household_id={h1}")
        assert r.status_code == 200, r.text
        items = {it["id"]: it for it in r.json()["items"]}
        assert items[g1].get("photo") == {"evidence_id": e1, "crop": CROP}  # C5 list photo
        assert items[g2].get("photo") == {"evidence_id": e2, "crop": None}  # C5 list photo
        assert items[g3].get("photo") is None  # C5 list photo null
        n3 = sum(1 for s in seen if "assertion" in s.lower())
        assert n3 >= 1
        del seen[:]
        r = c.get(f"/v1/wardrobe/garments?household_id={h1}&part=top")
        assert r.status_code == 200, r.text
        assert [it["id"] for it in r.json()["items"]] == [g1]
        n1 = sum(1 for s in seen if "assertion" in s.lower())
        assert n1 == n3  # C5 one batched read: 3 garments cost what 1 costs
    finally:
        event.remove(engine, "before_cursor_execute", _watch)

    r = c.get(f"/v1/wardrobe/garments/{g1}?household_id={h1}")
    assert r.status_code == 200, r.text
    assert r.json().get("photo") == {"evidence_id": e1, "crop": CROP}  # C5 get one


def test_c6_no_bare_asserts(sg407_db) -> None:
    from pathlib import Path

    module = Path("app/services/wardrobe.py")
    lines = module.read_text().splitlines()
    bad = [ln for ln in lines if ln.strip().startswith("assert ")]
    assert bad == []  # C6 I102: no bare assert left in wardrobe.py


def test_c7_flag_off_404(sg407_db, monkeypatch: pytest.MonkeyPatch) -> None:
    _set_flag(monkeypatch, False)
    c: TestClient = sg407_db["client"]
    h1 = sg407_db["h1"]
    factory = sg407_db["factory"]
    n0 = _counts(factory)
    assert c.post(f"/v1/wardrobe/garments?household_id={h1}",
                  json={"part": "top", "colour": "navy",
                        "evidence_id": "whatever",
                        "crop": dict(CROP)}).status_code == 404  # C7 off -> 404
    assert _counts(factory) == n0  # C7 nothing written
