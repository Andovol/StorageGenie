"""SG-403 W-b1 — hidden Wardrobe service (flag-gated, no plugin registered).

A garment is an `asset` whose `asset_type` is its part. The part set is read
from `MODULE_FOR_KIND` (parts whose module is `clothing`) — never a second
list. Facts are accepted assertions written through `upsert_assertion` under
the `plugin:wardrobe/` field paths. No taxonomy category is registered, so
Pantry, expiry and analytics never see these rows; the catalog's own
`exclude_module` / `only_module` helpers keep the `clothing` module off those
surfaces.
"""

from __future__ import annotations

import json

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.asset import Asset
from app.models.assertion import Assertion
from app.models.household import Household
from app.models.user import User
from app.services import audit_service
from app.services.asset_kind import MODULE_FOR_KIND, only_module
from app.services.asset_service import create_asset, update_asset
from app.services.assertion_service import upsert_assertion

PALETTE: list[str] = [
    "black", "white", "grey", "navy", "blue", "light-blue",
    "green", "olive", "yellow", "orange", "red", "pink",
    "purple", "brown", "beige", "cream",
]

FIELD_COLOUR = "plugin:wardrobe/colour"
FIELD_COLOUR2 = "plugin:wardrobe/colour2"
FIELD_SIZE = "plugin:wardrobe/size"
FIELD_WEARER = "plugin:wardrobe/wearer"

WARDROBE_FIELDS = (FIELD_COLOUR, FIELD_COLOUR2, FIELD_SIZE, FIELD_WEARER)

MAX_SIZE_CHARS = 12


def garment_parts() -> set[str]:
    """Parts whose module is `clothing` — the single source is `MODULE_FOR_KIND`."""
    return {kind for kind, module in MODULE_FOR_KIND.items() if module == "clothing"}


def _colour_or_422(name: str, value: object) -> str:
    if not isinstance(value, str) or value not in PALETTE:
        raise HTTPException(status_code=422, detail=f"unknown {name} colour")
    return value


def validate_new_garment(
    db: Session, household_id: str, part: object, colour: object,
    colour2: object, size: object, wearer_id: object,
) -> tuple[str, str, str | None, str | None, str | None]:
    """Validate-first-then-write: every 422 below writes nothing (SG403-A7)."""
    if not isinstance(part, str) or part not in garment_parts():
        raise HTTPException(status_code=422, detail="unknown garment part")
    ok_colour = _colour_or_422("colour", colour)
    ok_colour2: str | None = None
    if colour2 is not None:
        ok_colour2 = _colour_or_422("colour2", colour2)
    ok_size: str | None = None
    if size is not None:
        if not isinstance(size, str) or len(size) > MAX_SIZE_CHARS:
            raise HTTPException(status_code=422, detail="size too long")
        ok_size = size
    ok_wearer: str | None = None
    if wearer_id is not None:
        if not isinstance(wearer_id, str):
            raise HTTPException(status_code=422, detail="unknown wearer")
        user = db.query(User).filter_by(id=wearer_id).first()
        if user is None or user.household_id != household_id:
            raise HTTPException(status_code=422, detail="unknown wearer")
        ok_wearer = user.id
    return part, ok_colour, ok_colour2, ok_size, ok_wearer


def _garment_to_dict(
    asset: Asset, values: dict[str, tuple[object, str]],
) -> dict[str, object]:
    colour = values.get(FIELD_COLOUR)
    colour2 = values.get(FIELD_COLOUR2)
    size = values.get(FIELD_SIZE)
    wearer = values.get(FIELD_WEARER)
    sources: dict[str, str] = {}
    if colour is not None:
        sources["colour"] = colour[1]
    if colour2 is not None:
        sources["colour2"] = colour2[1]
    if size is not None:
        sources["size"] = size[1]
    if wearer is not None:
        sources["wearer_id"] = wearer[1]
    return {
        "id": asset.id,
        "display_name": asset.display_name,
        "part": asset.asset_type,
        "colour": colour[0] if colour is not None else None,
        "colour2": colour2[0] if colour2 is not None else None,
        "size": size[0] if size is not None else None,
        "wearer_id": wearer[0] if wearer is not None else None,
        "sources": sources,
        "version": asset.version,
    }


def _batched_wardrobe_values(db: Session, asset_ids: list[str]) -> dict[str, dict[str, tuple[object, str]]]:
    """ONE batched assertion read for a page of garments — never one query per garment."""
    out: dict[str, dict[str, tuple[object, str]]] = {aid: {} for aid in asset_ids}
    if not asset_ids:
        return out
    rows = (
        db.query(Assertion)
        .filter(
            Assertion.asset_id.in_(asset_ids),
            Assertion.field_path.in_(WARDROBE_FIELDS),
            Assertion.review_state == "accepted",
        )
        .order_by(Assertion.created_at.desc(), Assertion.id.desc())
        .all()
    )
    for row in rows:
        bucket = out.get(row.asset_id)
        if bucket is None or row.field_path in bucket:
            continue
        try:
            value = json.loads(row.value_json)
        except ValueError:
            continue
        bucket[row.field_path] = (value, row.source_type)
    return out


def create_garment(
    db: Session, household_id: str, part: str, colour: str,
    colour2: str | None, size: str | None, wearer_id: str | None,
    display_name: str | None,
) -> dict[str, object]:
    """Validate, then create the asset and its assertion facts.

    Validation runs before any write, so a 422 writes nothing. The asset goes
    through `asset_service.create_asset` (which sets `asset_kind` to
    `kind=<part>, module="clothing"`); the facts go through `upsert_assertion`
    with `source_type="user"`. An absent `wearer_id` writes no assertion
    (`Unassigned` reads back as null).
    """
    if db.query(Household).filter_by(id=household_id).first() is None:
        raise HTTPException(status_code=404, detail="Household not found")
    ok_part, ok_colour, ok_colour2, ok_size, ok_wearer = validate_new_garment(
        db, household_id, part, colour, colour2, size, wearer_id
    )
    payload: dict[str, object] = {"asset_type": ok_part}
    if display_name is not None:
        payload["display_name"] = display_name
    asset = create_asset(db, household_id, payload, commit=False)
    upsert_assertion(db, asset.id, FIELD_COLOUR, ok_colour, household_id=household_id)
    if ok_colour2 is not None:
        upsert_assertion(db, asset.id, FIELD_COLOUR2, ok_colour2, household_id=household_id)
    if ok_size is not None:
        upsert_assertion(db, asset.id, FIELD_SIZE, ok_size, household_id=household_id)
    if ok_wearer is not None:
        upsert_assertion(db, asset.id, FIELD_WEARER, ok_wearer, household_id=household_id)
    db.commit()
    db.refresh(asset)
    values = _batched_wardrobe_values(db, [asset.id])[asset.id]
    return _garment_to_dict(asset, values)


def _clear_wardrobe_fact(db: Session, asset_id: str, field_path: str, household_id: str) -> None:
    """Clear one wardrobe fact: supersede the accepted row, audit like `upsert_assertion`."""
    prev = (
        db.query(Assertion)
        .filter_by(asset_id=asset_id, field_path=field_path, review_state="accepted")
        .first()
    )
    if prev is None:
        return
    prev.review_state = "superseded"
    db.flush()
    audit_service.record(
        db,
        actor="api",
        action="assertion.upsert",
        entity_type="assertion",
        entity_id=prev.id,
        before={"field_path": field_path, "previous_review_state": "accepted"},
        after={"field_path": field_path, "value": None},
        household_id=household_id,
    )


def _validate_patch_part(changes: dict) -> str | None:
    if "part" not in changes:
        return None
    raw_part = changes["part"]
    if not isinstance(raw_part, str) or raw_part not in garment_parts():
        raise HTTPException(status_code=422, detail="unknown garment part")
    return raw_part


def _validate_patch_colour(changes: dict) -> str | None:
    if "colour" not in changes:
        return None
    raw_colour = changes["colour"]
    if raw_colour is None:
        raise HTTPException(status_code=422, detail="unknown colour colour")
    return _colour_or_422("colour", raw_colour)


def _validate_patch_colour2(changes: dict) -> tuple[str | None, bool]:
    if "colour2" not in changes:
        return None, False
    raw_c2 = changes["colour2"]
    if raw_c2 is None:
        return None, True
    return _colour_or_422("colour2", raw_c2), False


def _validate_patch_size(changes: dict) -> tuple[str | None, bool]:
    if "size" not in changes:
        return None, False
    raw_size = changes["size"]
    if raw_size is None:
        return None, True
    if not isinstance(raw_size, str) or len(raw_size) > MAX_SIZE_CHARS:
        raise HTTPException(status_code=422, detail="size too long")
    return raw_size, False


def _validate_patch_wearer(db: Session, household_id: str, changes: dict) -> tuple[str | None, bool]:
    if "wearer_id" not in changes:
        return None, False
    raw_w = changes["wearer_id"]
    if raw_w is None:
        return None, True
    if not isinstance(raw_w, str):
        raise HTTPException(status_code=422, detail="unknown wearer")
    user = db.query(User).filter_by(id=raw_w).first()
    if user is None or user.household_id != household_id:
        raise HTTPException(status_code=422, detail="unknown wearer")
    return user.id, False


def _write_patch_facts(
    db: Session, asset_id: str, household_id: str, changes: dict,
    ok_colour: str | None, ok_colour2: str | None, colour2_clears: bool,
    ok_size: str | None, size_clears: bool,
    ok_wearer: str | None, wearer_clears: bool,
) -> None:
    if ok_colour is not None:
        upsert_assertion(db, asset_id, FIELD_COLOUR, ok_colour, household_id=household_id)
    if "colour2" in changes:
        if colour2_clears:
            _clear_wardrobe_fact(db, asset_id, FIELD_COLOUR2, household_id)
        else:
            assert ok_colour2 is not None
            upsert_assertion(db, asset_id, FIELD_COLOUR2, ok_colour2, household_id=household_id)
    if "size" in changes:
        if size_clears:
            _clear_wardrobe_fact(db, asset_id, FIELD_SIZE, household_id)
        else:
            assert ok_size is not None
            upsert_assertion(db, asset_id, FIELD_SIZE, ok_size, household_id=household_id)
    if "wearer_id" in changes:
        if wearer_clears:
            _clear_wardrobe_fact(db, asset_id, FIELD_WEARER, household_id)
        else:
            assert ok_wearer is not None
            upsert_assertion(db, asset_id, FIELD_WEARER, ok_wearer, household_id=household_id)


def update_garment(
    db: Session, household_id: str, garment_id: str, changes: dict,
) -> dict[str, object] | None:
    """Edit any garment field; absent differs from null; one commit."""
    if db.query(Household).filter_by(id=household_id).first() is None:
        raise HTTPException(status_code=404, detail="Household not found")
    if not changes:
        raise HTTPException(status_code=422, detail="No fields to update")
    asset = db.query(Asset).filter_by(id=garment_id).first()
    if asset is None or asset.household_id != household_id:
        return None
    check = only_module(
        db.query(Asset).filter(Asset.id == asset.id), Asset.id, "clothing"
    ).first()
    if check is None:
        return None
    # Validate everything first (reuse create rules; part/colour may not be null).
    ok_part = _validate_patch_part(changes)
    ok_colour = _validate_patch_colour(changes)
    ok_colour2, colour2_clears = _validate_patch_colour2(changes)
    ok_size, size_clears = _validate_patch_size(changes)
    ok_wearer, wearer_clears = _validate_patch_wearer(db, household_id, changes)
    # One update_asset call (part/display_name if sent, else empty) so version +1.
    asset_payload: dict[str, object] = {}
    if ok_part is not None:
        asset_payload["asset_type"] = ok_part
    if "display_name" in changes:
        asset_payload["display_name"] = changes["display_name"]
    update_asset(db, asset, asset_payload, commit=False)
    _write_patch_facts(
        db, asset.id, household_id, changes,
        ok_colour, ok_colour2, colour2_clears,
        ok_size, size_clears, ok_wearer, wearer_clears,
    )
    db.commit()
    db.refresh(asset)
    values = _batched_wardrobe_values(db, [asset.id])[asset.id]
    return _garment_to_dict(asset, values)


def _matches_filters(
    part_value: str, values: dict[str, tuple[object, str]],
    part: str | None, colour: str | None, wearer: str | None,
) -> bool:
    """True when one garment's read-back values pass the list filters."""
    colour_val = values.get(FIELD_COLOUR)
    colour2_val = values.get(FIELD_COLOUR2)
    wearer_val = values.get(FIELD_WEARER)
    if part is not None and part_value != part:
        return False
    if colour is not None:
        main = colour_val[0] if colour_val is not None else None
        second = colour2_val[0] if colour2_val is not None else None
        if main != colour and second != colour:
            return False
    if wearer is not None:
        if wearer == "unassigned":
            if wearer_val is not None:
                return False
        elif wearer_val is None or wearer_val[0] != wearer:
            return False
    return True


def list_garments(
    db: Session, household_id: str, part: str | None = None,
    colour: str | None = None, wearer: str | None = None,
) -> list[dict[str, object]]:
    """One query for the household's garments, then ONE batched assertion read."""
    if db.query(Household).filter_by(id=household_id).first() is None:
        raise HTTPException(status_code=404, detail="Household not found")
    query = db.query(Asset).filter(Asset.household_id == household_id)
    query = only_module(query, Asset.id, "clothing")
    rows = query.order_by(Asset.created_at.desc(), Asset.id.desc()).all()
    values_by_asset = _batched_wardrobe_values(db, [a.id for a in rows])
    items: list[dict[str, object]] = []
    for asset in rows:
        values = values_by_asset[asset.id]
        if not _matches_filters(asset.asset_type, values, part, colour, wearer):
            continue
        items.append(_garment_to_dict(asset, values))
    return items


def get_garment(db: Session, household_id: str, garment_id: str) -> dict[str, object] | None:
    """One garment of this household, or None (the router answers 404)."""
    if db.query(Household).filter_by(id=household_id).first() is None:
        raise HTTPException(status_code=404, detail="Household not found")
    asset = db.query(Asset).filter_by(id=garment_id).first()
    if asset is None or asset.household_id != household_id:
        return None
    check = only_module(
        db.query(Asset).filter(Asset.id == asset.id), Asset.id, "clothing"
    ).first()
    if check is None:
        return None
    values = _batched_wardrobe_values(db, [asset.id])[asset.id]
    return _garment_to_dict(asset, values)
