import json
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import and_, func, or_, select, text
from sqlalchemy.orm import Query as OrmQuery, Session, selectinload

from app.api.v1.relations import relations_for_asset
from app.config import settings
from app.db import get_db
from app.models.audit_event import AuditEvent
from app.models.asset import Asset
from app.models.evidence import Evidence, asset_evidence
from app.models.household import Household
from app.models.location import Location, asset_location
from app.models.saved_search import SavedSearch
from app.schemas.asset import AssetCreate, AssetUpdate
from app.schemas.common import decode_cursor, encode_cursor, loads_json
from app.schemas.saved_search import SAVED_SEARCH_QUERY_MAX_BYTES, SavedSearchCreate
from app.services import audit_service, lifecycle
from app.plugins.registry import iter_plugins
from app.services.asset_service import (
    AssetGoneError,
    AssetMergeError,
    attach_evidence,
    create_asset,
    mark_gone,
    merge_asset_redirect,
    put_back,
    adjust_quantity,
    GONE_REASON_FIELD,
    GONE_REASONS,
    update_asset,
)
from app.services.effective_kind import (
    effective_kind_expression,
    effective_kinds_for_ids,
)
from app.services.fts import ensure_asset_fts, sanitize_fts_query

router = APIRouter()


@router.get("/taxonomy")
def get_taxonomy() -> dict[str, object]:
    """The registered plugins' taxonomy descriptors (SG-065, read-only).

    Reflection over the REAL registry: defining a new domain is a registration,
    not a migration. A plugin registered without a descriptor is skipped; a
    descriptor with an empty category map serves ``categories: []`` (graceful).
    """
    plugins: list[dict[str, object]] = []
    for registered in iter_plugins():
        taxonomy = registered.taxonomy
        if taxonomy is None:
            continue
        plugins.append(
            {
                "plugin_id": taxonomy.plugin_id,
                "version": taxonomy.version,
                "categories": [
                    {
                        "id": category.id,
                        "name": category.name,
                        "active": category.active,
                        "notification": category.behavior.notification,
                        "opened_date_tracking": category.behavior.opened_date_tracking,
                        "chat": category.behavior.chat,
                    }
                    for category in taxonomy.categories
                ],
                "date_types": list(taxonomy.date_types),
                "units": list(taxonomy.units),
            }
        )
    return {"plugins": plugins}


@router.post("/assets", status_code=201)
def post_asset(
    payload: AssetCreate,
    household_id: str = Query(...),
    db: Session = Depends(get_db),  # type: ignore[no-untyped-def]
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
):  # type: ignore[no-untyped-def]
    # Idempotency replay is household-scoped (SG-185, owner D4): a key
    # registered by one household never hands its asset to another, so the
    # looked-up row is qualified by the requesting household. Same-household
    # changed payload is deliberately ignored -- the key wins and the ORIGINAL
    # row is returned (documented semantics, not a fingerprinting surface). A
    # foreign key behaves as a fresh key for the requester: `key` is globally
    # unique by schema, so it stays its first household's registration and the
    # requester's own row is created (the re-registration below rolls back).
    if idempotency_key:
        from app.models.idempotency import IdempotencyKey

        existing = db.query(IdempotencyKey).filter_by(key=idempotency_key).first()
        if existing and existing.response_json:
            data = json.loads(existing.response_json)
            a = db.query(Asset).options(selectinload(Asset.assertions)).filter_by(id=data["id"]).first()
            if a and a.household_id == household_id:
                return _asset_to_dict(a, db)
    a = create_asset(db, household_id, payload.model_dump())
    if idempotency_key:
        from app.models.idempotency import IdempotencyKey

        ik = IdempotencyKey(key=idempotency_key, response_json=json.dumps({"id": a.id}))
        db.add(ik)
        try:
            db.commit()
        except Exception:
            db.rollback()
    return _asset_to_dict(a, db)


def _gone_reason_from_assertions(assertions: list) -> str | None:  # type: ignore[no-untyped-def]
    """SG-298 G1 (R3): the gone reason from already-loaded assertion rows.

    Same rule as `get_gone_reason`: field `GONE_REASON_FIELD`,
    `review_state == "accepted"`, the latest by `created_at`, `value.reason`
    when it names a known reason, else `None`. The relationship holds every
    review state ordered by `field_path` (see `Asset.assertions`), so the
    latest-by-`created_at` pick happens here. A malformed value gives `None`
    by the same value checks `get_gone_reason` makes — no broad `except`.
    Split out of `_asset_to_dict` so that handler stays in budget.
    """
    latest = None
    for ass in assertions:
        if ass.field_path != GONE_REASON_FIELD or ass.review_state != "accepted":
            continue
        if latest is None:
            latest = ass
        elif ass.created_at is not None and (
            latest.created_at is None or ass.created_at > latest.created_at
        ):
            latest = ass
    if latest is None:
        return None
    try:
        value = json.loads(latest.value_json)
    except ValueError:
        value = None
    reason = value.get("reason") if isinstance(value, dict) else None
    return reason if isinstance(reason, str) and reason in GONE_REASONS else None


def _asset_to_dict(asset: Asset, db: Session) -> dict:  # type: ignore[no-untyped-def]
    # Evidence: Join Evidence and asset_evidence to fetch linked evidence in a single query
    evs = (
        db.query(Evidence)
        .join(asset_evidence, Evidence.id == asset_evidence.c.evidence_id)
        .filter(asset_evidence.c.asset_id == asset.id)
        .all()
    )
    evidence = [
        {
            "id": e.id,
            "sha256": e.sha256,
            "media_type": e.media_type,
            "storage_key": e.storage_key,
            "original_filename": e.original_filename,
            "size_bytes": e.size_bytes,
            "source_kind": e.source_kind,
        }
        for e in evs
    ]
    # Assertions — SG-136: read the `Asset.assertions` relationship (ordered by
    # `field_path` at the mapping) instead of one SELECT per asset. Callers that
    # serialize a collection eager-load it with `selectinload(Asset.assertions)`,
    # so a K-asset batch costs one assertion SELECT rather than K.
    assertions = []
    for ass in asset.assertions:
        assertions.append(
            {
                "id": ass.id,
                "field_path": ass.field_path,
                "value": loads_json(ass.value_json),
                "source_type": ass.source_type,
                "confidence": ass.confidence,
                "review_state": ass.review_state,
                "source_evidence_ids": loads_json(ass.source_evidence_ids),
                "created_at": ass.created_at.isoformat() if ass.created_at else None,
            }
        )
    audits = []
    for ae in (
        db.query(AuditEvent).filter_by(entity_type="asset", entity_id=asset.id).order_by(AuditEvent.timestamp).all()
    ):
        audits.append(
            {
                "id": ae.id,
                "actor": ae.actor,
                "action": ae.action,
                "before": loads_json(ae.before_json),
                "after": loads_json(ae.after_json),
                "timestamp": ae.timestamp.isoformat() if ae.timestamp else None,
            }
        )
    # SG-389: the catalog reads the stored `asset_kind` row (one query per
    # call is acceptable on this single-item route), else the raw type.
    from app.models.asset_kind import AssetKind as _DetailKind

    _kind_row = db.query(_DetailKind).filter_by(asset_id=asset.id).one_or_none()
    _kind = _kind_row.kind if _kind_row is not None else asset.asset_type
    out: dict[str, Any] = {
        "id": asset.id,
        "household_id": asset.household_id,
        "display_name": asset.display_name,
        "asset_type": asset.asset_type,
        "kind": _kind,
        "status": asset.status,
        "quantity": asset.quantity,
        "unit": asset.unit,
        "condition": asset.condition,
        "version": asset.version,
        "created_at": asset.created_at.isoformat() if asset.created_at else None,
        "updated_at": asset.updated_at.isoformat() if asset.updated_at else None,
        "evidence": evidence,
        "assertions": assertions,
        "audit_events": audits,
    }
    # SG-298 G1 (R3): the gone reason rides the assertion store, so the
    # detail read carries it from the assertions already loaded on the asset
    # (`asset.assertions`, the relationship SG-136 reads) — never one SELECT
    # per asset. `get_gone_reason` stays for its other caller
    # (`asset_service.mark_gone`).
    out["gone_reason"] = _gone_reason_from_assertions(asset.assertions)
    # SG-113: the reader half of the location write path (`PG-SC-02`). Only
    # added when the dormancy flag is ON, so the flag-OFF response stays
    # byte-identical to the pre-slice shape (no new key).
    if settings.sg_locations_enabled:
        assigned = (
            db.query(Location)
            .join(asset_location, Location.id == asset_location.c.location_id)
            .filter(asset_location.c.asset_id == asset.id)
            .order_by(Location.name, Location.id)
            .all()
        )
        out["locations"] = [
            {"id": loc.id, "name": loc.name, "parent_id": loc.parent_id} for loc in assigned
        ]
    # SG-114: the reader half of the relation write path (`PG-SC-02`). Added only
    # when the relations flag is ON, so the flag-OFF response stays byte-for-byte
    # identical (no new key) to the pre-slice shape. Both directions are served,
    # each row labelled with its direction from THIS asset's perspective.
    if settings.sg_relations_enabled:
        out["relations"] = relations_for_asset(db, asset.id, asset.household_id)
    return out


def _apply_asset_filters(
    query: OrmQuery[Asset],
    db: Session,
    *,
    q: str | None,
    asset_type: str | None,
    status: str | None,
    has_evidence: bool | None,
    kind: str | None = None,
    module: str | None = None,
) -> OrmQuery[Asset]:
    """The ONE filter set shared by `list_assets` and `asset_facets`.

    `asset_facets` calls it once per dimension with that dimension's own
    argument set to `None`, so a pill always shows the counts reachable by
    selecting it rather than only-the-selected-zero. `kind` matches the
    effective kind (SG-369 G1) in the SAME query, before cursor/`LIMIT`.
    `asset_type=` and `category=` keep their exact pre-slice meaning.
    `module=` (SG-399 W-a3b1) keeps only items with an `asset_kind` row with
    `module = <value>` (`EXISTS`, never the kind word nor `asset_type`).
    """
    # D49 § Leakage rules + SG-428 G2: only Wardrobe-made garments are left
    # out until the switch flips (`exclude_hidden_garments` checks the switch).
    from app.services.asset_kind import exclude_hidden_garments

    query = exclude_hidden_garments(query, Asset.id)
    if q:
        # MATCH is deliberately narrowed before the other filters are applied.
        ensure_asset_fts(db.connection())
        fts_ids = (
            select(text("asset_id"))
            .select_from(text("asset_fts"))
            .where(text("asset_fts MATCH :fts_query"))
            .params(fts_query=sanitize_fts_query(q))
        )
        query = query.filter(Asset.id.in_(fts_ids))
    if asset_type:
        query = query.filter(Asset.asset_type == asset_type)
    if status:
        query = query.filter(Asset.status == status)
    if has_evidence is not None:
        # Optimization: Use Core select() instead of ORM db.query() for subquery filters
        # to avoid heavy ORM Session/Query overhead during query compilation.
        evidence_subquery = select(asset_evidence.c.asset_id)
        if has_evidence:
            query = query.filter(Asset.id.in_(evidence_subquery))
        else:
            query = query.filter(~Asset.id.in_(evidence_subquery))
    if kind:
        query = query.filter(effective_kind_expression() == kind)
    if module:
        from app.services.asset_kind import only_module

        query = only_module(query, Asset.id, module)
    return query


def _facet_queries(
    db: Session,
    household_id: str,
    *,
    q: str | None,
    asset_type: str | None,
    status: str | None,
    has_evidence: bool | None,
    kind: str | None = None,
    module: str | None = None,
) -> dict[str, OrmQuery[Any]]:
    """Build (never execute) the aggregate query for each analyzed dimension.

    Each dimension omits its OWN filter: `asset_type` counts ignore the
    `asset_type` argument, `status` counts ignore `status`, the
    `has_evidence` base ignores `has_evidence`, and `kind` counts ignore
    `kind`. The three pre-slice maps keep their current values and scope
    (they still count raw `asset_type`, all statuses including ARCHIVED, and
    the evidence polarity); they additionally narrow by `kind` when a `kind`
    argument is present, like any other shared filter. The `kind` map counts
    exactly what `list_assets` would list: the shared filters plus the
    default exclusion of ARCHIVED when `status` is absent. Kept separate from
    execution so the SQL compiles under a PostgreSQL dialect in the test
    (dialect-neutral `count(*)` + `group_by` / subquery; the `kind` dimension
    reads the `asset_kind` table through `effective_kind_expression`).
    """
    from app.services.lifecycle import ARCHIVED as _ARCHIVED

    base: OrmQuery[Any] = db.query(Asset).filter(Asset.household_id == household_id)
    kind_base = _apply_asset_filters(
        base,
        db,
        q=q,
        asset_type=asset_type,
        status=status,
        has_evidence=has_evidence,
        kind=None,
        module=module,
    )
    if status is None:
        kind_base = kind_base.filter(Asset.status != _ARCHIVED)
    kind_expr = effective_kind_expression()
    return {
        "asset_type": _apply_asset_filters(
            base,
            db,
            q=q,
            asset_type=None,
            status=status,
            has_evidence=has_evidence,
            kind=kind,
            module=module,
        )
        .with_entities(Asset.asset_type, func.count())
        .group_by(Asset.asset_type),
        "status": _apply_asset_filters(
            base,
            db,
            q=q,
            asset_type=asset_type,
            status=None,
            has_evidence=has_evidence,
            kind=kind,
            module=module,
        )
        .with_entities(Asset.status, func.count())
        .group_by(Asset.status),
        "has_evidence": _apply_asset_filters(
            base,
            db,
            q=q,
            asset_type=asset_type,
            status=status,
            has_evidence=None,
            kind=kind,
            module=module,
        ),
        "kind": kind_base.with_entities(kind_expr.label("kind"), func.count()).group_by(kind_expr),
    }


def _gone_reasons(db: Session, asset_ids: list[str]) -> dict[str, str | None]:
    """SG-272 G1/G2 (`PG-SC-02` read-back): each page asset's latest gone reason.

    One batched assertion lookup for the page, never one query per row. Split
    out of `list_assets` so that handler stays within the complexity budget.
    """
    from app.models.assertion import Assertion as _Assertion

    gone_reason_by_asset: dict[str, str | None] = {}
    if not asset_ids:
        return gone_reason_by_asset
    for row in (
        db.query(_Assertion)
        .filter(
            _Assertion.asset_id.in_(asset_ids),
            _Assertion.field_path == GONE_REASON_FIELD,
            _Assertion.review_state == "accepted",
        )
        .order_by(_Assertion.created_at.desc(), _Assertion.id.desc())
        .all()
    ):
        if row.asset_id in gone_reason_by_asset:
            continue
        try:
            _value = json.loads(row.value_json)
        except ValueError:
            _value = None
        _reason = _value.get("reason") if isinstance(_value, dict) else None
        gone_reason_by_asset[row.asset_id] = _reason if isinstance(_reason, str) and _reason else None
    return gone_reason_by_asset


def _category_asset_ids(db: Session, household_id: str, category: str) -> list[str] | None:  # type: ignore[no-untyped-def]
    """SG-273 G1: asset ids with accepted classification `category`, None when unknown.

    SG-389: the table's newest accepted classification only
    (`asset_kind.kind == category AND source_assertion_id IS NOT NULL`).
    Split out of `list_assets` so that handler stays in budget. Unknown slug
    yields `None` (the caller answers an empty 200 page, never a fallback).
    """
    from app.models.asset_kind import AssetKind as _CatKind

    from app.plugins.expiry_tracker import CATEGORIES as _CATEGORIES

    if category not in _CATEGORIES:
        return None
    rows = (
        db.query(_CatKind)
        .join(Asset, Asset.id == _CatKind.asset_id)
        .filter(
            Asset.household_id == household_id,
            _CatKind.kind == category,
            _CatKind.source_assertion_id.is_not(None),
        )
        .all()
    )
    return [row.asset_id for row in rows]


@router.get("/assets")
def list_assets(
    household_id: str = Query(...),
    q: str | None = Query(default=None),
    asset_type: str | None = Query(default=None),
    status: str | None = Query(default=None),
    has_evidence: bool | None = Query(default=None),
    category: str | None = Query(default=None),
    kind: str | None = Query(default=None),
    module: str | None = Query(default=None),
    cursor: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),  # type: ignore[no-untyped-def]
):  # type: ignore[no-untyped-def]
    # SG-273 G1: optional read-only classification narrow (`category` is an
    # accepted `plugin:expiry-tracker/classification` slug). No existing list
    # filter fits — `asset_type` is the raw type, not the accepted
    # classification — so this one param is added. Unknown slug yields an empty
    # 200-shaped page, never a fallback (mirrors `compute_status`). SG-369 G3:
    # `kind=` matches the effective kind in the SAME query, before cursor/`LIMIT`.
    if category is not None:
        matched = _category_asset_ids(db, household_id, category)
        if not matched:
            return {"items": [], "next_cursor": None}
        query = db.query(Asset).filter(
            Asset.household_id == household_id, Asset.id.in_(matched)
        )
    else:
        query = db.query(Asset).filter(Asset.household_id == household_id)
    # The outer Asset query keeps the established serializer, ordering, and
    # cursor envelope unchanged. The same filter set backs `asset_facets`.
    query = _apply_asset_filters(
        query,
        db,
        q=q,
        asset_type=asset_type,
        status=status,
        has_evidence=has_evidence,
        kind=kind,
        module=module,
    )
    # SG-188 (D8): the default catalog is the live catalog -- ARCHIVED rows
    # surface only when explicitly requested with `status=ARCHIVED`.
    if status is None:
        query = query.filter(Asset.status != lifecycle.ARCHIVED)
    # Cursor pagination: (created_at, id) descending — use strftime to handle microsecond mismatch (stored without micros)
    # SG-188 (D7): a cursor that cannot be decoded is a 422, never a silent
    # page-1 repeat (the pre-slice `if decoded:` skipped the filter).
    if cursor is not None:
        decoded = decode_cursor(cursor)
        if decoded is None:
            raise HTTPException(status_code=422, detail="malformed cursor")
        ts, oid = decoded
        ts_str = ts.strftime("%Y-%m-%d %H:%M:%S")
        # Compare via strftime to avoid ".000000" mismatch between bound param and CURRENT_TIMESTAMP text
        created_str = func.strftime("%Y-%m-%d %H:%M:%S", Asset.created_at)
        query = query.filter(
            or_(created_str < ts_str, and_(created_str == ts_str, Asset.id < oid))
        )
    query = query.order_by(Asset.created_at.desc(), Asset.id.desc()).limit(limit + 1)
    items = query.all()
    has_more = len(items) > limit
    if has_more:
        items = items[:limit]
        last = items[-1]
        next_cursor = encode_cursor(last.created_at, last.id)
    else:
        next_cursor = None
    # SG-064 G3: the catalog card reads the first evidence id to build its
    # thumbnail; the list serializer previously sent no evidence field at all, so
    # that thumbnail (the "evidence badge") could never render from the live API.
    # SG-272 G1/G2 (`PG-SC-02` read-back): the Gone view reads each gone row's
    # reason from this same page payload — one batched assertion lookup for the
    # page, never one query per row.
    asset_ids = [a.id for a in items]
    gone_reason_by_asset = _gone_reasons(db, asset_ids)
    kind_by_asset = effective_kinds_for_ids(db, asset_ids)
    evidence_ids_by_asset: dict[str, list[str]] = {}
    if asset_ids:
        for row in db.execute(
            asset_evidence.select().where(asset_evidence.c.asset_id.in_(asset_ids))
        ).fetchall():
            evidence_ids_by_asset.setdefault(row.asset_id, []).append(row.evidence_id)
    return {
        "items": [
            {
                "id": a.id,
                "household_id": a.household_id,
                "display_name": a.display_name,
                "asset_type": a.asset_type,
                "kind": kind_by_asset.get(a.id, a.asset_type),
                "status": a.status,
                "quantity": a.quantity,
                "unit": a.unit,
            "condition": a.condition,
            "version": a.version,
            "created_at": a.created_at.isoformat() if a.created_at else None,
            "gone_reason": gone_reason_by_asset.get(a.id),
            "evidence_ids": evidence_ids_by_asset.get(a.id, []),
            }
            for a in items
        ],
        "next_cursor": next_cursor,
    }


@router.get("/assets/facets")
def asset_facets(
    household_id: str = Query(...),
    q: str | None = Query(default=None),
    asset_type: str | None = Query(default=None),
    status: str | None = Query(default=None),
    has_evidence: bool | None = Query(default=None),
    kind: str | None = Query(default=None),
    module: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> dict[str, dict[str, int]]:
    """Catalog facet counts per analyzed dimension (Phase 4 "advanced filters").

    Declared before `/assets/{asset_id}` so the literal path is not captured as
    an asset id. Same base filters as `list_assets`; each dimension's counts
    omit that dimension's own filter. The `kind` map counts exactly what
    `list_assets` would list (shared filters + default ARCHIVED exclusion when
    `status` is absent). Keys are sorted; counts are integers.
    """
    queries = _facet_queries(
        db,
        household_id,
        q=q,
        asset_type=asset_type,
        status=status,
        has_evidence=has_evidence,
        kind=kind,
        module=module,
    )
    asset_type_counts = {str(key): int(count) for key, count in queries["asset_type"].all()}
    status_counts = {str(key): int(count) for key, count in queries["status"].all()}
    kind_counts = {str(key): int(count) for key, count in queries["kind"].all()}
    # Zero-population (PG-SC-07): an empty base yields empty maps, not an error.
    # `has_evidence` carries its fixed `with`/`without` keys only when at least
    # one row is reachable (otherwise there is no polarity to report).
    has_evidence_counts: dict[str, int] = {}
    if status_counts:
        evidence_base = queries["has_evidence"]
        # Optimization: Use Core select() instead of ORM db.query() for subquery filters
        evidence_subquery = select(asset_evidence.c.asset_id)
        with_evidence = evidence_base.filter(
            Asset.id.in_(evidence_subquery)
        ).count()
        without_evidence = evidence_base.filter(
            ~Asset.id.in_(evidence_subquery)
        ).count()
        has_evidence_counts = {
            "with": int(with_evidence),
            "without": int(without_evidence),
        }
    return {
        "asset_type": dict(sorted(asset_type_counts.items())),
        "status": dict(sorted(status_counts.items())),
        "has_evidence": has_evidence_counts,
        "kind": dict(sorted(kind_counts.items())),
    }


@router.get("/assets/{asset_id}")
def get_asset(asset_id: str, household_id: str = Query(...), db: Session = Depends(get_db)):  # type: ignore[no-untyped-def]
    a = db.query(Asset).options(selectinload(Asset.assertions)).filter_by(id=asset_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Asset not found")
    if a.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    return _asset_to_dict(a, db)


@router.patch("/assets/{asset_id}")
def patch_asset(
    asset_id: str,
    payload: AssetUpdate,
    household_id: str = Query(...),
    db: Session = Depends(get_db),  # type: ignore[no-untyped-def]
    if_match: str | None = Header(default=None, alias="If-Match"),
):  # type: ignore[no-untyped-def]
    # No selectinload here: `update_asset` commits and `db.refresh()`es the
    # instance, which drops a preloaded collection and re-fetches it once anyway
    # -- eager-loading would add a SELECT for no gain. The lazy load costs the
    # same single SELECT the pre-slice explicit query did.
    a = db.query(Asset).filter_by(id=asset_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Asset not found")
    if a.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    if if_match is not None:
        try:
            expected = int(if_match)
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid If-Match header")
        if a.version != expected:
            raise HTTPException(status_code=409, detail=f"Version mismatch: expected {expected}, got {a.version}")
    data = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not data:
        raise HTTPException(status_code=422, detail="No fields to update")
    if "status" in data:
        # SG-111: a status write is a lifecycle transition and is validated
        # through the single table, never written as free text.
        try:
            lifecycle.validate_transition(a.status, data["status"])
        except lifecycle.LifecycleTransitionError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None
    a = update_asset(db, a, data)
    return _asset_to_dict(a, db)


@router.delete("/assets/{asset_id}")
def delete_asset(asset_id: str, household_id: str = Query(...), db: Session = Depends(get_db)):  # type: ignore[no-untyped-def]
    a = db.query(Asset).filter_by(id=asset_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Asset not found")
    if a.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    # SG-111: delete means ACTIVE -> ARCHIVED, validated through the SAME
    # transition table as PATCH (never around it). Re-archiving an already
    # ARCHIVED asset is a same-status no-op and stays green.
    try:
        lifecycle.validate_transition(a.status, lifecycle.ARCHIVED)
    except lifecycle.LifecycleTransitionError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None
    a.status = lifecycle.ARCHIVED
    # Assertion for status
    from app.services.assertion_service import upsert_assertion

    upsert_assertion(db, a.id, "status", lifecycle.ARCHIVED, household_id=a.household_id)
    a.version = (a.version or 1) + 1
    from app.services import audit_service

    audit_service.record(
        db,
        actor="api",
        action="asset.archive",
        entity_type="asset",
        entity_id=a.id,
        before=None,
        after={"status": lifecycle.ARCHIVED},
        household_id=a.household_id,
    )
    db.commit()
    return {"status": "archived", "id": a.id}


class AssetMergeRequest(BaseModel):
    merged_into: str


@router.post("/assets/{asset_id}/merge")
def merge_asset(
    asset_id: str,
    payload: AssetMergeRequest,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """SG-112: redirect a materialized duplicate asset to its winner.

    The source must be `ACTIVE` (the transition is validated through the single
    lifecycle table); the winner must exist in the same household. The write is
    the status `MERGED` plus a `merge.merged_into` assertion naming the winner,
    so the existing asset read path names the winner with no new table.
    """
    # Same as PATCH: `merge_asset_redirect` commits + `db.refresh()`es, so a
    # preloaded collection here would be discarded and re-fetched.
    a = db.query(Asset).filter_by(id=asset_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Asset not found")
    if a.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    try:
        a = merge_asset_redirect(db, a, payload.merged_into)
    except lifecycle.LifecycleTransitionError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from None
    except AssetMergeError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return _asset_to_dict(a, db)


class GoneRequest(BaseModel):
    reason: str


def _owned_asset(db: Session, asset_id: str, household_id: str):  # type: ignore[no-untyped-def]
    a = db.query(Asset).filter_by(id=asset_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Asset not found")
    if a.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    return a


@router.post("/assets/{asset_id}/gone")
def gone_asset(
    asset_id: str,
    payload: GoneRequest,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """SG-272 G1: mark one live item gone with a reason (used_up, thrown_away, given_away).

    A dedicated route — not the generic PATCH — so the reason and the status
    commit together or not at all, and a reason can never arrive without the
    transition. No Idempotency-Key: a double tap repeats the same reason and
    answers the same 200 (no-op), never a duplicate side effect.
    """
    a = _owned_asset(db, asset_id, household_id)
    try:
        a = mark_gone(db, a, payload.reason)
    except AssetGoneError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return _asset_to_dict(a, db)


@router.post("/assets/{asset_id}/put-back")
def put_back_asset(
    asset_id: str,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """SG-272 G1: put one gone item back to ACTIVE (the owner's approved undo).

    Dedicated, all-or-nothing, same idempotency shape as gone: a repeat on a
    live item answers the same 200 with no new write.
    """
    a = _owned_asset(db, asset_id, household_id)
    try:
        a = put_back(db, a)
    except AssetGoneError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return _asset_to_dict(a, db)


@router.post("/assets/{asset_id}/quantity/decrement")
def decrement_quantity(
    asset_id: str,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """SG-272 G3: one tap takes off 1, server-side so two quick taps from a stale view cannot lose one."""
    a = _owned_asset(db, asset_id, household_id)
    try:
        a = adjust_quantity(db, a, -1)
    except AssetGoneError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return _asset_to_dict(a, db)


@router.post("/assets/{asset_id}/quantity/increment")
def increment_quantity(
    asset_id: str,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """SG-272 G3: the way back up after a −1 tap (same server-side guard)."""
    a = _owned_asset(db, asset_id, household_id)
    try:
        a = adjust_quantity(db, a, 1)
    except AssetGoneError as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    return _asset_to_dict(a, db)


@router.post("/assets/{asset_id}/evidence")
def post_asset_evidence(
    asset_id: str,
    payload: dict,
    household_id: str = Query(...),
    db: Session = Depends(get_db),  # type: ignore[no-untyped-def]
):  # type: ignore[no-untyped-def]
    a = db.query(Asset).options(selectinload(Asset.assertions)).filter_by(id=asset_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Asset not found")
    if a.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    evidence_ids = payload.get("evidence_ids") or []
    if not evidence_ids:
        raise HTTPException(status_code=422, detail="evidence_ids required")
    # Validate evidence belongs to household
    evs = db.query(Evidence).filter(Evidence.id.in_(evidence_ids)).all()
    ev_map = {ev.id: ev for ev in evs}
    for eid in evidence_ids:
        ev = ev_map.get(eid)
        if not ev:
            raise HTTPException(status_code=404, detail=f"Evidence {eid} not found")
        if ev.household_id != household_id:
            raise HTTPException(status_code=403, detail="Evidence household mismatch")
    attach_evidence(db, a, evidence_ids)
    return _asset_to_dict(a, db)


@router.post("/assets/{asset_id}/events", status_code=201)
def post_asset_event(
    asset_id: str,
    payload: dict[str, object],
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, object]:
    asset = db.query(Asset).filter_by(id=asset_id).first()
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found")
    if asset.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    event_type = payload.get("type") or payload.get("event_type")
    if not isinstance(event_type, str) or not event_type or "." in event_type or " " in event_type:
        raise HTTPException(status_code=422, detail="event type must be a non-empty name")
    audit_service.record(
        db,
        actor="api",
        action=f"asset.lifecycle.{event_type}",
        entity_type="asset",
        entity_id=asset.id,
        before=None,
        after=payload,
        household_id=asset.household_id,
    )
    db.commit()
    return {"asset_id": asset.id, "action": f"asset.lifecycle.{event_type}"}


def _saved_search_to_dict(row: SavedSearch) -> dict[str, Any]:
    """Read a saved search back as the exact filter dict the list endpoint takes."""
    return {
        "id": row.id,
        "household_id": row.household_id,
        "name": row.name,
        "query": loads_json(row.query_json) or {},
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


@router.post("/saved-searches", status_code=201)
def create_saved_search(
    payload: SavedSearchCreate,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Persist a named filter set for one household (SG-068 G1).

    The query is serialized with its ``None`` fields dropped, so a saved row
    reads back as exactly the parameters the catalog would have sent. Unknown
    keys, wrong value types, an oversize name and an oversize query are all
    visible 422s (PG-SC-05 / PG-SC-06); a duplicate name is a 409.
    """
    if db.query(Household).filter_by(id=household_id).first() is None:
        raise HTTPException(status_code=404, detail="Household not found")
    serialized = json.dumps(
        payload.query.model_dump(exclude_none=True), sort_keys=True, ensure_ascii=False
    )
    if len(serialized.encode("utf-8")) > SAVED_SEARCH_QUERY_MAX_BYTES:
        raise HTTPException(
            status_code=422,
            detail=f"query exceeds the {SAVED_SEARCH_QUERY_MAX_BYTES} byte saved-search cap",
        )
    duplicate = (
        db.query(SavedSearch)
        .filter(SavedSearch.household_id == household_id)
        .filter(func.lower(SavedSearch.name) == payload.name.lower())
        .first()
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=409,
            detail="A saved search with that name already exists for this household",
        )
    row = SavedSearch(household_id=household_id, name=payload.name, query_json=serialized)
    db.add(row)
    db.commit()
    db.refresh(row)
    return _saved_search_to_dict(row)


@router.get("/saved-searches")
def list_saved_searches(
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Newest first; a household with none returns an empty list, never an error."""
    rows = (
        db.query(SavedSearch)
        .filter(SavedSearch.household_id == household_id)
        .order_by(SavedSearch.created_at.desc(), SavedSearch.id.desc())
        .all()
    )
    return {"items": [_saved_search_to_dict(row) for row in rows]}


@router.delete("/saved-searches/{saved_search_id}")
def delete_saved_search(
    saved_search_id: str,
    household_id: str = Query(...),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    row = db.query(SavedSearch).filter_by(id=saved_search_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Saved search not found")
    if row.household_id != household_id:
        raise HTTPException(status_code=403, detail="Household mismatch")
    db.delete(row)
    db.commit()
    return {"status": "deleted", "id": saved_search_id}
