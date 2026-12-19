"""SG-428 G3: one shared dependency hiding Wardrobe-made garments.

Attached at `include_router` in `app/main.py` to the assets, locations,
relations, enrich and plugins routers, so it runs before those routers'
own switches and checks. No `asset_id` path parameter, or the Wardrobe
switch on, returns without a query; otherwise one `is_hidden_garment`
lookup by the indexed `asset_id`, and a hidden item answers the same
404 `Asset not found` as a missing one (any household).
"""

from __future__ import annotations

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.services.asset_kind import is_hidden_garment


def reject_hidden_garment(request: Request, db: Session = Depends(get_db)) -> None:
    asset_id = request.path_params.get("asset_id")
    if asset_id is None or settings.sg_wardrobe_enabled:
        return None
    if is_hidden_garment(db, asset_id):
        raise HTTPException(status_code=404, detail="Asset not found")
    return None
