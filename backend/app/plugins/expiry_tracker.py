"""The deterministic Expiry Tracker 1.0.0 domain contract.

This module contains data and validation only. In particular, it never derives a
date from the clock or from a shelf-life guess. A resolved expiry date is a
manual user assertion; an observed date can remain proposed pending review.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from datetime import date, datetime, timezone
from enum import StrEnum
from typing import Any

from sqlalchemy.orm import Session

from app.models.asset import Asset
from app.models.assertion import Assertion
from app.models.evidence import asset_evidence
from app.models.review_task import ReviewTask
from app.services import audit_service
from app.services.asset_kind import refresh_asset_kind
from app.services.observations import Observation
from app.services.providers.schemas import ExtractionOutput

PLUGIN_ID = "expiry-tracker"
PLUGIN_VERSION = "1.0.0"
FIELD_PREFIX = "plugin:expiry-tracker/"
CLASSIFICATION_FIELD = f"{FIELD_PREFIX}classification"
EXPIRY_FIELD = f"{FIELD_PREFIX}expiry_date"
EXTENSION_PREFIX = f"{FIELD_PREFIX}extension/"
MANUAL_ENTRY_TASK_TYPE = "expiry.manual_entry"
MANUAL_ENTRY_PROMPT = "Enter expiry date manually"


def manual_task_change() -> dict[str, object]:
    """The asset-side payload every `expiry.manual_entry` task carries (SG-270)."""
    return {"field_path": EXPIRY_FIELD, "prompt": MANUAL_ENTRY_PROMPT}


def requires_date_task(unknowns: object) -> bool:
    """True when an unknown names the expiry date itself (SG-271 G1).

    `needs_evidence` is provider-global: food prompt v4 sets it for a null
    `expiry_date`, cosmetics prompt v4 for an unknown `opened_date`. The date
    task collects an expiry date, so only an `items.<n>.expiry_date` unknown
    opens one. An unknown `opened_date` (or any other field) opens no task;
    the opened-date decision has no task kind and gets none here.
    """
    if not isinstance(unknowns, list):
        return False
    return any(
        isinstance(entry, str) and entry.split(".")[-1] == "expiry_date"
        for entry in unknowns
    )
# SG-240 D2: the opened date is a BARE field path carrying a bare JSON string
# ("YYYY-MM-DD"), matching the convention candidates.py writes and the planning
# and chat readers already expect.
OPENED_DATE_FIELD = "opened_date"


class DateType(StrEnum):
    EXPIRY_DATE = "expiry_date"
    BEST_BEFORE = "best_before"
    USE_BY = "use_by"
    MANUFACTURE_DATE = "manufacture_date"
    PERIOD_AFTER_OPENING = "period_after_opening"
    BATCH_LOT_CODE = "batch_lot_code"
    VALID_UNTIL = "valid_until"


class Unit(StrEnum):
    PIECE = "piece"
    UNIT = "unit"
    ML = "ml"
    L = "l"
    G = "g"
    KG = "kg"
    DOSE = "dose"
    TABLET = "tablet"
    APPLICATION = "application"


class NotificationTier(StrEnum):
    CRITICAL = "critical"
    URGENT = "urgent"
    UPCOMING = "upcoming"
    LONG_LEAD = "long_lead"


@dataclass(frozen=True)
class Category:
    slug: str
    label: str
    active: bool
    has_expiry: bool
    tier_defaults: dict[str, int]
    default_tier: str
    phase: str | None = None
    opened_date_tracking: bool = False
    # SG-240 D1: the after-opening window in months, DECLARED UNCALIBRATED.
    # Source: EU Regulation 1223/2009 Art. 19 — the printed period-after-opening
    # ("12M" open-jar) figure for cosmetics whose minimum durability exceeds 30
    # months. The printed figure varies per product (the pack may say 6M or 18M),
    # so this is a category default the countdown response names as such; a
    # per-item PAO override is parked.
    opened_window_months: int | None = None

    def profile(self, tier: str | None = None) -> dict[str, Any]:
        if not self.tier_defaults:
            return {
                "notification_tier": None,
                "notification_days": None,
                "tier_defaults": {},
                "opened_date_tracking": self.opened_date_tracking,
                "disposal_guidance": False,
            }
        selected = tier or self.default_tier
        if selected not in self.tier_defaults:
            raise ValueError(f"Unknown notification tier: {selected}")
        return {
            "notification_tier": selected,
            "notification_days": self.tier_defaults[selected],
            "tier_defaults": dict(self.tier_defaults),
            "opened_date_tracking": self.opened_date_tracking,
            "disposal_guidance": self.slug in {"food_beverages", "medicine_pharma"},
        }


FOOD_TIERS = {
    NotificationTier.CRITICAL.value: 1,
    NotificationTier.URGENT.value: 7,
    NotificationTier.UPCOMING.value: 30,
}
MEDICINE_TIERS = {
    NotificationTier.CRITICAL.value: 1,
    NotificationTier.URGENT.value: 3,
    NotificationTier.UPCOMING.value: 14,
}
COSMETICS_TIERS = {
    NotificationTier.CRITICAL.value: 7,
    NotificationTier.URGENT.value: 30,
    NotificationTier.UPCOMING.value: 90,
}

# SG-073 pilot profiles. The descriptor carries only the mode NAMES
# (`basic-expiry`, `long-lead-60-30`), not numbers, so these values are
# DECLARED UNCALIBRATED (`G-A9`), not read from a shipped row: Household =
# blueprint §9.1 "Basic expiry only — Minimal special logic" (one basic window);
# Documents = "Long-lead windows (60/30 day)" — the mode name's own 60/30 pair.
HOUSEHOLD_TIERS = {
    NotificationTier.UPCOMING.value: 30,
}
DOCUMENTS_TIERS = {
    NotificationTier.UPCOMING.value: 30,
    NotificationTier.LONG_LEAD.value: 60,
}

CATEGORIES: dict[str, Category] = {
    "food_beverages": Category(
        "food_beverages", "Food & beverages", True, True, FOOD_TIERS, NotificationTier.UPCOMING.value
    ),
    "medicine_pharma": Category(
        "medicine_pharma", "Medicine/pharma", True, True, MEDICINE_TIERS, NotificationTier.UPCOMING.value
    ),
    "cosmetics_personal_care": Category(
        "cosmetics_personal_care",
        "Cosmetics/personal care",
        True,
        True,
        COSMETICS_TIERS,
        NotificationTier.UPCOMING.value,
        opened_date_tracking=True,
        opened_window_months=12,
    ),
    "household_chemicals": Category(
        "household_chemicals",
        "Household chemicals",
        True,
        True,
        HOUSEHOLD_TIERS,
        NotificationTier.UPCOMING.value,
    ),
    "documents_other": Category(
        "documents_other",
        "Documents/other",
        True,
        True,
        DOCUMENTS_TIERS,
        NotificationTier.LONG_LEAD.value,
    ),
    "non_perishable": Category("non_perishable", "Non-perishable", True, False, {}, ""),
}

_CATEGORY_ALIASES = {
    "food": "food_beverages",
    "food and beverages": "food_beverages",
    "food & beverages": "food_beverages",
    "food-beverages": "food_beverages",
    "medicine": "medicine_pharma",
    "medicine/pharma": "medicine_pharma",
    "pharma": "medicine_pharma",
    "cosmetics": "cosmetics_personal_care",
    "cosmetics/personal care": "cosmetics_personal_care",
    "household": "household_chemicals",
    "household chemicals": "household_chemicals",
    "documents": "documents_other",
    "documents/other": "documents_other",
    "non-perishable": "non_perishable",
    "nonperishable": "non_perishable",
}

EXTENSION_SCHEMA: dict[str, Any] = {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "storage_location": {"type": "string", "enum": ["fridge", "freezer", "pantry", "bathroom_cabinet", "medicine_cabinet", "garage_utility", "custom"]},
        "notification_tier": {"type": "string", "enum": [tier.value for tier in NotificationTier]},
        "unit": {"type": "string", "enum": [unit.value for unit in Unit]},
        "quantity": {"type": "number"},
        "batch_lot_code": {"type": "string", "minLength": 1},
    },
}

_DATE_ALIASES = {
    "expiry": DateType.EXPIRY_DATE.value,
    "best-before": DateType.BEST_BEFORE.value,
    "use-by": DateType.USE_BY.value,
    "manufacture": DateType.MANUFACTURE_DATE.value,
    "pao": DateType.PERIOD_AFTER_OPENING.value,
    "batch-lot": DateType.BATCH_LOT_CODE.value,
    "valid-until": DateType.VALID_UNTIL.value,
}


class ExpiryValidationError(ValueError):
    pass


def canonical_category(value: object) -> Category:
    if not isinstance(value, str):
        raise ExpiryValidationError("category must be a string")
    key = value.strip().lower().replace("_", " ")
    slug = _CATEGORY_ALIASES.get(key, value.strip().lower())
    category = CATEGORIES.get(slug)
    if category is None:
        raise ExpiryValidationError(f"Unknown expiry-tracker category: {value}")
    if not category.active:
        raise ExpiryValidationError(
            f"Category {category.label} is inactive until {category.phase}"
        )
    return category


def canonical_date_type(value: object) -> str:
    if not isinstance(value, str):
        raise ExpiryValidationError("date_type must be one of the expiry-tracker date types")
    normalized = _DATE_ALIASES.get(value.strip().lower(), value.strip().lower())
    if normalized not in {item.value for item in DateType}:
        raise ExpiryValidationError(f"Invalid date_type: {value}")
    return normalized


def canonical_unit(value: object) -> str:
    if not isinstance(value, str) or value.strip().lower() not in {item.value for item in Unit}:
        raise ExpiryValidationError(f"Invalid unit: {value}")
    return value.strip().lower()


def validate_extension_attributes(attributes: object) -> dict[str, object]:
    if not isinstance(attributes, dict):
        raise ExpiryValidationError("extension attributes must be an object")
    core_fields = {"identifier", "condition", "location", "status"}
    for key in attributes:
        if key in core_fields:
            raise ExpiryValidationError(f"Extension cannot override core field: {key}")
        if key not in EXTENSION_SCHEMA["properties"]:
            raise ExpiryValidationError(f"Unsupported extension attribute: {key}")
    result: dict[str, object] = {}
    for key, value in attributes.items():
        schema = EXTENSION_SCHEMA["properties"][key]
        if schema["type"] == "number" and (isinstance(value, bool) or not isinstance(value, (int, float))):
            raise ExpiryValidationError(f"Extension attribute {key} must be a number")
        if schema["type"] == "string" and not isinstance(value, str):
            raise ExpiryValidationError(f"Extension attribute {key} must be a string")
        if "enum" in schema and value not in schema["enum"]:
            raise ExpiryValidationError(f"Invalid {key}: {value}")
        if schema.get("minLength") and isinstance(value, str) and not value:
            raise ExpiryValidationError(f"Extension attribute {key} must not be empty")
        result[key] = value
    return result


def parse_manual_entry(payload: dict[str, object]) -> dict[str, object]:
    raw_value = payload.get("expiry_date", payload.get("date"))
    if not isinstance(raw_value, str):
        raise ExpiryValidationError("expiry_date is required as YYYY-MM-DD")
    try:
        parsed = date.fromisoformat(raw_value)
    except ValueError as exc:
        raise ExpiryValidationError("expiry_date must be a valid YYYY-MM-DD date") from exc
    if parsed.isoformat() != raw_value:
        raise ExpiryValidationError("expiry_date must use YYYY-MM-DD format")
    result: dict[str, object] = {
        "expiry_date": raw_value,
        "date_type": canonical_date_type(payload.get("date_type", DateType.EXPIRY_DATE.value)),
    }
    if "unit" in payload:
        result["unit"] = canonical_unit(payload["unit"])
    return result


_DATE_PATTERN = re.compile(r"\b(20\d{2})[-/:](\d{1,2})[-/:](\d{1,2})\b")


def _observed_date(db: Session, asset: Asset) -> tuple[str, list[str]] | None:
    links = db.execute(asset_evidence.select().where(asset_evidence.c.asset_id == asset.id)).fetchall()
    evidence_ids = [row.evidence_id for row in links]
    if not evidence_ids:
        return None
    rows = (
        db.query(Observation)
        .filter(
            Observation.evidence_id.in_(evidence_ids),
            Observation.kind.in_(("ocr", "barcode_qr")),
        )
        .all()
    )
    for row in rows:
        try:
            value = json.loads(row.value_json)
        except json.JSONDecodeError:
            continue
        text = json.dumps(value, ensure_ascii=False)
        match = _DATE_PATTERN.search(text)
        if match:
            candidate = "-".join(match.groups())
            try:
                if date.fromisoformat(candidate):
                    return candidate, [row.evidence_id]
            except ValueError:
                continue
    return None


def _active_assertion(db: Session, asset_id: str, field_path: str) -> Assertion | None:

    return (
        db.query(Assertion)
        .filter(
            Assertion.asset_id == asset_id,
            Assertion.field_path == field_path,
            Assertion.review_state.not_in(("superseded", "rejected")),
        )
        .order_by(Assertion.created_at.desc(), Assertion.id.desc())
        .first()
    )


def _write_assertion(
    db: Session,
    asset: Asset,
    field_path: str,
    value: object,
    source_type: str,
    review_state: str,
    evidence_ids: list[str] | None,
) -> Assertion:
    previous = _active_assertion(db, asset.id, field_path)
    if previous is not None:
        if previous.review_state == review_state and json.loads(previous.value_json) == value:
            return previous
        previous.review_state = "superseded"
    assertion = Assertion(
        asset_id=asset.id,
        field_path=field_path,
        value_json=json.dumps(value, ensure_ascii=False),
        source_type=source_type,
        review_state=review_state,
        source_evidence_ids=json.dumps(evidence_ids) if evidence_ids else None,
    )
    db.add(assertion)
    db.flush()
    audit_service.record(
        db,
        actor="expiry-tracker",
        action="plugin.assertion.write",
        entity_type="assertion",
        entity_id=assertion.id,
        before={"field_path": field_path, "review_state": previous.review_state if previous else None},
        after={"field_path": field_path, "review_state": review_state, "value": value},
        household_id=asset.household_id,
    )
    return assertion


def _manual_task(db: Session, asset: Asset) -> ReviewTask:
    task = (
        db.query(ReviewTask)
        .filter_by(
            subject_ref=asset.id,
            household_id=asset.household_id,
            task_type=MANUAL_ENTRY_TASK_TYPE,
            status="open",
        )
        .first()
    )
    if task is not None:
        return task
    task = ReviewTask(
        task_type=MANUAL_ENTRY_TASK_TYPE,
        priority="high",
        subject_ref=asset.id,
        proposed_change=json.dumps(manual_task_change()),
        status="open",
        household_id=asset.household_id,
    )
    db.add(task)
    db.flush()
    return task


def apply_extraction_result(
    db: Session, asset: Asset, result: ExtractionOutput
) -> tuple[Assertion | None, ReviewTask | None]:
    """Map a validated extraction output onto the EXISTING manual-entry path.

    Callable mapping only — not a job step, no pipeline changes (SG-028 owns
    wiring). When the output carries needs_evidence AND names the expiry date
    unknown, this writes the SAME assertion kind classify_asset writes for a
    dateless asset (EXPIRY_FIELD, {"status": "unknown"}, review_state
    "needs_evidence") and opens the SAME "expiry.manual_entry" task via
    _manual_task — no new task type.
    source_type is "extraction" (not classify's "deterministic") so provenance
    stays honest. Outputs without a date unknown map to (None, None): nothing
    written, no task opened (SG-271 G1 — an unknown opened date is no date task).
    """
    if not result.needs_evidence or not requires_date_task(result.unknowns):
        return None, None
    assertion = _write_assertion(
        db,
        asset,
        EXPIRY_FIELD,
        {"status": "unknown"},
        "extraction",
        "needs_evidence",
        None,
    )
    return assertion, _manual_task(db, asset)


def _has_valid_expiry_date(value: object) -> bool:
    if not isinstance(value, dict):
        return False
    raw = value.get("expiry_date")
    if not isinstance(raw, str):
        return False
    try:
        parsed = date.fromisoformat(raw)
    except ValueError:
        return False
    return parsed.isoformat() == raw


def _accepted_expiry_value(assertion: Assertion | None) -> object:
    if assertion is None or assertion.review_state != "accepted":
        return None
    try:
        return json.loads(assertion.value_json)
    except json.JSONDecodeError:
        return None


def _proposed_expiry_value(assertion: Assertion | None) -> object:
    if assertion is None or assertion.review_state != "proposed":
        return None
    try:
        return json.loads(assertion.value_json)
    except json.JSONDecodeError:
        return None


def _candidate_committed_date(db: Session, asset: Asset) -> tuple[str, list[str] | None] | None:
    """The candidate-committed short-path date, if active and proposed (SG-271 G3/F4).

    Committed candidates store the AI's date under the bare `expiry_date` path,
    which the prefixed plugin readers never match — the reason classification
    used to treat the AI date as absent. Returns the date string plus its
    evidence ids, or None when there is no usable committed date.
    """
    row = (
        db.query(Assertion)
        .filter(
            Assertion.asset_id == asset.id,
            Assertion.field_path == "expiry_date",
            Assertion.review_state.not_in(("superseded", "rejected")),
        )
        .order_by(Assertion.created_at.desc(), Assertion.id.desc())
        .first()
    )
    if row is None or row.review_state != "proposed":
        return None
    try:
        raw = json.loads(row.value_json)
    except json.JSONDecodeError:
        return None
    if not isinstance(raw, str):
        return None
    try:
        evidence = json.loads(row.source_evidence_ids) if row.source_evidence_ids else None
    except json.JSONDecodeError:
        evidence = None
    return raw, evidence if isinstance(evidence, list) else None


def _adopt_candidate_committed_date(db: Session, asset: Asset) -> Assertion | None:
    """Adopt the committed AI date into the prefixed proposed slot (SG-271 G3/F4).

    A valid date rides the existing write path as a proposed plugin assertion
    (expiry-date kind, the AI's own evidence) and is returned; anything else
    yields None so the caller falls through to observed/unknown. No task opens
    for a date that is already on the item.
    """
    found = _candidate_committed_date(db, asset)
    if found is None:
        return None
    raw, evidence = found
    if not _has_valid_expiry_date({"expiry_date": raw}):
        return None
    return _write_assertion(
        db,
        asset,
        EXPIRY_FIELD,
        {"expiry_date": raw, "date_type": DateType.EXPIRY_DATE.value},
        "extraction",
        "proposed",
        evidence,
    )


def _resolve_dated_expiry(
    db: Session, asset: Asset, category: Category
) -> tuple[Assertion | None, ReviewTask | None]:
    """The expiry assertion and task for a category with expiry windows (SG-271).

    An accepted date wins, then a proposed one (the observed kind or the
    adopted AI kind — both stay proposed for the user to accept), then the
    candidate-committed AI date, adopted into the prefixed proposed slot. Only
    a genuinely dateless item writes `unknown` and opens a manual-entry task.
    """
    active = _active_assertion(db, asset.id, EXPIRY_FIELD)
    if _has_valid_expiry_date(_accepted_expiry_value(active)):
        return active, None
    if _has_valid_expiry_date(_proposed_expiry_value(active)):
        # SG-271 G3 (F4): the AI's proposed date survives classification.
        # It stays proposed for the user to accept on the asset page; no
        # manual-entry task opens for a date that is already on the item.
        return active, None
    adopted = _adopt_candidate_committed_date(db, asset)
    if adopted is not None:
        return adopted, None
    observed = None
    if category.slug != "documents_other":
        observed = _observed_date(db, asset)
    if observed is None:
        assertion = _write_assertion(
            db, asset, EXPIRY_FIELD, {"status": "unknown"}, "deterministic", "needs_evidence", None
        )
        return assertion, _manual_task(db, asset)
    return (
        _write_assertion(
            db,
            asset,
            EXPIRY_FIELD,
            {"expiry_date": observed[0], "date_type": DateType.EXPIRY_DATE.value},
            "deterministic",
            "proposed",
            observed[1],
        ),
        None,
    )


def classify_asset(db: Session, asset: Asset, category: Category, tier: str | None) -> dict[str, object]:
    if tier is not None and tier not in category.tier_defaults:
        raise ExpiryValidationError(f"Invalid notification_tier: {tier}")
    profile = category.profile(tier)
    classification = {"category": category.slug, "label": category.label, "profile": profile}
    _write_assertion(db, asset, CLASSIFICATION_FIELD, classification, "user", "accepted", None)
    active = _active_assertion(db, asset.id, EXPIRY_FIELD)
    expiry_assertion: Assertion | None = None
    task: ReviewTask | None = None
    resolved_tasks: list[ReviewTask] = []
    if category.has_expiry:
        expiry_assertion, task = _resolve_dated_expiry(db, asset, category)
    else:
        # SG-271 G3/G5: the committed AI date counts as an active date signal,
        # so Non-perishable still writes the deliberate accepted null for an
        # imported item (the engine keys its quiet count to that null).
        if active is not None or _candidate_committed_date(db, asset) is not None:
            expiry_assertion = _write_assertion(
                db, asset, EXPIRY_FIELD, None, "user", "accepted", None
            )
        resolved_tasks = (
            db.query(ReviewTask)
            .filter_by(
                subject_ref=asset.id,
                household_id=asset.household_id,
                task_type="expiry.manual_entry",
                status="open",
            )
            .all()
        )
        for resolved_task in resolved_tasks:
            resolved_task.status = "resolved"
        # SG-270 W8: a non-expiry category also resolves a split origin's date
        # task, exactly as the manual-entry path does (audited orphan row).
        resolved_ids = {resolved_task.id for resolved_task in resolved_tasks}
        asset_evidence_ids = [
            row.evidence_id
            for row in db.execute(
                asset_evidence.select().where(asset_evidence.c.asset_id == asset.id)
            ).fetchall()
        ]
        for orphan in _orphan_manual_tasks(db, asset, asset_evidence_ids):
            if orphan.id in resolved_ids:
                continue
            before = {"status": orphan.status}
            orphan.status = "resolved"
            audit_service.record(
                db,
                actor="expiry-tracker",
                action="review_task.resolve",
                entity_type="review_task",
                entity_id=orphan.id,
                before=before,
                after={
                    "status": orphan.status,
                    "resolution": {"manual_entry_orphan": True, "asset_id": asset.id},
                },
                household_id=orphan.household_id,
            )
            resolved_ids.add(orphan.id)
            resolved_tasks.append(orphan)
    # SG-385 W-a1: the accepted classification is the kind-defining write —
    # keep the side table equal in the same transaction (the caller commits).
    refresh_asset_kind(db, asset)
    return {
        "classification": classification,
        "expiry_assertion": expiry_assertion,
        "review_task": task,
        "resolved_review_task_ids": [resolved_task.id for resolved_task in resolved_tasks],
    }


def get_classification(db: Session, asset_id: str) -> Assertion | None:
    return _active_assertion(db, asset_id, CLASSIFICATION_FIELD)


def store_extensions(db: Session, asset: Asset, attributes: dict[str, object]) -> list[Assertion]:
    rows = []
    for key, value in attributes.items():
        rows.append(_write_assertion(db, asset, f"{EXTENSION_PREFIX}{key}", value, "user", "accepted", None))
    return rows


def _accepted_classification_category(db: Session, asset_id: str) -> Category | None:
    assertion = (
        db.query(Assertion)
        .filter(
            Assertion.asset_id == asset_id,
            Assertion.field_path == CLASSIFICATION_FIELD,
            Assertion.review_state == "accepted",
        )
        .order_by(Assertion.created_at.desc(), Assertion.id.desc())
        .first()
    )
    if assertion is None:
        return None
    try:
        value = json.loads(assertion.value_json)
    except json.JSONDecodeError:
        return None
    if not isinstance(value, dict):
        return None
    slug = value.get("category")
    if not isinstance(slug, str):
        return None
    return CATEGORIES.get(slug)


def parse_opened_date(value: object, *, today: date | None = None) -> str:
    """Validate an opened date: exact ``YYYY-MM-DD``, never after the live UTC day."""
    if not isinstance(value, str):
        raise ExpiryValidationError("opened_date is required as YYYY-MM-DD")
    try:
        parsed = date.fromisoformat(value)
    except ValueError as exc:
        raise ExpiryValidationError("opened_date must be a valid YYYY-MM-DD date") from exc
    if parsed.isoformat() != value:
        raise ExpiryValidationError("opened_date must use YYYY-MM-DD format")
    current_day = today if today is not None else datetime.now(timezone.utc).date()
    if parsed > current_day:
        raise ExpiryValidationError("opened_date must not be after today (UTC)")
    return value


def store_opened_date(
    db: Session, asset: Asset, value: object, *, today: date | None = None
) -> Assertion:
    """Store one accepted ``opened_date`` assertion (SG-240 D2).

    The asset must carry an accepted classification whose category tracks opened
    dates. The existing ``_write_assertion`` path is used so a new value
    supersedes the previous active one and the audit row is written exactly as
    every other plugin write does.
    """
    category = _accepted_classification_category(db, asset.id)
    if category is None:
        raise ExpiryValidationError(
            "Asset must have an accepted classification before recording an opened date"
        )
    if not category.opened_date_tracking:
        raise ExpiryValidationError(
            f"Opened-date tracking is not enabled for category: {category.slug}"
        )
    opened_date = parse_opened_date(value, today=today)
    return _write_assertion(
        db, asset, OPENED_DATE_FIELD, opened_date, "user", "accepted", None
    )


def clear_opened_date(db: Session, asset: Asset) -> Assertion | None:
    """Clear the active ``opened_date`` assertion (SG-256 D4).

    The asset must carry an accepted classification whose category tracks opened
    dates, exactly as ``store_opened_date`` requires. With no active accepted
    opened date this is a no-op: nothing is written and ``None`` is returned.
    Otherwise the existing ``_write_assertion`` path supersedes the old date with
    a new accepted assertion holding JSON ``null`` and records the same audit row.
    """
    category = _accepted_classification_category(db, asset.id)
    if category is None:
        raise ExpiryValidationError(
            "Asset must have an accepted classification before clearing an opened date"
        )
    if not category.opened_date_tracking:
        raise ExpiryValidationError(
            f"Opened-date tracking is not enabled for category: {category.slug}"
        )
    active = _active_assertion(db, asset.id, OPENED_DATE_FIELD)
    if active is None or active.review_state != "accepted":
        return None
    return _write_assertion(
        db, asset, OPENED_DATE_FIELD, None, "user", "accepted", None
    )


def get_active_expiry(db: Session, asset_id: str) -> Assertion | None:
    return _active_assertion(db, asset_id, EXPIRY_FIELD)


def has_accepted_expiry_or_clear(db: Session, asset_id: str) -> bool:
    """True when the asset already carries an accepted date or an accepted null (SG-270)."""
    assertion = _active_assertion(db, asset_id, EXPIRY_FIELD)
    value = _accepted_expiry_value(assertion)
    if assertion is None or value is None:
        return assertion is not None and assertion.review_state == "accepted"
    return _has_valid_expiry_date(value)


def clear_expiry_date(db: Session, asset: Asset) -> Assertion | None:
    """Clear the active ``expiry_date`` assertion (SG-258).

    The asset must carry an accepted classification with expiry windows. With no
    active expiry assertion this is a no-op: nothing is written and ``None`` is
    returned. Otherwise the existing write path supersedes the old row with a
    null accepted assertion, records the audit row, and resolves the open
    ``expiry.manual_entry`` task because the user chose no date.
    """
    classification = get_classification(db, asset.id)
    if classification is None:
        raise ExpiryValidationError(
            "Asset must be classified before clearing an expiry date"
        )
    try:
        category_slug = json.loads(classification.value_json)["category"]
    except (json.JSONDecodeError, KeyError, TypeError) as exc:
        raise ExpiryValidationError(
            "Asset must be classified before clearing an expiry date"
        ) from exc
    category = CATEGORIES.get(category_slug)
    if category is None or not category.has_expiry:
        raise ExpiryValidationError(
            "Expiry date clearing is not applicable to non-perishable assets"
        )
    active = _active_assertion(db, asset.id, EXPIRY_FIELD)
    if active is None:
        return None
    assertion = _write_assertion(
        db, asset, EXPIRY_FIELD, None, "user", "accepted", None
    )
    tasks = (
        db.query(ReviewTask)
        .filter_by(
            subject_ref=asset.id,
            household_id=asset.household_id,
            task_type="expiry.manual_entry",
            status="open",
        )
        .all()
    )
    for task in tasks:
        task.status = "resolved"
    return assertion


def _orphan_manual_tasks(
    db: Session, asset: Asset, evidence_ids: list[str]
) -> list[ReviewTask]:
    """Open manual-entry tasks on split origins that share this asset's evidence.

    SG-033 leaves an origin's `expiry.manual_entry` task orphaned when a
    multi-item candidate splits: the task stays on the retired origin while the
    children carry the unknowns and share the evidence. A real hand-entered date
    on a child's asset is the moment that orphan can be honestly resolved. A task
    whose origin did not share the evidence is left untouched.
    """
    if not evidence_ids:
        return []
    from app.services.candidates import SPLIT_ORIGIN_STATE, Candidate

    shared = {str(item) for item in evidence_ids}
    origin_ids: list[str] = []
    origins = (
        db.query(Candidate)
        .filter_by(state=SPLIT_ORIGIN_STATE, household_id=asset.household_id)
        .all()
    )
    for origin in origins:
        try:
            origin_evidence = json.loads(origin.evidence_ids_json)
        except json.JSONDecodeError:
            continue
        if not isinstance(origin_evidence, list):
            continue
        if shared & {str(item) for item in origin_evidence}:
            origin_ids.append(origin.id)
    if not origin_ids:
        return []
    return (
        db.query(ReviewTask)
        .filter(
            ReviewTask.subject_ref.in_(origin_ids),
            ReviewTask.household_id == asset.household_id,
            ReviewTask.task_type == "expiry.manual_entry",
            ReviewTask.status == "open",
        )
        .all()
    )


def store_manual_expiry(
    db: Session, asset: Asset, entry: dict[str, object], evidence_ids: list[str] | None
) -> tuple[Assertion, list[ReviewTask]]:
    classification = get_classification(db, asset.id)
    if classification is None:
        raise ExpiryValidationError("Asset must be classified before manual expiry entry")
    category = json.loads(classification.value_json)["category"]
    if not CATEGORIES[category].has_expiry:
        raise ExpiryValidationError("Manual expiry entry is not applicable to non-perishable assets")
    assertion = _write_assertion(
        db, asset, EXPIRY_FIELD, entry, "user", "accepted", evidence_ids
    )
    tasks = (
        db.query(ReviewTask)
        .filter_by(
            subject_ref=asset.id,
            household_id=asset.household_id,
            task_type="expiry.manual_entry",
            status="open",
        )
        .all()
    )
    for task in tasks:
        task.status = "resolved"
    resolved_ids = {task.id for task in tasks}
    asset_evidence_ids = [
        row.evidence_id
        for row in db.execute(
            asset_evidence.select().where(asset_evidence.c.asset_id == asset.id)
        ).fetchall()
    ]
    for task in _orphan_manual_tasks(db, asset, asset_evidence_ids):
        if task.id in resolved_ids:
            continue
        before = {"status": task.status}
        task.status = "resolved"
        audit_service.record(
            db,
            actor="expiry-tracker",
            action="review_task.resolve",
            entity_type="review_task",
            entity_id=task.id,
            before=before,
            after={
                "status": task.status,
                "resolution": {"manual_entry_orphan": True, "asset_id": asset.id},
            },
            household_id=task.household_id,
        )
        resolved_ids.add(task.id)
        tasks.append(task)
    return assertion, tasks
