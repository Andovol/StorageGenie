# SG-405 G1 notes (UNVERIFIED where marked)

## (1) Every caller of create_asset / update_asset under backend/app
`rg -n 'create_asset\(|update_asset\(' backend/app`:
- `backend/app/services/asset_service.py:39` def create_asset
- `backend/app/services/asset_service.py:112` def update_asset
- `backend/app/api/v1/assets.py:104` `a = create_asset(db, household_id, payload.model_dump())`
- `backend/app/api/v1/assets.py:652` `a = update_asset(db, a, data)`
- `backend/app/services/wardrobe.py:157` `asset = create_asset(db, household_id, payload)`
No caller passes a `commit` argument today (keyword does not exist yet).

## (2) Do audit_service.record / refresh_asset_kind / upsert_assertion commit?
No. UNVERIFIED (read only):
- `audit_service.record` (`backend/app/services/audit_service.py:9-31`) only `db.add(ev)`, returns; no commit/flush.
- `refresh_asset_kind` (`backend/app/services/asset_kind.py:68-99`) `db.flush()` at :80 and :98, no commit.
- `upsert_assertion` (`backend/app/services/assertion_service.py:9-47`) supersedes prev row, `db.add(new)`, `db.flush()` at :36, then `audit_service.record` (add only); no commit.

## (3) What update_asset does with display_name and asset_type
`backend/app/services/asset_service.py:112-142`:
- Loops `("display_name","asset_type","quantity","unit","condition","status")`; for each key present in payload sets `setattr(asset, field, payload[field])` and calls `upsert_assertion(db, asset.id, field, payload[field], ...)` — old accepted assertion for that field_path becomes `superseded`, new `accepted` row written.
- If `asset_type` in payload: `refresh_asset_kind(db, asset)` so kind/module move with it.
- `asset.version = (asset.version or 1) + 1`; `audit_service.record(action="asset.update")`; `db.commit()`; `db.refresh(asset)`.

## (4) Tests that create clothing-module items then read GET /v1/assets or /v1/assets/facets with switch off
`rg -n 'clothing|"top"|"jacket"|"bottom"|"one-piece"|"shoes"|"accessory"' backend/tests`:
- `backend/tests/test_sg399_module_param.py` seeds food(top->clothing)/medicine/tool/archived-jacket and reads catalog with switch off (no flag flip; default off):
  - `test_c1_module_filters_by_table` — `module=clothing` lists garment; plain list includes garment.
  - `test_c2_module_combines_with_other_filters` — `module=clothing&status=ARCHIVED` lists archived garment.
  - `test_c3_module_narrows_facets` — `module=clothing` facets + plain facets count `top:1`.
  - `test_c4_filter_reads_table_not_kind_word` — `module=clothing` empty after NULL + `kind=top` still lists garment (possibly affected: new filter excludes clothing even for kind=top with switch off).
- These test the `module=` filter for the day the switch is on. Expected fixture updates: turn the switch ON in each test (or its fixture) and change nothing else. Name: `test_sg399_module_param.py::test_c1_module_filters_by_table`, `::test_c2_module_combines_with_other_filters`, `::test_c3_module_narrows_facets`, `::test_c4_filter_reads_table_not_kind_word`.
- Not affected: `test_e1_export_carries_kind_and_module` (reads `/v1/export`, not catalog); `test_sg403_wardrobe_api.py::test_r7_never_pantry_or_expiry` (already switch on; asserts `module=clothing` lists garment); `test_sg397_module_filter.py`, `test_sg401_analytics_module.py`, `test_backup_drill.py` (no GET /v1/assets or facets reads found).
