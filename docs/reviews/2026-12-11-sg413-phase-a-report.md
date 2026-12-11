ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=34 exit=0 commit=1d50aff790dfeadf875dc1177c583a00d4a05085 excluded=2849 inlined=19 inline_bytes=136283 inline_dropped=0 excerpts=3 excerpt_bytes=24003 denied=0
Extra files read (all inlined): `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/api/v1/evidence.py`, `backend/app/models/assertion.py`, `backend/app/services/asset_service.py`, `backend/app/services/effective_kind.py`, `backend/app/services/evidence_service.py`, `frontend/package.json`, `frontend/src/App.tsx`, `frontend/src/theme/tokens.css`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `docs/plans/2026-12-05-p2-wardrobe-design.md`.

**1. Filter equality**
Not guaranteed identical. Both run `_apply_asset_filters` and `status != ARCHIVED` (`backend/app/api/v1/assets.py:478-493`), but:
- `category=food_beverages` calls `_category_asset_ids` (`assets.py:424-445`), requiring `AssetKind.kind == "food_beverages"` AND **`AssetKind.source_assertion_id.is_not(None)`** (`assets.py:440-441`).
- `module=pantry` calls `only_module` (`assets.py:298-300`, `backend/app/services/asset_kind.py:46-61`), requiring `EXISTS (AssetKind.module == "pantry")`, with no `source_assertion_id` check.

Rows that differ:
- **Fallback `asset_type == "food_beverages"` with no accepted `plugin:expiry-tracker/classification` assertion**: `refresh_asset_kind` (`asset_kind.py:64-95`) via `kind_and_winner` (`effective_kind.py:62-97`) sets `kind="food_beverages"`, `module="pantry"`, `source_assertion_id=None`. `module=pantry` includes it; `category=food_beverages` excludes it.
- **Inconsistent/unbackfilled `asset_kind` rows**: `module="pantry"` with `kind != "food_beverages"` matches `module=` only; `kind="food_beverages"` with `source_assertion_id IS NOT NULL` and `module IS NULL` matches `category=` only.

**2. Cheapest live read-only measurement**
Call `GET /v1/assets?household_id=<id>&category=food_beverages&limit=100` and `GET /v1/assets?household_id=<id>&module=pantry&limit=100` (following `next_cursor` if non-null), diff the two ID sets in memory, and print only the four integer counts (`cat_total`, `mod_total`, `only_cat`, `only_mod`) — zero IDs or names printed, zero writes.

**3. Other Pantry requests & invalidation**
- Move to `module=pantry`: `assetsQuery` (`frontend/src/routes/PantryPage.tsx:244-253`).
- Must stay: `expiryQuery` (`PantryPage.tsx:254-258`) stays on `category=food_beverages` (`opinion`: `expiry_tracker.py:242-254` validates `CATEGORIES`, and no `module=` expiry filter is in evidence; W-c4 only moves the asset list query); `summaryQuery` (`PantryPage.tsx:259-263`) takes only `household_id`; `invalidateAssetViews` (`frontend/src/lib/invalidateAssetViews.ts:27-35`) prefix-invalidates `["pantry-assets"]`, `["pantry-expiry"]`, etc., so keeping the `["pantry-assets", effectiveHousehold]` query key requires no invalidation change.

**4. Frontend test vs. live measurement**
- Frontend test proves `PantryPage` requests `/v1/assets` with `module=pantry` (not `category=`), keeps expiry/summary requests intact, and invalidates/renders mocked data.
- Only live measurement proves the live DB's `asset`/`asset_kind` rows yield identical membership (`only_cat == 0` and `only_mod == 0`), plus real 375/1440 layout.

**5. Riskiest unverified premise**
That live data has zero non-archived `asset_type="food_beverages"` fallback items with `source_assertion_id IS NULL` (or stale `asset_kind` rows). If any exist, `module=pantry` will surface them on Pantry, breaking D70's "no item appears or disappears" promise.
