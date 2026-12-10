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
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.asset import Asset
from app.models.assertion import Assertion
from app.models.evidence import Evidence, asset_evidence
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
FIELD_PHOTO = "plugin:wardrobe/photo"
FIELD_CROP = "plugin:wardrobe/crop"

WARDROBE_FIELDS = (FIELD_COLOUR, FIELD_COLOUR2, FIELD_SIZE, FIELD_WEARER,
                   FIELD_PHOTO, FIELD_CROP)

CROP_KEYS = ("x", "y", "w", "h")

MAX_SIZE_CHARS = 12


def garment_parts() -> set[str]:
    """Parts whose module is `clothing` — the single source is `MODULE_FOR_KIND`."""
    return {kind for kind, module in MODULE_FOR_KIND.items() if module == "clothing"}


def _validate_crop(crop: object) -> dict[str, float]:
    """Crop fractions of the original image: exactly {x,y,w,h}, each a number
    (bool is not a number), 0 <= x, 0 <= y, 0 < w, 0 < h, x+w <= 1, y+h <= 1."""
    if not isinstance(crop, dict) or set(crop.keys()) != set(CROP_KEYS):
        raise HTTPException(status_code=422, detail="invalid crop")
    vals: dict[str, float] = {}
    for key in CROP_KEYS:
        value = crop[key]
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            raise HTTPException(status_code=422, detail="invalid crop")
        vals[key] = float(value)
    if not (0 <= vals["x"] and 0 <= vals["y"] and 0 < vals["w"]
            and 0 < vals["h"] and vals["x"] + vals["w"] <= 1
            and vals["y"] + vals["h"] <= 1):
        raise HTTPException(status_code=422, detail="invalid crop")
    return vals


def _validate_photo_evidence(db: Session, household_id: str, evidence_id: object) -> str:
    """The garment's photo: an existing image evidence row of this household."""
    if not isinstance(evidence_id, str):
        raise HTTPException(status_code=422, detail="unknown evidence")
    row = db.query(Evidence).filter_by(id=evidence_id).first()
    if row is None or row.household_id != household_id:
        raise HTTPException(status_code=422, detail="unknown evidence")
    if not row.media_type.startswith("image/"):
        raise HTTPException(status_code=422, detail="evidence is not an image")
    return row.id


def _link_photo(db: Session, asset_id: str, evidence_id: str) -> None:
    """Link the photo in the same transaction; an existing pair is kept as-is."""
    existing = db.scalars(
        select(asset_evidence.c.evidence_id).where(
            asset_evidence.c.asset_id == asset_id,
            asset_evidence.c.evidence_id == evidence_id,
        )
    ).first()
    if existing is None:
        db.execute(
            asset_evidence.insert(),
            [{"asset_id": asset_id, "evidence_id": evidence_id}],
        )


def _validate_new_photo(
    db: Session, household_id: str, evidence_id: str | None, crop: object,
) -> tuple[str | None, dict[str, float] | None]:
    """Photo + crop for a create: the crop needs a photo; all 422s, no writes."""
    if evidence_id is None:
        if crop is not None:
            raise HTTPException(status_code=422, detail="crop without a photo")
        return None, None
    ok_photo = _validate_photo_evidence(db, household_id, evidence_id)
    if crop is None:
        return ok_photo, None
    return ok_photo, _validate_crop(crop)


def _write_new_photo_facts(
    db: Session, asset_id: str, household_id: str,
    ok_photo: str | None, ok_crop: dict[str, float] | None,
) -> None:
    """Link row + photo/crop facts, inside the caller's transaction."""
    if ok_photo is None:
        return
    _link_photo(db, asset_id, ok_photo)
    upsert_assertion(db, asset_id, FIELD_PHOTO, ok_photo, household_id=household_id)
    if ok_crop is not None:
        upsert_assertion(db, asset_id, FIELD_CROP, ok_crop, household_id=household_id)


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
    photo = values.get(FIELD_PHOTO)
    crop = values.get(FIELD_CROP)
    sources: dict[str, str] = {}
    if colour is not None:
        sources["colour"] = colour[1]
    if colour2 is not None:
        sources["colour2"] = colour2[1]
    if size is not None:
        sources["size"] = size[1]
    if wearer is not None:
        sources["wearer_id"] = wearer[1]
    photo_out: dict[str, object] | None = None
    if photo is not None:
        sources["photo"] = photo[1]
        crop_out: object = crop[0] if crop is not None else None
        if crop is not None:
            sources["crop"] = crop[1]
        photo_out = {"evidence_id": photo[0], "crop": crop_out}
    return {
        "id": asset.id,
        "display_name": asset.display_name,
        "part": asset.asset_type,
        "colour": colour[0] if colour is not None else None,
        "colour2": colour2[0] if colour2 is not None else None,
        "size": size[0] if size is not None else None,
        "wearer_id": wearer[0] if wearer is not None else None,
        "photo": photo_out,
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
    evidence_id: str | None = None, crop: object = None,
) -> dict[str, object]:
    """Validate, then create the asset and its assertion facts.

    Validation runs before any write, so a 422 writes nothing. The asset goes
    through `asset_service.create_asset` (which sets `asset_kind` to
    `kind=<part>, module="clothing"`); the facts go through `upsert_assertion`
    with `source_type="user"`. An absent `wearer_id` writes no assertion
    (`Unassigned` reads back as null).

    The photo is NOT passed through `create_asset`'s `evidence_ids`: with no
    name, `resolve_display_name` would name the garment after the photo's file
    name. Instead the Wardrobe service inserts the `asset_evidence` link row
    itself, in the same transaction before the one commit. Which photo is the
    garment's is the accepted `plugin:wardrobe/photo` assertion (the evidence
    id); the crop is `plugin:wardrobe/crop` (`{"x","y","w","h"}` fractions).
    """
    if db.query(Household).filter_by(id=household_id).first() is None:
        raise HTTPException(status_code=404, detail="Household not found")
    ok_part, ok_colour, ok_colour2, ok_size, ok_wearer = validate_new_garment(
        db, household_id, part, colour, colour2, size, wearer_id
    )
    ok_photo, ok_crop = _validate_new_photo(db, household_id, evidence_id, crop)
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
    _write_new_photo_facts(db, asset.id, household_id, ok_photo, ok_crop)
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


def _validate_patch_photo(
    db: Session, household_id: str, changes: dict,
) -> tuple[str | None, bool]:
    """New photo id + whether the photo changes. An explicit null is refused:
    a garment keeps its photo once it has one."""
    if "evidence_id" not in changes:
        return None, False
    raw = changes["evidence_id"]
    if raw is None:
        raise HTTPException(status_code=422, detail="a garment keeps its photo")
    return _validate_photo_evidence(db, household_id, raw), True


def _validate_patch_crop(
    changes: dict, has_photo: bool,
) -> tuple[dict[str, float] | None, bool, bool]:
    """Crop value + clears + present. A crop needs a photo (current or new)."""
    if "crop" not in changes:
        return None, False, False
    raw = changes["crop"]
    if raw is None:
        return None, True, True
    if not has_photo:
        raise HTTPException(status_code=422, detail="crop without a photo")
    return _validate_crop(raw), False, True


def _write_patch_optional_fact(
    db: Session, asset_id: str, household_id: str, changes: dict,
    key: str, field_path: str, value: str | None, clears: bool,
) -> None:
    """One nullable patch field: absent stays, null clears, else upsert."""
    if key not in changes:
        return
    if clears:
        _clear_wardrobe_fact(db, asset_id, field_path, household_id)
    else:
        if value is None:
            raise AssertionError(f"{key} validated but missing")
        upsert_assertion(db, asset_id, field_path, value, household_id=household_id)


def _write_patch_photo_facts(
    db: Session, asset_id: str, household_id: str,
    ok_photo: str | None, photo_changed: bool,
    ok_crop: dict[str, float] | None, crop_clears: bool, crop_present: bool,
) -> None:
    """Photo/crop half of a patch write. A new photo clears the old crop
    unless the same body sends one; a crop alone needs a current photo."""
    if photo_changed:
        if ok_photo is None:
            raise AssertionError("photo validated but missing")
        _link_photo(db, asset_id, ok_photo)
        upsert_assertion(db, asset_id, FIELD_PHOTO, ok_photo, household_id=household_id)
        if not crop_present:
            _clear_wardrobe_fact(db, asset_id, FIELD_CROP, household_id)
            return
        if crop_clears:
            _clear_wardrobe_fact(db, asset_id, FIELD_CROP, household_id)
        else:
            if ok_crop is None:
                raise AssertionError("crop validated but missing")
            upsert_assertion(db, asset_id, FIELD_CROP, ok_crop, household_id=household_id)
    elif crop_present:
        if crop_clears:
            _clear_wardrobe_fact(db, asset_id, FIELD_CROP, household_id)
        else:
            if ok_crop is None:
                raise AssertionError("crop validated but missing")
            upsert_assertion(db, asset_id, FIELD_CROP, ok_crop, household_id=household_id)


def _write_patch_facts(
    db: Session, asset_id: str, household_id: str, changes: dict,
    ok_colour: str | None, ok_colour2: str | None, colour2_clears: bool,
    ok_size: str | None, size_clears: bool,
    ok_wearer: str | None, wearer_clears: bool,
    ok_photo: str | None, photo_changed: bool,
    ok_crop: dict[str, float] | None, crop_clears: bool, crop_present: bool,
) -> None:
    if ok_colour is not None:
        upsert_assertion(db, asset_id, FIELD_COLOUR, ok_colour, household_id=household_id)
    _write_patch_optional_fact(
        db, asset_id, household_id, changes,
        "colour2", FIELD_COLOUR2, ok_colour2, colour2_clears,
    )
    _write_patch_optional_fact(
        db, asset_id, household_id, changes,
        "size", FIELD_SIZE, ok_size, size_clears,
    )
    _write_patch_optional_fact(
        db, asset_id, household_id, changes,
        "wearer_id", FIELD_WEARER, ok_wearer, wearer_clears,
    )
    _write_patch_photo_facts(
        db, asset_id, household_id,
        ok_photo, photo_changed, ok_crop, crop_clears, crop_present,
    )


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
    ok_photo, photo_changed = _validate_patch_photo(db, household_id, changes)
    has_photo = photo_changed or (
        db.query(Assertion)
        .filter_by(asset_id=asset.id, field_path=FIELD_PHOTO, review_state="accepted")
        .first()
        is not None
    )
    ok_crop, crop_clears, crop_present = _validate_patch_crop(changes, has_photo)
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
        ok_photo, photo_changed, ok_crop, crop_clears, crop_present,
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
