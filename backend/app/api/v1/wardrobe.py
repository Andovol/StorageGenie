"""SG-403 W-b1 hidden Wardrobe API — DORMANT behind `settings.sg_wardrobe_enabled`.

Every route here is gated by the router-level dependency: with the flag OFF
(the default, and the state production ships in until the owner's word after
the mock-clothes walk, D49) each route answers 404, so nothing the owner sees
changes. Request/response models live in this file (no new schemas module).
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.services import wardrobe as wardrobe_service


def _require_wardrobe_enabled() -> None:
    if not settings.sg_wardrobe_enabled:
        raise HTTPException(status_code=404, detail="Not Found")


router = APIRouter(dependencies=[Depends(_require_wardrobe_enabled)])


class GarmentCreate(BaseModel):
    part: str
    colour: str
    colour2: str | None = None
    size: str | None = None
    wearer_id: str | None = None
    display_name: str | None = None
    evidence_id: str | None = None
    crop: dict[str, object] | None = None


class GarmentPatch(BaseModel):
    part: str | None = None
    colour: str | None = None
    colour2: str | None = None
    size: str | None = None
    wearer_id: str | None = None
    display_name: str | None = None
    evidence_id: str | None = None
    crop: dict[str, object] | None = None


@router.get("/wardrobe/palette")
def read_palette() -> dict[str, object]:
    return {"items": list(wardrobe_service.PALETTE)}


@router.post("/wardrobe/garments", status_code=201)
def post_garment(
    payload: GarmentCreate,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    return wardrobe_service.create_garment(
        db,
        household_id,
        payload.part,
        payload.colour,
        payload.colour2,
        payload.size,
        payload.wearer_id,
        payload.display_name,
        payload.evidence_id,
        payload.crop,
    )


@router.get("/wardrobe/garments")
def read_garments(
    household_id: str = Query(...),
    part: str | None = Query(default=None),
    colour: str | None = Query(default=None),
    wearer: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    return {
        "items": wardrobe_service.list_garments(
            db, household_id, part=part, colour=colour, wearer=wearer
        )
    }


@router.get("/wardrobe/garments/{garment_id}")
def read_garment(
    garment_id: str,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    item = wardrobe_service.get_garment(db, household_id, garment_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Garment not found")
    return item


@router.patch("/wardrobe/garments/{garment_id}")
def patch_garment(
    garment_id: str,
    payload: GarmentPatch,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
    if_match: str | None = Header(default=None, alias="If-Match"),
) -> dict[str, object]:
    current = wardrobe_service.get_garment(db, household_id, garment_id)
    if current is None:
        raise HTTPException(status_code=404, detail="Garment not found")
    if if_match is not None:
        try:
            expected = int(if_match)
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid If-Match header")
        if current["version"] != expected:
            raise HTTPException(
                status_code=409,
                detail=f"Version mismatch: expected {expected}, got {current['version']}",
            )
    data = payload.model_dump(exclude_unset=True)
    if not data:
        raise HTTPException(status_code=422, detail="No fields to update")
    item = wardrobe_service.update_garment(db, household_id, garment_id, data)
    if item is None:
        raise HTTPException(status_code=404, detail="Garment not found")
    return item
