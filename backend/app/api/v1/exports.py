import datetime
from pathlib import Path

from alembic.script import ScriptDirectory
from fastapi import APIRouter, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.db import get_db
from app.models.assertion import Assertion
from app.models.audit_event import AuditEvent
from app.models.asset import Asset
from app.models.evidence import Evidence
from app.schemas.common import loads_json

router = APIRouter()

MANIFEST_VERSION = "1"


def _alembic_head() -> str:
    alembic_path = Path(__file__).resolve().parents[3] / "alembic"
    head = ScriptDirectory(str(alembic_path)).get_current_head()
    if head is None:
        raise RuntimeError(f"No Alembic head found at {alembic_path}")
    return head


ALEMBIC_HEAD = _alembic_head()


@router.get("/export")
def export_catalog(household_id: str = Query(...), db: Session = Depends(get_db)):  # type: ignore[no-untyped-def]
    with db.begin():
        # SG-428 G5: the export stays complete by design, hidden garments included.
        assets = db.query(Asset).filter_by(household_id=household_id).all()
        evidence = db.query(Evidence).filter_by(household_id=household_id).all()
        # SG-399 W-a3b1: one batched asset_kind read for the household (never
        # one query per asset); a missing row gives null kind/module.
        from app.models.asset_kind import AssetKind as _ExportKind

        _kind_rows = (
            db.query(_ExportKind)
            .join(Asset, _ExportKind.asset_id == Asset.id)
            .filter(Asset.household_id == household_id)
            .all()
        )
        _kind_by_asset = {row.asset_id: row for row in _kind_rows}
        assertion_rows = (
            db.query(Assertion)
            .join(Asset, Assertion.asset_id == Asset.id)
            .filter(Asset.household_id == household_id)
            .all()
        )
        assertions = [
            {
                "id": ass.id,
                "asset_id": ass.asset_id,
                "field_path": ass.field_path,
                "value": loads_json(ass.value_json),
                "review_state": ass.review_state,
            }
            for ass in assertion_rows
        ]
        audits = db.query(AuditEvent).filter_by(household_id=household_id).all()
        body = {
            "household_id": household_id,
            "exported_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "manifest_version": MANIFEST_VERSION,
            "db_revision": ALEMBIC_HEAD,
            "assets": [
                {
                    "id": a.id,
                    "display_name": a.display_name,
                    "asset_type": a.asset_type,
                    "status": a.status,
                    "version": a.version,
                    "kind": _kind_by_asset[a.id].kind if a.id in _kind_by_asset else None,
                    "module": _kind_by_asset[a.id].module if a.id in _kind_by_asset else None,
                }
                for a in assets
            ],
            "evidence_manifest": [
                {"id": e.id, "sha256": e.sha256, "storage_key": e.storage_key, "size_bytes": e.size_bytes}
                for e in evidence
            ],
            "assertions": assertions,
            "audit_events": [
                {"id": ae.id, "action": ae.action, "entity_id": ae.entity_id} for ae in audits
            ],
        }
    return JSONResponse(
        content=body,
        headers={"Content-Disposition": 'attachment; filename="storagegenie-export.json"'},
    )
