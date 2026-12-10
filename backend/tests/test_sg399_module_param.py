"""SG-399 G2 — W-a3b1: `module=` filter on catalog + `kind`/`module` on export.

Fixture per test (all items via `app.services.asset_service.create_asset` so
`asset_kind` rows come from the real writer `refresh_asset_kind`):
- food: asset_type="food_beverages" -> kind food_beverages / module pantry
- garment: asset_type="top" -> kind top / module clothing (ACTIVE)
- medicine: asset_type="medicine" -> kind medicine / module NULL
- norow: asset_type="tool", then its `asset_kind` row deleted by hand (no row)
- archived garment: asset_type="jacket" -> kind jacket / module clothing,
  archived by setting `status` by hand (`asset.status = "ARCHIVED"` + commit).

Archiving note: `create_asset` (asset_service.py:51) does NOT refuse a status
(no lifecycle validation on create — it writes `payload.get("status", ACTIVE)`
directly), so the archived garment is made by setting `status` by hand on an
ACTIVE-created item, not through the lifecycle service. The DELETE route
(test_sg369_effective_kind.py:315-317) would also go through the lifecycle map,
but the packet asks for the hand-set path when create does not refuse, which
is what this file does.
"""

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
def sg399_db(tmp_path, monkeypatch: pytest.MonkeyPatch):  # type: ignore[no-untyped-def]
    _set_flag(monkeypatch, True)
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg399.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-399 Household")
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
        yield session, household.id
    finally:
        app.dependency_overrides.pop(get_db, None)
        session.close()
        engine.dispose()


def _seed_five(session: Session, household_id: str) -> dict[str, str]:
    """Create the 5-item fixture; return ids by role."""
    from app.services.asset_service import create_asset

    food = create_asset(
        session, household_id, {"display_name": "Milk", "asset_type": "food_beverages"}
    )
    garment = create_asset(
        session, household_id, {"display_name": "Tee", "asset_type": "top"}
    )
    medicine = create_asset(
        session, household_id, {"display_name": "Pills", "asset_type": "medicine"}
    )
    norow = create_asset(
        session, household_id, {"display_name": "Wrench", "asset_type": "tool"}
    )
    # No row: delete the writer-made asset_kind row by hand.
    from app.models.asset_kind import AssetKind

    session.query(AssetKind).filter_by(asset_id=norow.id).delete()
    session.commit()
    archived_garment = create_asset(
        session, household_id, {"display_name": "Old Jacket", "asset_type": "jacket"}
    )
    # Archive by hand: create_asset does not refuse a status, so set it here.
    archived_garment.status = "ARCHIVED"
    session.commit()
    session.refresh(food)
    session.refresh(garment)
    session.refresh(medicine)
    session.refresh(norow)
    session.refresh(archived_garment)
    return {
        "food": str(food.id),
        "garment": str(garment.id),
        "medicine": str(medicine.id),
        "norow": str(norow.id),
        "archived_garment": str(archived_garment.id),
    }


def _list(client: TestClient, household_id: str, **params: object) -> dict:
    r = client.get("/v1/assets", params={"household_id": household_id, **params})
    assert r.status_code == 200, r.text
    return r.json()


def _facets(client: TestClient, household_id: str, **params: object) -> dict:
    r = client.get("/v1/assets/facets", params={"household_id": household_id, **params})
    assert r.status_code == 200, r.text
    return r.json()


def test_c1_module_filters_by_table(sg399_db) -> None:  # type: ignore[no-untyped-def]
    session, hh = sg399_db
    ids = _seed_five(session, hh)
    with TestClient(app) as client:
        clothing = _list(client, hh, module="clothing")
        assert [row["id"] for row in clothing["items"]] == [ids["garment"]]
        pantry = _list(client, hh, module="pantry")
        assert [row["id"] for row in pantry["items"]] == [ids["food"]]
        garden = _list(client, hh, module="garden")
        assert garden["items"] == []
        plain = _list(client, hh, limit=100)
        assert {row["id"] for row in plain["items"]} == {
            ids["food"],
            ids["garment"],
            ids["medicine"],
            ids["norow"],
        }


def test_c2_module_combines_with_other_filters(sg399_db) -> None:  # type: ignore[no-untyped-def]
    session, hh = sg399_db
    ids = _seed_five(session, hh)
    # One ARCHIVED food item in this test only (hand-set, same as fixture).
    from app.services.asset_service import create_asset

    archived_food = create_asset(
        session, hh, {"display_name": "Old Milk", "asset_type": "food_beverages"}
    )
    archived_food.status = "ARCHIVED"
    session.commit()
    archived_food_id = str(archived_food.id)
    with TestClient(app) as client:
        both = _list(client, hh, module="clothing", status="ARCHIVED")
        assert [row["id"] for row in both["items"]] == [ids["archived_garment"]]
        assert archived_food_id not in [row["id"] for row in both["items"]]
        empty = _list(client, hh, module="pantry", kind="top")
        assert empty["items"] == []


def test_c3_module_narrows_facets(sg399_db) -> None:  # type: ignore[no-untyped-def]
    session, hh = sg399_db
    ids = _seed_five(session, hh)
    _ = ids
    with TestClient(app) as client:
        narrowed = _facets(client, hh, module="clothing")
        assert narrowed["kind"] == {"top": 1}
        assert narrowed["status"] == {"ACTIVE": 1, "ARCHIVED": 1}
        plain = _facets(client, hh)
        assert plain["kind"] == {
            "food_beverages": 1,
            "medicine": 1,
            "tool": 1,
            "top": 1,
        }


def test_c4_filter_reads_table_not_kind_word(sg399_db) -> None:  # type: ignore[no-untyped-def]
    session, hh = sg399_db
    ids = _seed_five(session, hh)
    from app.models.asset_kind import AssetKind

    session.query(AssetKind).filter_by(asset_id=ids["garment"]).update({"module": None})
    session.commit()
    with TestClient(app) as client:
        clothing = _list(client, hh, module="clothing")
        assert ids["garment"] not in [row["id"] for row in clothing["items"]]
        assert clothing["items"] == []
        # The kind word is still top.
        by_kind = _list(client, hh, kind="top")
        assert ids["garment"] in [row["id"] for row in by_kind["items"]]


def test_e1_export_carries_kind_and_module(sg399_db) -> None:  # type: ignore[no-untyped-def]
    session, hh = sg399_db
    ids = _seed_five(session, hh)
    with TestClient(app) as client:
        r = client.get("/v1/export", params={"household_id": hh})
    assert r.status_code == 200, r.text
    body = r.json()
    by_id = {row["id"]: row for row in body["assets"]}
    # Every item is exported (5 assets: archived and garments included).
    assert set(by_id) == {
        ids["food"],
        ids["garment"],
        ids["medicine"],
        ids["norow"],
        ids["archived_garment"],
    }
    assert by_id[ids["food"]]["kind"] == "food_beverages"
    assert by_id[ids["food"]]["module"] == "pantry"
    assert by_id[ids["garment"]]["kind"] == "top"
    assert by_id[ids["garment"]]["module"] == "clothing"
    assert by_id[ids["medicine"]]["kind"] == "medicine"
    assert by_id[ids["medicine"]]["module"] is None
    assert by_id[ids["norow"]]["kind"] is None
    assert by_id[ids["norow"]]["module"] is None
    assert by_id[ids["archived_garment"]]["kind"] == "jacket"
    assert by_id[ids["archived_garment"]]["module"] == "clothing"
    # Every pre-existing key is unchanged.
    for role in ("food", "garment", "medicine", "norow", "archived_garment"):
        row = by_id[ids[role]]
        for key in ("id", "display_name", "asset_type", "status", "version"):
            assert key in row, f"{role} missing pre-existing key {key}: {sorted(row.keys())}"
