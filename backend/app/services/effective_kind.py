"""SG-369 G1: the ONE effective-kind rule for every catalog read.

The effective kind of an asset is the `category` of its newest ACCEPTED
`plugin:expiry-tracker/classification` assertion (`review_state == "accepted"`
only — proposed, superseded and rejected rows never count; ties on
`created_at` broken by `id` DESC), else `asset.asset_type`. A slug no longer
in CATEGORIES still counts (it is the stored answer).

This module owns the rule. `backend/app/plugins/expiry_tracker.py` is
read-only for this slice: the rule is a catalog-read concern (filter + count
+ serialise), not an expiry-domain write, so it lives here rather than in
the plugin. The plugin's `CLASSIFICATION_FIELD` string is imported, never
duplicated, so the field identity stays single-sourced.

SQL: `effective_kind_expression()` is a correlated scalar subquery with
`func.json_extract(value_json, '$.category')` + `COALESCE(..., asset_type)`.
`json_extract` is SQLite-only: it is named here because the store column is
`Text` holding JSON (not a JSONB column), so dialect-neutral JSON operators
(`->>` etc.) have no column to work on, and a Python-side extraction cannot
run inside SQL before the cursor/`LIMIT` or inside a `GROUP BY` count. A
malformed `value_json` cannot occur — every writer uses `json.dumps` — so no
`json_valid` guard is added.
"""

from __future__ import annotations

from typing import Any

from sqlalchemy import func, select
from sqlalchemy.sql.elements import ColumnElement

from app.plugins.expiry_tracker import CLASSIFICATION_FIELD


def effective_kind_expression() -> ColumnElement[str]:
    """The effective kind as SQL, usable in filters, ordering and GROUP BY."""
    from app.models.assertion import Assertion
    from app.models.asset import Asset

    subq = (
        select(func.json_extract(Assertion.value_json, "$.category"))
        .where(
            Assertion.asset_id == Asset.id,
            Assertion.field_path == CLASSIFICATION_FIELD,
            Assertion.review_state == "accepted",
        )
        .order_by(Assertion.created_at.desc(), Assertion.id.desc())
        .limit(1)
        .correlate(Asset)
        .scalar_subquery()
    )
    return func.coalesce(subq, Asset.asset_type)


def effective_kinds_for_ids(db, asset_ids: list[str]) -> dict[str, str]:  # type: ignore[no-untyped-def]
    """One batched query mapping asset id -> effective kind (G2).

    Uses the SAME `effective_kind_expression()` as the `kind=` filter and the
    `kind` facet, so item, filter and facet can never disagree. Empty input
    issues no SELECT.
    """
    from app.models.asset import Asset

    if not asset_ids:
        return {}
    expr = effective_kind_expression()
    rows = db.query(Asset.id, expr.label("kind")).filter(Asset.id.in_(asset_ids)).all()
    return {str(asset_id): str(kind) for asset_id, kind in rows}


def _assertion_sort_key(ass) -> tuple[float, str]:  # type: ignore[no-untyped-def]
    """Total order matching SQL `ORDER BY created_at DESC, id DESC` (newest wins)."""
    ts = ass.created_at
    try:
        ts_val = float(ts.timestamp()) if ts is not None else -1.0
    except Exception:
        ts_val = -1.0
    return (ts_val, str(ass.id))


def kind_and_winner(assertions: list[Any], fallback_asset_type: str) -> tuple[str, str | None]:
    """SG-385 G2: the rule plus the winning row's id (one helper, no second copy).

    Same rule as `kind_from_assertions` (newest ACCEPTED classification,
    `created_at` DESC then `id` DESC; `category` string wins, else the
    fallback `asset_type`), but also returns the winning accepted
    classification's id — the row the SQL subquery in
    `effective_kind_expression()` picks (`ORDER BY created_at DESC, id DESC
    LIMIT 1` over accepted rows), even when its `category` is missing or
    malformed and the kind falls back (mirroring `COALESCE(json_extract(...),
    asset_type)`). `None` when no accepted classification exists.
    `kind_from_assertions` calls this (its own result unchanged). Zero SELECTs.
    """
    import json as _json

    candidates = [
        ass
        for ass in assertions
        if ass.field_path == CLASSIFICATION_FIELD and ass.review_state == "accepted"
    ]
    if not candidates:
        return fallback_asset_type, None
    best = max(candidates, key=_assertion_sort_key)
    winner_id = str(best.id)
    try:
        value = _json.loads(best.value_json)
    except ValueError:
        return fallback_asset_type, winner_id
    if not isinstance(value, dict):
        return fallback_asset_type, winner_id
    category = value.get("category")
    if isinstance(category, str) and category:
        return category, winner_id
    return fallback_asset_type, winner_id


def kind_from_assertions(assertions: list, fallback_asset_type: str) -> str:  # type: ignore[no-untyped-def]
    """The same rule applied to already-loaded assertion rows (detail path).

    Newest ACCEPTED classification only (`review_state == "accepted"`),
    `created_at` DESC then `id` DESC; `category` string wins, else the
    fallback `asset_type`. Zero SELECTs — the caller already holds
    `asset.assertions` via `selectinload`, so SG-136's one-SELECT batch is
    preserved. A malformed `value_json` or missing/non-string `category`
    falls back, mirroring `COALESCE(json_extract(...), asset_type)` in SQL.
    """
    kind, _winner = kind_and_winner(assertions, fallback_asset_type)
    return kind
