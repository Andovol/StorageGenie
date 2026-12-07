"""SG-392 G2 — every newest-assertion picker breaks equal-created_at ties by higher id.

Hand-made: the routes cannot make equal timestamps (server timestamps differ),
so each case hand-sets one `created_at` for two rows of the same item+field
with ids `000...0001` (lower) and `ffff...ffff` (higher), as in
`test_sg369_effective_kind.py:183-214`. Each case runs in both insertion orders
(low-first, high-first); the higher id must win in both.
"""

from __future__ import annotations

import datetime
import json

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.api.v1 import assets as assets_api
from app.db import Base, get_db
from app.main import app
from app.models import Assertion, Asset, Household
from app.plugins import expiry_tracker as tracker_mod
from app.services import asset_service as asset_svc
from app.services import expiry_engine as engine_mod
from app.services import opened_countdown as opened_mod
from app.services.analytics import service as analytics_mod
from app.services.chat import service as chat_mod
from app.services.planning import service as planning_mod

LOW_ID = "00000000-0000-0000-0000-000000000001"
HIGH_ID = "ffffffff-ffff-ffff-ffff-ffffffffffff"
T0 = datetime.datetime(2026, 2, 2, 12, 0, 0)
LOW_CAT = "food_beverages"
HIGH_CAT = "medicine_pharma"


@pytest.fixture
def sg392_db(tmp_path, monkeypatch: pytest.MonkeyPatch):  # type: ignore[no-untyped-def]
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg392.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-392 Household")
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


def _make_asset(session: Session, household_id: str, name: str = "Tie") -> Asset:
    asset = Asset(
        household_id=household_id,
        display_name=name,
        asset_type="unknown",
        status="ACTIVE",
    )
    session.add(asset)
    session.commit()
    return asset


def _rows(
    asset_id: str,
    field_path: str,
    low_value: object,
    high_value: object,
    review_state: str,
) -> tuple[Assertion, Assertion]:
    low = Assertion(
        id=LOW_ID,
        asset_id=asset_id,
        field_path=field_path,
        value_json=json.dumps(low_value),
        source_type="user",
        review_state=review_state,
        created_at=T0,
    )
    high = Assertion(
        id=HIGH_ID,
        asset_id=asset_id,
        field_path=field_path,
        value_json=json.dumps(high_value),
        source_type="user",
        review_state=review_state,
        created_at=T0,
    )
    return low, high


def _insert(session: Session, low: Assertion, high: Assertion, order: str) -> None:
    # Hand-made: the routes cannot make equal timestamps (server timestamps differ).
    first, second = (low, high) if order == "low-first" else (high, low)
    session.add(first)
    session.flush()
    session.add(second)
    session.flush()
    session.commit()


ORDERS = ["low-first", "high-first"]


@pytest.mark.parametrize("order", ORDERS)
def test_tracker_active_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches plugins/expiry_tracker.py:358 (_active_assertion).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        tracker_mod.EXPIRY_FIELD,
        {"expiry_date": "2030-01-01"},
        {"expiry_date": "2031-06-15"},
        "accepted",
    )
    _insert(session, low, high, order)
    row = tracker_mod._active_assertion(session, asset.id, tracker_mod.EXPIRY_FIELD)
    assert row is not None
    assert json.loads(row.value_json)["expiry_date"] == "2031-06-15", row.id
    assert row.id == HIGH_ID


@pytest.mark.parametrize("order", ORDERS)
def test_tracker_candidate_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches plugins/expiry_tracker.py:501 (_candidate_committed_date).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(asset.id, "expiry_date", "2030-01-01", "2031-06-15", "proposed")
    _insert(session, low, high, order)
    session.refresh(asset)
    found = tracker_mod._candidate_committed_date(session, asset)
    assert found is not None
    assert found[0] == "2031-06-15", found


@pytest.mark.parametrize("order", ORDERS)
def test_tracker_accepted_category_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches plugins/expiry_tracker.py:678 (_accepted_classification_category).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        tracker_mod.CLASSIFICATION_FIELD,
        {"category": LOW_CAT},
        {"category": HIGH_CAT},
        "accepted",
    )
    _insert(session, low, high, order)
    cat = tracker_mod._accepted_classification_category(session, asset.id)
    assert cat is not None
    assert cat.slug == HIGH_CAT, cat


@pytest.mark.parametrize("order", ORDERS)
def test_engine_classification_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches services/expiry_engine.py:91 (_accepted_classification_slug)
    # and :225 (_fetch_expiry_assertion_maps classification branch).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        tracker_mod.CLASSIFICATION_FIELD,
        {"category": LOW_CAT},
        {"category": HIGH_CAT},
        "accepted",
    )
    _insert(session, low, high, order)
    assert engine_mod._accepted_classification_slug(session, asset.id) == HIGH_CAT
    cmap, _, _ = engine_mod._fetch_expiry_assertion_maps(session, [asset.id])
    assert cmap[asset.id] == HIGH_CAT, cmap


@pytest.mark.parametrize("order", ORDERS)
def test_engine_expiry_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches services/expiry_engine.py:114 (_accepted_expiry), :127
    # (_latest_active_expiry) and :225 (_fetch_expiry_assertion_maps expiry branch).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        tracker_mod.EXPIRY_FIELD,
        {"expiry_date": "2030-01-01"},
        {"expiry_date": "2031-06-15"},
        "accepted",
    )
    _insert(session, low, high, order)
    got = engine_mod._accepted_expiry(session, asset.id)
    assert got is not None and got.id == HIGH_ID, getattr(got, "id", None)
    latest = engine_mod._latest_active_expiry(session, asset.id)
    assert latest is not None and latest.id == HIGH_ID, getattr(latest, "id", None)
    _, accepted_map, latest_map = engine_mod._fetch_expiry_assertion_maps(session, [asset.id])
    assert accepted_map[asset.id].id == HIGH_ID
    assert latest_map[asset.id].id == HIGH_ID


@pytest.mark.parametrize("order", ORDERS)
def test_analytics_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches services/analytics/service.py:110 (_active_assertion)
    # and :197 (_fetch_active_assertion_maps batch).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        analytics_mod.CLASSIFICATION_FIELD,
        {"category": LOW_CAT},
        {"category": HIGH_CAT},
        "accepted",
    )
    _insert(session, low, high, order)
    row = analytics_mod._active_assertion(session, asset.id, analytics_mod.CLASSIFICATION_FIELD)
    assert row is not None and row.id == HIGH_ID, getattr(row, "id", None)
    cmap, _ = analytics_mod._fetch_active_assertion_maps(session, [asset.id])
    assert cmap[asset.id] == HIGH_CAT, cmap


@pytest.mark.parametrize("order", ORDERS)
def test_chat_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches services/chat/service.py:113 (_active_assertion)
    # and :208 (build_catalog batch, first per asset+field).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        chat_mod.CLASSIFICATION_FIELD,
        {"category": LOW_CAT},
        {"category": HIGH_CAT},
        "accepted",
    )
    _insert(session, low, high, order)
    row = chat_mod._active_assertion(session, asset.id, chat_mod.CLASSIFICATION_FIELD)
    assert row is not None and row.id == HIGH_ID, getattr(row, "id", None)
    catalog = chat_mod.build_catalog(session, hh, "medicine")
    assert any(entry["id"] == asset.id for entry in catalog), catalog


@pytest.mark.parametrize("order", ORDERS)
def test_planning_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches services/planning/service.py:99 (_active_assertion)
    # and :131 (build_catalog batch, first per asset+field).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        planning_mod.CLASSIFICATION_FIELD,
        {"category": LOW_CAT},
        {"category": HIGH_CAT},
        "accepted",
    )
    _insert(session, low, high, order)
    row = planning_mod._active_assertion(session, asset.id, planning_mod.CLASSIFICATION_FIELD)
    assert row is not None and row.id == HIGH_ID, getattr(row, "id", None)
    catalog = planning_mod.build_catalog(session, hh)
    entry = next(item for item in catalog if item["id"] == asset.id)
    assert entry["category"] == HIGH_CAT, entry


@pytest.mark.parametrize("order", ORDERS)
def test_opened_countdown_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches services/opened_countdown.py:57 (_accepted_opened_date).
    from datetime import date as _date

    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id, tracker_mod.OPENED_DATE_FIELD, "2026-01-10", "2026-02-20", "accepted"
    )
    _insert(session, low, high, order)
    assert opened_mod._accepted_opened_date(session, asset.id) == _date(2026, 2, 20)


@pytest.mark.parametrize("order", ORDERS)
def test_asset_service_gone_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches services/asset_service.py:221 (get_gone_reason).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        asset_svc.GONE_REASON_FIELD,
        {"reason": "used_up"},
        {"reason": "thrown_away"},
        "accepted",
    )
    _insert(session, low, high, order)
    assert asset_svc.get_gone_reason(session, asset.id) == "thrown_away"


@pytest.mark.parametrize("order", ORDERS)
def test_api_assets_gone_tie(sg392_db, order: str) -> None:  # type: ignore[no-untyped-def]
    # Reaches api/v1/assets.py:367 (_gone_reasons batch, first per asset).
    session, hh = sg392_db
    asset = _make_asset(session, hh)
    low, high = _rows(
        asset.id,
        asset_svc.GONE_REASON_FIELD,
        {"reason": "used_up"},
        {"reason": "thrown_away"},
        "accepted",
    )
    _insert(session, low, high, order)
    got = assets_api._gone_reasons(session, [asset.id])
    assert got[asset.id] == "thrown_away", got
