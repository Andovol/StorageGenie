"""SG-385 G2: the one refresh function every kind writer calls.

`MODULE_FOR_KIND` moves the temporary frontend map
(`frontend/src/modules/temporaryCategoryModuleMap.ts:9-11`, `food_beverages ->
pantry`) into the backend and extends it with the six P2 garment parts
(`top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory` -> `clothing`);
anything else maps to `None` (no module yet). `refresh_asset_kind` computes
the kind with today's rule exactly — via `kind_and_winner` in
`effective_kind.py` (never a second copy of the rule) — and inserts or
updates the item's one `asset_kind` row in the same transaction. It never
writes `asset` or `assertion`.
"""

from __future__ import annotations

# The named module map: classification/asset_type kind -> module, else None.
MODULE_FOR_KIND: dict[str, str] = {
    "food_beverages": "pantry",
    "top": "clothing",
    "jacket": "clothing",
    "bottom": "clothing",
    "one-piece": "clothing",
    "shoes": "clothing",
    "accessory": "clothing",
}


def exclude_module(query, asset_id_column, module: str = "clothing"):  # type: ignore[no-untyped-def]
    """SG-397 W-a3a: keep items whose `asset_kind.module` is not `module`.

    `NOT EXISTS (asset_kind row of this item with module = <module>)`, so an
    item with no row is kept and `module IS NULL` is kept — never an
    `outerjoin` with `module != <module>` alone, which drops NULL and missing
    rows (SQL `NULL != x` is unknown).
    """
    from sqlalchemy import select

    from app.models.asset_kind import AssetKind

    subq = (
        select(AssetKind.asset_id)
        .where(AssetKind.asset_id == asset_id_column, AssetKind.module == module)
        .exists()
    )
    return query.filter(~subq)


def only_module(query, asset_id_column, module: str):  # type: ignore[no-untyped-def]
    """SG-399 W-a3b1: keep only items whose `asset_kind.module` is `module`.

    `EXISTS (asset_kind row of this item with module = <module>)`, the mirror
    of `exclude_module`'s correlated-`EXISTS` shape, so an item with no row or
    `module IS NULL` is dropped and the kind word / `asset_type` are never
    read. An unknown value matches no row, yielding an empty page (200).
    """
    from sqlalchemy import select

    from app.models.asset_kind import AssetKind

    subq = (
        select(AssetKind.asset_id)
        .where(AssetKind.asset_id == asset_id_column, AssetKind.module == module)
        .exists()
    )
    return query.filter(subq)


def exclude_hidden_garments(query, asset_id_column):  # type: ignore[no-untyped-def]
    """SG-428 G1: drop only Wardrobe-made garments while the switch is off.

    Hidden = switch off AND an `asset_kind` row with module `clothing` AND
    any `plugin:wardrobe/colour` assertion (whatever its review state).
    Switch on returns the query unchanged. `FIELD_COLOUR` is imported
    inside the function because `wardrobe.py` imports this module at the
    top, so a top-level import here would be circular.
    """
    from app.config import settings

    if settings.sg_wardrobe_enabled:
        return query
    from sqlalchemy import and_, select

    from app.models.assertion import Assertion
    from app.models.asset_kind import AssetKind
    from app.services.wardrobe import FIELD_COLOUR

    kind_exists = (
        select(AssetKind.asset_id)
        .where(AssetKind.asset_id == asset_id_column, AssetKind.module == "clothing")
        .exists()
    )
    colour_exists = (
        select(Assertion.asset_id)
        .where(Assertion.asset_id == asset_id_column, Assertion.field_path == FIELD_COLOUR)
        .exists()
    )
    return query.filter(~and_(kind_exists, colour_exists))


def is_hidden_garment(db, asset_id) -> bool:  # type: ignore[no-untyped-def]
    """SG-428 G1: True only for an existing hidden garment (missing id: False)."""
    from app.config import settings

    if settings.sg_wardrobe_enabled:
        return False
    from sqlalchemy import select

    from app.models.assertion import Assertion
    from app.models.asset_kind import AssetKind
    from app.services.wardrobe import FIELD_COLOUR

    colour_exists = (
        select(Assertion.asset_id)
        .where(Assertion.asset_id == asset_id, Assertion.field_path == FIELD_COLOUR)
        .exists()
    )
    row = db.execute(
        select(AssetKind.asset_id).where(
            AssetKind.asset_id == asset_id,
            AssetKind.module == "clothing",
            colour_exists,
        )
    ).first()
    return row is not None


def refresh_asset_kind(db, asset) -> object:  # type: ignore[no-untyped-def]
    """Insert or update the item's one `asset_kind` row (same transaction).

    The kind is today's rule exactly (`kind_and_winner` over the item's
    assertions with `asset.asset_type` as fallback); the module is
    `MODULE_FOR_KIND.get(kind)`; `source_assertion_id` is the winning
    accepted classification's id or NULL. Only `asset_kind` is written.
    """
    from app.models.assertion import Assertion
    from app.models.asset_kind import AssetKind
    from app.services.effective_kind import kind_and_winner

    db.flush()
    rows = db.query(Assertion).filter_by(asset_id=asset.id).all()
    kind, winner_id = kind_and_winner(rows, asset.asset_type)
    module = MODULE_FOR_KIND.get(kind)
    existing = db.query(AssetKind).filter_by(asset_id=asset.id).one_or_none()
    if existing is None:
        row = AssetKind(
            asset_id=asset.id,
            module=module,
            kind=kind,
            source_assertion_id=winner_id,
        )
        db.add(row)
    else:
        existing.module = module
        existing.kind = kind
        existing.source_assertion_id = winner_id
        row = existing
    db.flush()
    return row
