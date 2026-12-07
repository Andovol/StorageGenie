"""SG-394 G2: a food import writes the food kind (D65/F1).

A food-template extraction item whose `category_proposed` does not resolve to
a known category other than `food_beverages` writes `food_beverages` as the
candidate's `asset_type`; the extractor's free-form sub-kind stays on the
proposal's item list (`ai_items`). Split children follow the same rule.
Non-food items, non-food templates, empty categories and null kinds keep the
raw value. (SG-394: a food import writes food_beverages (D65))
"""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.main import app
from app.models import Assertion, Household
from app.models.asset import Asset
from app.models.asset_kind import AssetKind
from app.models.job import Job
from app.services.candidates import Candidate, build_candidate_from_extraction, commit_candidate
from app.services.providers.schemas import ExtractionItem, ExtractionOutput, parse_extraction_output


def _scratch_db(tmp_path: Path, name: str) -> tuple[Session, str, sessionmaker]:
    engine = create_engine(f"sqlite:///{tmp_path / name}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, expire_on_commit=False)
    session: Session = factory()
    household = Household(name=f"SG-394 {name}")
    session.add(household)
    session.commit()
    return session, household.id, factory


def _job(session: Session, household_id: str) -> Job:
    job = Job(
        job_type="import",
        state="RUNNING",
        config_snapshot=json.dumps({"evidence_ids": []}),
        household_id=household_id,
    )
    session.add(job)
    session.commit()
    return job


def _item(**overrides: object) -> dict[str, object]:
    item: dict[str, object] = {
        "name": "Milk",
        "expiry_date": "2031-03-15",
        "date_type": "best_before",
        "confidence": 1.0,
        "uncertainty_reasons": [],
    }
    item.update(overrides)
    return item


def _payload(items: list[dict[str, object]]) -> dict[str, object]:
    return {"items": items, "unknowns": [], "needs_evidence": False}


def _analyzing(template: str | None = "extract-food-v4") -> dict[str, object]:
    analyzing: dict[str, object] = {
        "provider": "scripted",
        "model": "scripted-model-1",
        "provider_call_ids": ["call-1"],
    }
    if template is not None:
        analyzing["prompt_template_version"] = template
    return analyzing


def _candidate(session: Session, household_id: str, items: list[dict[str, object]], template: str | None = "extract-food-v4"):
    job = _job(session, household_id)
    extraction = parse_extraction_output(_payload(items))
    candidate = build_candidate_from_extraction(session, job, extraction, _analyzing(template))
    return candidate


def _proposal(candidate) -> dict[str, object]:  # type: ignore[no-untyped-def]
    return json.loads(candidate.proposed_fields_json)


# --------------------------------------------------------------------------- #
# T1 — food import writes food_beverages; sub-kind stays on the proposal
# --------------------------------------------------------------------------- #
def test_t1_food_import_writes_food_kind(tmp_path: Path) -> None:
    session, household_id, _factory = _scratch_db(tmp_path, "t1.db")
    try:
        candidate = _candidate(
            session, household_id, [_item(asset_type="dairy", category_proposed="dairy")]
        )
        proposal = _proposal(candidate)
        field = proposal["fields"]["asset_type"]
        assert field["value"] == "food_beverages"
        assert field["source_type"] == "extraction"
        assert field["confidence"] == 1.0
        assert field["provider"] == "scripted"
        assert field["model"] == "scripted-model-1"
        assert field["prompt_template_version"] == "extract-food-v4"
        assert field["provider_call_id"] == "call-1"
        assert proposal["ai_items"][0]["asset_type"] == "dairy"

        candidate.state = "accepted"
        result = commit_candidate(session, candidate)
        session.commit()
        asset = session.get(Asset, str(result["asset_id"]))
        assert asset is not None
        assert asset.asset_type == "food_beverages"
        kind_row = session.query(AssetKind).filter_by(asset_id=asset.id).one()
        assert kind_row.kind == "food_beverages"
        assert kind_row.module == "pantry"
        assert kind_row.source_assertion_id is None
        by_field = {
            row.field_path: row for row in session.query(Assertion).filter_by(asset_id=asset.id)
        }
        assert by_field["asset_type"].review_state == "proposed"
        assert by_field["asset_type"].source_type == "extraction"
        assert json.loads(by_field["asset_type"].value_json) == "food_beverages"
    finally:
        session.close()


# --------------------------------------------------------------------------- #
# T2 — split children each write the food kind, keeping their own sub-kind
# --------------------------------------------------------------------------- #
def test_t2_split_children_write_food_kind(tmp_path: Path) -> None:
    session, household_id, factory = _scratch_db(tmp_path, "t2.db")
    try:
        candidate = _candidate(
            session,
            household_id,
            [
                _item(name="Milk", asset_type="snack", category_proposed="snack"),
                _item(name="Cola", asset_type="beverage", category_proposed="beverage"),
            ],
        )
        session.commit()

        def override_get_db():  # type: ignore[no-untyped-def]
            request_session: Session = factory()
            try:
                yield request_session
            finally:
                request_session.close()

        app.dependency_overrides[get_db] = override_get_db
        with TestClient(app) as client:
            response = client.post(
                f"/v1/candidates/{candidate.id}/split",
                params={"household_id": household_id},
                json={"item_indexes": [0, 1]},
            )
        assert response.status_code == 200, response.text
        children = response.json()["children"]
        assert len(children) == 2
        assert children[0]["fields"]["asset_type"]["value"] == "food_beverages"
        assert children[0]["fields"]["asset_type"]["source_type"] == "extraction"
        assert children[1]["fields"]["asset_type"]["value"] == "food_beverages"
        assert children[1]["fields"]["asset_type"]["source_type"] == "extraction"

        session.expire_all()
        first, second = (
            session.query(Candidate).filter_by(id=children[0]["id"]).one(),
            session.query(Candidate).filter_by(id=children[1]["id"]).one(),
        )
        assert json.loads(first.proposed_fields_json)["ai_items"][0]["asset_type"] == "snack"
        assert json.loads(second.proposed_fields_json)["ai_items"][0]["asset_type"] == "beverage"
    finally:
        app.dependency_overrides.pop(get_db, None)
        session.close()


# --------------------------------------------------------------------------- #
# T3 — non-food items keep their raw kind (candidate and commit)
# --------------------------------------------------------------------------- #
@pytest.mark.parametrize(
    "category_proposed,asset_type",
    [
        ("medicine", "painkiller"),
        ("cosmetics", "lipstick"),
        ("non-perishable", "batteries"),
        ("dairy", "medicine"),
    ],
)
def test_t3_non_food_items_keep_raw_kind(
    tmp_path: Path, category_proposed: str, asset_type: str
) -> None:
    session, household_id, _factory = _scratch_db(tmp_path, f"t3-{category_proposed}.db")
    try:
        candidate = _candidate(
            session,
            household_id,
            [_item(asset_type=asset_type, category_proposed=category_proposed)],
        )
        proposal = _proposal(candidate)
        assert proposal["fields"]["asset_type"]["value"] == asset_type
        assert proposal["fields"]["asset_type"]["source_type"] == "extraction"

        candidate.state = "accepted"
        result = commit_candidate(session, candidate)
        session.commit()
        asset = session.get(Asset, str(result["asset_id"]))
        assert asset is not None
        assert asset.asset_type == asset_type
        kind_row = session.query(AssetKind).filter_by(asset_id=asset.id).one()
        assert kind_row.kind == asset_type
    finally:
        session.close()


# --------------------------------------------------------------------------- #
# T4 — empty category_proposed keeps the raw kind
# --------------------------------------------------------------------------- #
@pytest.mark.parametrize("category_proposed", [None, ""])
def test_t4_empty_category_keeps_raw_kind(tmp_path: Path, category_proposed: object) -> None:
    # The schema rejects a blank slug at parse, so the "" sub-case bypasses
    # validation with model_construct (the rule itself must still keep raw).
    session, household_id, _factory = _scratch_db(tmp_path, "t4.db")
    try:
        job = _job(session, household_id)
        if category_proposed == "":
            raw_item = ExtractionItem.model_construct(
                name="Milk",
                expiry_date="2031-03-15",
                date_type="best_before",
                asset_type="dairy",
                category_proposed="",
                confidence=1.0,
                uncertainty_reasons=[],
            )
            extraction = ExtractionOutput.model_construct(
                items=[raw_item], unknowns=[], needs_evidence=False
            )
        else:
            extraction = parse_extraction_output(
                _payload([_item(asset_type="dairy", category_proposed=None)])
            )
        candidate = build_candidate_from_extraction(session, job, extraction, _analyzing())
        proposal = _proposal(candidate)
        assert proposal["fields"]["asset_type"]["value"] == "dairy"
    finally:
        session.close()


# --------------------------------------------------------------------------- #
# T5 — non-food templates keep the raw kind
# --------------------------------------------------------------------------- #
@pytest.mark.parametrize("template", ["extract-medicine-v4", "extract-cosmetics-v4"])
def test_t5_non_food_templates_keep_raw_kind(tmp_path: Path, template: str) -> None:
    session, household_id, _factory = _scratch_db(tmp_path, "t5.db")
    try:
        candidate = _candidate(
            session, household_id, [_item(asset_type="dairy", category_proposed="dairy")], template
        )
        proposal = _proposal(candidate)
        assert proposal["fields"]["asset_type"]["value"] == "dairy"
    finally:
        session.close()


# --------------------------------------------------------------------------- #
# T6 — null asset_type stays today's deterministic "unknown"
# --------------------------------------------------------------------------- #
def test_t6_null_kind_stays_unknown(tmp_path: Path) -> None:
    session, household_id, _factory = _scratch_db(tmp_path, "t6.db")
    try:
        candidate = _candidate(
            session, household_id, [_item(asset_type=None, category_proposed="dairy")]
        )
        proposal = _proposal(candidate)
        assert proposal["fields"]["asset_type"]["value"] == "unknown"
        assert proposal["fields"]["asset_type"]["source_type"] == "deterministic"
    finally:
        session.close()


# --------------------------------------------------------------------------- #
# T7 — missing prompt_template_version keeps the raw kind
# --------------------------------------------------------------------------- #
def test_t7_missing_template_version_keeps_raw_kind(tmp_path: Path) -> None:
    session, household_id, _factory = _scratch_db(tmp_path, "t7.db")
    try:
        job = _job(session, household_id)
        extraction = parse_extraction_output(
            _payload([_item(asset_type="dairy", category_proposed="dairy")])
        )
        candidate = build_candidate_from_extraction(session, job, extraction, _analyzing(None))
        proposal = _proposal(candidate)
        assert proposal["fields"]["asset_type"]["value"] == "dairy"
    finally:
        session.close()
