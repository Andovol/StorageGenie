"""SG-401 G2 — household analytics expiry-tracker stats never count a clothing item (W-a3b2).

Fixtures are built through the real writer (`asset_service.create_asset`, so
`asset_kind` rows are written by `refresh_asset_kind`) plus `classify_asset`
for the accepted classifications; accepted expiry facts ride the real writer
(`store_manual_expiry`), so no hand-made `Assertion` row appears in this file:

- food: accepted `food_beverages` classification (module pantry) + accepted
  expiry 60 days out (safe bucket).
- medicine: accepted `medicine_pharma` classification (module NULL) + the
  `unknown` expiry `classify_asset` writes for a dateless item (unknown bucket).
- norow: unclassified `asset_type="unknown"` item whose `asset_kind` row is
  deleted (no row, no classification) + no expiry fact (unknown bucket) — so
  it counts in `uncategorized`.
- g1 (unclassified garment): `asset_type="top"`, module clothing through the
  real writer, no classification, no expiry fact.
- g2 (classified garment with divergent module): `asset_type="top"`, accepted
  `food_beverages` classification + accepted expiry 90 days out, then its
  `asset_kind` row set by hand to `module="clothing"` — a classification moves
  the module today, so only a hand-set row shows the filter reads the table
  (SG-397's g2).

Rule under test (Architect's call, L3): the expiry-tracker stats — every
`category.<id>`, `uncategorized`, every expiry bucket, `expired untouched` —
leave out `clothing` items; the catalog-wide stats (`assets.total`,
`assets.active`, `assets.by_status`) still count everything owned.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Household
from app.models.asset_kind import AssetKind
from app.plugins import expiry_tracker
from app.services import asset_service
from app.services.analytics.service import compute_stats


def _today():
    return datetime.now(timezone.utc).date()


@pytest.fixture
def sg401_db(tmp_path: Path):  # type: ignore[no-untyped-def]
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg401.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-401 Household")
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


def _classify(session: Session, asset, category_slug: str) -> None:
    expiry_tracker.classify_asset(
        session, asset, expiry_tracker.CATEGORIES[category_slug], None
    )
    session.commit()


def _store_expiry(session: Session, asset, days_out: int) -> None:
    day_iso = (_today() + timedelta(days=days_out)).isoformat()
    expiry_tracker.store_manual_expiry(
        session, asset, {"expiry_date": day_iso, "date_type": "expiry_date"}, None
    )
    session.commit()


def _module(session: Session, asset_id: str) -> str | None:
    row = session.query(AssetKind).filter_by(asset_id=asset_id).one_or_none()
    return row.module if row is not None else "<missing>"


def _build(session: Session, household_id: str):  # type: ignore[no-untyped-def]
    food = asset_service.create_asset(
        session,
        household_id,
        {"display_name": "SG401 Milk", "asset_type": "food_beverages"},
    )
    _classify(session, food, "food_beverages")
    _store_expiry(session, food, 60)

    medicine = asset_service.create_asset(
        session, household_id, {"display_name": "SG401 Pills", "asset_type": "medicine"}
    )
    _classify(session, medicine, "medicine_pharma")

    norow = asset_service.create_asset(
        session, household_id, {"display_name": "SG401 Thing", "asset_type": "unknown"}
    )
    session.query(AssetKind).filter_by(asset_id=norow.id).delete()
    session.commit()

    # g1: unclassified garment; module clothing comes through the real writer
    # (kind falls back to asset_type "top").
    g1 = asset_service.create_asset(
        session, household_id, {"display_name": "SG401 Tee", "asset_type": "top"}
    )

    # g2: accepted food classification, then module set by hand to clothing.
    # Only this hand-set shows the filter reads the table, because the
    # readers skip unclassified items and today a classification also moves
    # the module (the W-b garment case).
    g2 = asset_service.create_asset(
        session, household_id, {"display_name": "SG401 Jacket", "asset_type": "top"}
    )
    _classify(session, g2, "food_beverages")
    _store_expiry(session, g2, 90)
    row = session.query(AssetKind).filter_by(asset_id=g2.id).one()
    row.module = "clothing"
    session.commit()

    # Sanity: the writer put what the packet expects.
    assert _module(session, food.id) == "pantry"
    assert _module(session, medicine.id) is None
    assert session.query(AssetKind).filter_by(asset_id=norow.id).one_or_none() is None
    assert _module(session, g1.id) == "clothing"
    assert _module(session, g2.id) == "clothing"
    return {"food": food, "medicine": medicine, "norow": norow, "g1": g1, "g2": g2}


def _stats_by_id(stats: dict) -> dict:  # type: ignore[no-untyped-def]
    return {entry["id"]: entry["value"] for entry in stats["stats"]}


def test_n1_compute_stats_leaves_out_clothing(sg401_db) -> None:
    session, household_id, _factory = sg401_db
    fx = _build(session, household_id)
    assert fx["g1"].id and fx["g2"].id  # fixtures exist; the filter is what is tested
    stats = compute_stats(session, household_id)
    counts = stats["categories"]["counts"]
    # g2 carries an accepted food_beverages classification yet must not count.
    assert counts["food_beverages"] == 1, "SG-401: clothing never counts in category stats (W-a3)"
    assert counts.get("medicine_pharma", 0) == 1
    assert sum(counts.values()) == 2
    # Only the no-row item is uncategorized; g1 (module clothing) is not.
    assert stats["categories"]["uncategorized"] == 1, (
        "SG-401: clothing never counts in uncategorized (W-a3)"
    )
    expiry = stats["expiry"]
    assert expiry == {
        "expired": 0,
        "within_7_days": 0,
        "within_30_days": 0,
        "safe": 1,
        "unknown": 2,
    }, "SG-401: clothing never counts in expiry buckets (W-a3)"
    assert sum(expiry.values()) == 3
    assert stats["waste"]["expired_untouched"] == 0
    # Catalog-wide stats still count everything owned, garments included.
    assert stats["assets"]["total"] == 5
    assert stats["assets"]["active"] == 5, "SG-401: catalog-wide active still counts garments"
    assert stats["assets"]["by_status"] == {"ACTIVE": 5}, (
        "SG-401: by_status still includes the garments"
    )


def test_n2_analytics_route_matches_compute_stats(sg401_db) -> None:
    session, household_id, factory = sg401_db
    _build(session, household_id)
    client = TestClient(app)
    r = client.get("/v1/analytics/summary", params={"household_id": household_id})
    assert r.status_code == 200, r.text
    body = r.json()
    s2: Session = factory()
    try:
        expected = compute_stats(s2, household_id)
    finally:
        s2.close()
    for key in ("total", "active", "by_status"):
        assert body["assets"][key] == expected["assets"][key], key
    assert body["categories"]["counts"] == expected["categories"]["counts"]
    assert body["categories"]["uncategorized"] == expected["categories"]["uncategorized"]
    assert body["expiry"] == expected["expiry"]
    assert body["waste"] == expected["waste"]
    assert _stats_by_id(body)["category.food_beverages"] == 1, (
        "SG-401: clothing never counts in category stats (W-a3)"
    )
    assert _stats_by_id(body)["category.uncategorized"] == 1, (
        "SG-401: clothing never counts in uncategorized (W-a3)"
    )


def test_n3_filter_reads_the_table_not_the_kind_word(sg401_db) -> None:
    session, household_id, _factory = sg401_db
    fx = _build(session, household_id)
    before = compute_stats(session, household_id)["categories"]["uncategorized"]
    # g1 is unclassified with module clothing: it must not count here.
    assert before == 1, "SG-401: clothing never counts in uncategorized (W-a3)"
    # Setting asset_type to unknown through the real writer refreshes the
    # row to module NULL; the filter reads the table, not the kind word.
    asset_service.update_asset(session, fx["g1"], {"asset_type": "unknown"})
    assert _module(session, fx["g1"].id) is None
    after = compute_stats(session, household_id)["categories"]["uncategorized"]
    assert after == before + 1
