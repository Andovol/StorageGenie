# SG-403 G1 notes — Wardrobe pre-read (UNVERIFIED expectations vs code)

Date stamp: `1796676041` (G1 start, quoted).

1. `create_asset(db, household_id, payload, actor="api")` (`backend/app/services/asset_service.py:39-109`):
   takes `household_id` + `payload` dict with `asset_type` (defaults `"unknown"` when absent) and
   optional `display_name` — `resolve_display_name` returns supplied non-blank name (`user`) else
   deterministic stem from first evidence else `None` (no assertion then). Calls
   `refresh_asset_kind(db, asset)` in the same transaction before commit, then two audits
   (`asset.create`, `asset.accepted`). Matches § Why: `asset_type` optional-with-default, display_name optional, refresh called.

2. `upsert_assertion(db, asset_id, field_path, value, household_id, source_type="user", source_evidence_ids=None, confidence=None)`
   (`backend/app/services/assertion_service.py:9-47`): finds prior `accepted` row for
   (asset, field_path), marks it `superseded`, inserts new `accepted` row (`value_json=json.dumps(value)`),
   flushes, then `audit_service.record(actor="api", action="assertion.upsert", ...)`. Matches § Why.

3. Locations gate (`backend/app/api/v1/locations.py:23-28`): `_require_locations_enabled` raises
   404 when `settings.sg_locations_enabled` is falsy; `router = APIRouter(dependencies=[Depends(...)])`
   so every route answers 404 with flag off. Tests (`backend/tests/test_sg113_locations.py:74-83`):
   `_set_flag` with `hasattr` guard (BASE has no flag) + `monkeypatch.setattr(settings, "sg_locations_enabled", value)`,
   autouse fixture turns it ON. Matches § Why.

4. Router wiring (`backend/app/main.py:9-27, 68-85`): each v1 module exposes `router`, imported at top
   (`... import router as locations_router`), then `app.include_router(<router>, prefix="/v1")` beside the others.
   New router needs one import + one include line. Matches § Why.

5. Users → household (`backend/app/models/user.py:8-16`, `backend/app/api/v1/users.py:12-32`):
   `User.household_id` FK `household.id` CASCADE, indexed, non-null; list/create routes take
   `household_id` path param, 404 `Household not found` when missing. A user belongs to exactly one
   household. Matches § Why.

Differences that would STOP G3: none — all five as written in § Why. No STOP.
