"""SG-371 G3: saved searches accept `kind`.

Fed the shapes the API really sends (SG-322 rule): a `kind` save round-trips
through POST then GET, and an unknown key is still a 422 naming it.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Household


@pytest.fixture
def sg371_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):  # type: ignore[no-untyped-def]
    engine = create_engine(
        f"sqlite:///{tmp_path / 'sg371.db'}", connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session: Session = factory()
    household = Household(name="SG-371 Household")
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


def test_kind_save_round_trips(sg371_db) -> None:  # type: ignore[no-untyped-def]
    _, hh = sg371_db
    with TestClient(app) as client:
        r = client.post(
            "/v1/saved-searches",
            params={"household_id": hh},
            json={"name": "Food", "query": {"kind": "food_beverages"}},
        )
        assert r.status_code == 201, r.text
        body = r.json()
        assert body["query"] == {"kind": "food_beverages"}
        listed = client.get("/v1/saved-searches", params={"household_id": hh})
        assert listed.status_code == 200, listed.text
        assert listed.json()["items"][0]["query"] == {"kind": "food_beverages"}


def test_unknown_key_still_422(sg371_db) -> None:  # type: ignore[no-untyped-def]
    _, hh = sg371_db
    with TestClient(app) as client:
        r = client.post(
            "/v1/saved-searches",
            params={"household_id": hh},
            json={"name": "bad", "query": {"foo": 1}},
        )
        assert r.status_code == 422, r.text
        assert "foo" in r.text
