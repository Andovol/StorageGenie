"""SG-397 G2 — expiry, reminders and planning never show a clothing item (W-a3a).

Fixtures are built through the real writer (`asset_service.create_asset`, so
`asset_kind` rows are written by `refresh_asset_kind`) plus `classify_asset`
for the accepted classifications. Hand-made rows are used only where the
service refuses an unclassified item (SG397-B), as older tests do:

- g1 (unclassified garment): `store_manual_expiry` requires an accepted
  classification, so its accepted expiry `Assertion` is hand-made.
- g2 (classified garment with divergent module): the expiry, countdown and
  reminder-creating readers skip unclassified items, and today a
  classification also moves the module, so only a hand-set
  `asset_kind.module = "clothing"` over an accepted `food_beverages`
  classification shows that the filter reads the table — the case W-b's
  garments will create.

Rule under test (plan P1): these surfaces never show an item whose
`asset_kind.module` is `clothing`; module NULL or no `asset_kind` row is
shown exactly as today.
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Assertion, Household
from app.models.asset_kind import AssetKind
from app.models.reminder import Reminder
from app.plugins import expiry_tracker
from app.services import asset_service

CLASS_FIELD = "plugin:expiry-tracker/classification"
EXPIRY_FIELD = "plugin:expiry-tracker/expiry_date"


def _today():
    return datetime.now(timezone.utc).date()


@pytest.fixture
def sg397_db(tmp_path: Path):  # type: ignore[no-untyped-def]
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg397.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-397 Household")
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


def _expiry_value(day_iso: str) -> dict[str, str]:
    return {"expiry_date": day_iso, "date_type": "expiry_date"}


def _add_accepted_expiry(session: Session, asset_id: str, day_iso: str) -> Assertion:
    # SG397-B: hand-made where the service refuses an unclassified item;
    # used for every fixture expiry so the setup is uniform.
    row = Assertion(
        asset_id=asset_id,
        field_path=EXPIRY_FIELD,
        value_json=json.dumps(_expiry_value(day_iso)),
        source_type="user",
        review_state="accepted",
    )
    session.add(row)
    session.commit()
    return row


def _classify(session: Session, asset, category_slug: str) -> None:
    expiry_tracker.classify_asset(
        session, asset, expiry_tracker.CATEGORIES[category_slug], None
    )
    session.commit()


def _module(session: Session, asset_id: str) -> str | None:
    row = session.query(AssetKind).filter_by(asset_id=asset_id).one_or_none()
    return row.module if row is not None else "<missing>"


def _build(session: Session, household_id: str):  # type: ignore[no-untyped-def]
    day_iso = (_today() + timedelta(days=3)).isoformat()
    food = asset_service.create_asset(
        session,
        household_id,
        {"display_name": "SG397 Milk", "asset_type": "food_beverages"},
    )
    _classify(session, food, "food_beverages")
    _add_accepted_expiry(session, food.id, day_iso)

    medicine = asset_service.create_asset(
        session,
        household_id,
        {"display_name": "SG397 Pills", "asset_type": "medicine"},
    )
    _classify(session, medicine, "medicine_pharma")
    _add_accepted_expiry(session, medicine.id, day_iso)

    # g1: unclassified garment; module clothing comes through the real writer
    # (kind falls back to asset_type "top").
    g1 = asset_service.create_asset(
        session, household_id, {"display_name": "SG397 Tee", "asset_type": "top"}
    )
    # SG397-B: no classification, so the expiry fact is hand-made.
    _add_accepted_expiry(session, g1.id, day_iso)

    # g2: accepted food classification, then module set by hand to clothing.
    # SG397-B: only this hand-set shows the filter reads the table, because
    # the readers skip unclassified items and today a classification also
    # moves the module (the W-b garment case).
    g2 = asset_service.create_asset(
        session, household_id, {"display_name": "SG397 Jacket", "asset_type": "top"}
    )
    _classify(session, g2, "food_beverages")
    _add_accepted_expiry(session, g2.id, day_iso)
    row = session.query(AssetKind).filter_by(asset_id=g2.id).one()
    row.module = "clothing"
    session.commit()

    norow = asset_service.create_asset(
        session,
        household_id,
        {"display_name": "SG397 Bread", "asset_type": "food_beverages"},
    )
    _classify(session, norow, "food_beverages")
    _add_accepted_expiry(session, norow.id, day_iso)
    session.query(AssetKind).filter_by(asset_id=norow.id).delete()
    session.commit()

    # Sanity: the writer put what the packet expects.
    assert _module(session, food.id) == "pantry"
    assert _module(session, g1.id) == "clothing"
    assert _module(session, medicine.id) is None
    assert _module(session, g2.id) == "clothing"
    assert session.query(AssetKind).filter_by(asset_id=norow.id).one_or_none() is None
    return {"food": food, "medicine": medicine, "g1": g1, "g2": g2, "norow": norow}


def _ids(rows: list[dict]) -> set[str]:
    return {r["asset_id"] for r in rows}


def test_m1_expiry_status_hides_clothing(sg397_db) -> None:
    session, household_id, _factory = sg397_db
    fx = _build(session, household_id)
    client = TestClient(app)
    r = client.get("/v1/plugins/expiry-tracker/status", params={"household_id": household_id})
    assert r.status_code == 200, r.text
    got = _ids(r.json()["rows"])
    assert fx["food"].id in got
    assert fx["medicine"].id in got
    assert fx["norow"].id in got
    # g1 is unclassified so it is absent even today; g2 is the assertion
    # that fails before G3 (accepted food classification, module clothing).
    assert fx["g1"].id not in got
    assert fx["g2"].id not in got, "SG-397: clothing never shows on expiry status (W-a3)"

    r2 = client.get(
        "/v1/plugins/expiry-tracker/status",
        params={"household_id": household_id, "category": "food_beverages"},
    )
    assert r2.status_code == 200, r2.text
    got2 = _ids(r2.json()["rows"])
    assert fx["food"].id in got2
    assert fx["norow"].id in got2
    assert fx["medicine"].id not in got2
    assert fx["g2"].id not in got2, "SG-397: clothing never shows on expiry status (W-a3)"


def test_m1_opened_countdown_hides_clothing(sg397_db) -> None:
    session, household_id, _factory = sg397_db
    fx = _build(session, household_id)
    # c1 is a control in the one tracking category: without the filter it is
    # a row, so the test can fail — g3 is classified in the same tracking
    # category and would be a row exactly like c1 if the filter went.
    c1 = asset_service.create_asset(
        session, household_id, {"display_name": "SG397 Cream", "asset_type": "unknown"}
    )
    _classify(session, c1, "cosmetics_personal_care")
    g3 = asset_service.create_asset(
        session, household_id, {"display_name": "SG397 Gown", "asset_type": "top"}
    )
    _classify(session, g3, "cosmetics_personal_care")
    row = session.query(AssetKind).filter_by(asset_id=g3.id).one()
    row.module = "clothing"
    session.commit()
    assert _module(session, c1.id) is None
    assert _module(session, g3.id) == "clothing"
    client = TestClient(app)
    r = client.get("/v1/plugins/expiry-tracker/opened", params={"household_id": household_id})
    assert r.status_code == 200, r.text
    got = _ids(r.json()["rows"])
    assert c1.id in got
    assert g3.id not in got, "SG-397: clothing never shows on opened countdown (W-a3)"
    # None of the older fixtures track opened dates (food/medicine are not
    # tracking categories), so all are absent today; the garment assertions
    # are defensive: they must stay absent once module and classification differ.
    assert fx["g1"].id not in got
    assert fx["g2"].id not in got, "SG-397: clothing never shows on opened countdown (W-a3)"


def test_m2_record_due_creates_nothing_for_clothing(sg397_db) -> None:
    from app.services.reminders.service import record_due

    session, household_id, factory = sg397_db
    fx = _build(session, household_id)
    s2: Session = factory()
    try:
        created = record_due(s2, household_id, _today() + timedelta(days=3))
    finally:
        s2.close()
    created_ids = {c.asset_id for c in created}
    assert fx["food"].id in created_ids
    assert fx["medicine"].id in created_ids
    assert fx["g1"].id not in created_ids
    assert fx["g2"].id not in created_ids, "SG-397: clothing never shows on expiry status (W-a3)"


def test_m2_reminder_list_hides_clothing(sg397_db) -> None:
    session, household_id, _factory = sg397_db
    fx = _build(session, household_id)
    day_key = (_today() + timedelta(days=3)).isoformat()
    # One reminder for food (control) and one hand-inserted for g2; the g2
    # row is the assertion that fails before G3 (list admits every ACTIVE
    # asset today).
    session.add_all(
        [
            Reminder(
                household_id=household_id,
                asset_id=fx["food"].id,
                as_of_day=day_key,
                tier="urgent",
                bucket="this-week",
                days_remaining=3,
                status="unread",
            ),
            Reminder(
                household_id=household_id,
                asset_id=fx["g2"].id,
                as_of_day=day_key,
                tier="urgent",
                bucket="this-week",
                days_remaining=3,
                status="unread",
            ),
        ]
    )
    session.commit()
    client = TestClient(app)
    r = client.get("/v1/reminders", params={"household_id": household_id})
    assert r.status_code == 200, r.text
    got = {item["asset_id"] for item in r.json()["items"]}
    assert fx["food"].id in got
    assert fx["g2"].id not in got, "SG-397: clothing never shows on expiry status (W-a3)"


def test_m3_planning_catalog_hides_clothing(sg397_db) -> None:
    from app.services.planning.service import build_catalog

    session, household_id, _factory = sg397_db
    fx = _build(session, household_id)
    catalog = build_catalog(session, household_id)
    got = {entry["id"] for entry in catalog}
    assert fx["food"].id in got
    assert fx["medicine"].id in got
    assert fx["norow"].id in got
    # Both garments fail before G3 here (g1 is unclassified but planning
    # lists every ACTIVE asset today).
    assert fx["g1"].id not in got, "SG-397: clothing never shows on expiry status (W-a3)"
    assert fx["g2"].id not in got, "SG-397: clothing never shows on expiry status (W-a3)"


def test_m4_module_null_reappears(sg397_db) -> None:
    from app.services.planning.service import build_catalog

    session, household_id, _factory = sg397_db
    fx = _build(session, household_id)
    assert _module(session, fx["g1"].id) == "clothing"
    # Setting asset_type to unknown through the real writer refreshes the
    # row to module NULL; the filter reads the table, not the kind word.
    asset_service.update_asset(session, fx["g1"], {"asset_type": "unknown"})
    assert _module(session, fx["g1"].id) is None
    catalog = build_catalog(session, household_id)
    assert fx["g1"].id in {entry["id"] for entry in catalog}
