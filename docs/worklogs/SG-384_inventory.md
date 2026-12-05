# SG-384 inventory — every place that reads or writes an item's kind (read-only)

BASE REF requested: `origin/automation`. Resolved commit quoted in report (two fields, never one).
Scope: `backend/app` + `frontend/src`, tests excluded from rows but counted in G2. No DB, no photo store, no live path touched; port 8003 only via G0 health probe.
Contract version: as received — **I received none** (no contract folder read; denial not attempted).

Stamps (date +%s): G0 1796500909, G1+G2 1796500914, G3 1796500989, G4 1796500991, G5 1796500991 (phase seconds in report).

## G1 table — one row per site (file:line · symbol · read/write · rule · garment? · K4)

Rule vocabulary: `effective_kind` | `raw asset_type` | `own assertion query` | `frontend map`. Garment = an item with no Pantry classification (no accepted `food_beverages`). K4 = read `asset_kind.kind` (or write it on create/accept).

| # | file:line · symbol | R/W | rule | garment could appear? (line that decides) | K4 (one phrase) |
|---|---|---|---|---|---|
| 1 | `backend/app/services/effective_kind.py:33` · `effective_kind_expression()` | read | `effective_kind` | n-a — defines rule (`Assertion.field_path == CLASSIFICATION_FIELD` `:42`, fallback `Asset.asset_type` `:50`) | read `asset_kind.kind` |
| 2 | `backend/app/services/effective_kind.py:53` · `effective_kinds_for_ids()` | read | `effective_kind` | n-a — batch wrapper calls `effective_kind_expression()` `:64` | read `asset_kind.kind` |
| 3 | `backend/app/services/effective_kind.py:79` · `kind_from_assertions()` | read | `effective_kind` | n-a — Python twin (`field_path == CLASSIFICATION_FIELD and accepted` `:94`, fallback `:97,102,106`) | read `asset_kind.kind` |
| 4 | `backend/app/api/v1/assets.py:205-206` · `_asset_to_dict` | read | `raw asset_type` + `effective_kind` | yes — serialises both `asset.asset_type` `:205` and `kind_from_assertions(...)` `:206` with no module gate | read `asset_kind.kind` |
| 5 | `backend/app/api/v1/assets.py:252-276` · `_apply_asset_filters(asset_type)` | read | `raw asset_type` | yes — `query.filter(Asset.asset_type == asset_type)` `:276`, no module filter | read `asset_kind.kind` |
| 6 | `backend/app/api/v1/assets.py:288` · `_apply_asset_filters(kind)` | read | `effective_kind` | yes — `query.filter(effective_kind_expression() == kind)` `:288`, garment passes when `kind` is garment slug | read `asset_kind.kind` |
| 7 | `backend/app/api/v1/assets.py:304-331` · `_facet_queries asset_type dim` | read | `raw asset_type` | yes — `.with_entities(Asset.asset_type, func.count()).group_by(Asset.asset_type)` `:330-331` | read `asset_kind.kind` |
| 8 | `backend/app/api/v1/assets.py:340` · `_facet_queries kind dim` | read | `effective_kind` | yes — `kind_base.with_entities(kind_expr...).group_by(kind_expr)` `:340`, `kind_expr = effective_kind_expression()` `:325` | read `asset_kind.kind` |
| 9 | `backend/app/api/v1/assets.py:376` · `_category_asset_ids()` | read | `own assertion query` | no — returns only ids whose accepted `value.category == category` `:405`; unknown slug → `None` `:387-388,430-432` | read `asset_kind.kind` |
| 10 | `backend/app/api/v1/assets.py:411` · `list_assets()` (no params) | read | none (no kind filter) | yes — unfiltered `db.query(Asset).filter(household_id==...)` `:437`, ARCHIVED excluded `:452` only | add module filter / read `asset_kind` |
| 11 | `backend/app/api/v1/assets.py:414-418` · `list_assets` query params `asset_type/category/kind` | read | `raw` + `own` + `effective_kind` | yes — each optional; absent means no module boundary (`:429-437`) | read `asset_kind.kind` |
| 12 | `backend/app/api/v1/assets.py:430-435` · `list_assets category=` branch | read | `own assertion query` | no — `matched = _category_asset_ids(...)` `:430`; empty → `{"items":[]}` `:432` | read `asset_kind.kind` |
| 13 | `backend/app/api/v1/assets.py:440-448` · `list_assets` shared filters | read | `raw` + `effective_kind` | yes — delegates to `_apply_asset_filters(... kind=kind)` `:440-448` | read `asset_kind.kind` |
| 14 | `backend/app/api/v1/assets.py:484` · `list_assets kind_by_asset` | read | `effective_kind` | yes — `effective_kinds_for_ids(db, asset_ids)` `:484`, fallback `a.asset_type` `:498` | read `asset_kind.kind` |
| 15 | `backend/app/api/v1/assets.py:497-498` · `list_assets` item shape | read | `raw` + `effective_kind` | yes — `"asset_type": a.asset_type` `:497`, `"kind": kind_by_asset.get(a.id, a.asset_type)` `:498` | read `asset_kind.kind` |
| 16 | `backend/app/api/v1/assets.py:515-521` · `asset_facets()` (no params) | read | `raw` + `effective_kind` | yes — same base as list, each dim omits own filter; no module boundary | read `asset_kind.kind` |
| 17 | `backend/app/api/v1/assets.py:47` · `get_taxonomy()` | read | taxonomy (registry) | n-a — serves plugin categories, not items (`iter_plugins()` `:55`) | join `asset_kind` distinct |
| 18 | `backend/app/api/v1/assets.py:835-843` · `_saved_search_to_dict()` | read | stored filter | yes — returns `loads_json(row.query_json)` verbatim, may hold `kind` or legacy `asset_type` | read stored `asset_kind` filter |
| 19 | `backend/app/api/v1/assets.py:847-884` · `create_saved_search()` | write | stored filter | n-a — persists `query_json` with `kind`/`asset_type` keys (`SAVED_SEARCH_QUERY_KEYS`) | store `asset_kind` filter |
| 20 | `backend/app/api/v1/exports.py:35-67` · `export_catalog` | read | `raw asset_type` + dump assertions | yes — `assets` carry `"asset_type": a.asset_type` `:63` with no kind column; `assertions` dump includes classification rows `:43-52` | export `asset_kind.kind` |
| 21 | `backend/app/api/v1/plugins.py:69-100` · `read_status(category=)` | read | `own assertion query` (via engine) | yes when `category` absent — `compute_status(..., category=canonical)` `:100`, `None` means all categories | read `asset_kind.kind` |
| 22 | `backend/app/api/v1/plugins.py:130-156` · `classify` | write | `own assertion query` | n-a — writes classification via `classify_asset` `:146`; returns `"classification": result["classification"]` `:156` | write `asset_kind` row |
| 23 | `backend/app/api/v1/plugins.py:140` · `classify` If-Match | read | `own assertion query` | n-a — `_require_if_match(..., get_classification(...))` `:140` guards write | read `asset_kind.kind` |
| 24 | `backend/app/api/v1/plugins.py:165-180` · `read_classification` | read | `own assertion query` | n-a — `get_classification` `:172`, 404 when none `:174`, returns `value_json` `:179` | read `asset_kind.kind` |
| 25 | `backend/app/api/v1/plugins.py:184-227` · `enter_expiry` | read+write | `own assertion query` | yes — `get_active_expiry` for If-Match `:194`, `store_manual_expiry` requires accepted classification (`expiry_tracker.py:865-867`) | write `asset_kind` on accept |
| 26 | `backend/app/api/v1/plugins.py:230-250` · `clear_expiry` | read+write | `own assertion query` | yes — `clear_expiry_date` requires classification (`:780-795`), no-op (`None`) when no active expiry `:797-798` | no K4 read change |
| 27 | `backend/app/api/v1/plugins.py:253-273` · `record_opened_date` | read+write | `own assertion query` | no — `store_opened_date` requires accepted tracking category (`:717-725`); garment raises 422 | no K4 read change |
| 28 | `backend/app/api/v1/plugins.py:276-294` · `clear_opened_date` | read+write | `own assertion query` | no — same gate as above (`:741-749`) | no K4 read change |
| 29 | `backend/app/plugins/expiry_tracker.py:30` · `CLASSIFICATION_FIELD` def | write (defines) | `own` | n-a — `f"{FIELD_PREFIX}classification"` `:30` single-sources field identity | reference `asset_kind` source |
| 30 | `backend/app/plugins/expiry_tracker.py:348-359` · `_active_assertion()` | read | `own assertion query` | yes — newest non-superseded/rejected (`not_in(("superseded","rejected"))` `:355`), `order_by(created_at.desc())` `:357`, no `id DESC` | read `asset_kind.kind` |
| 31 | `backend/app/plugins/expiry_tracker.py:586-591` · `classify_asset` write | write | `own assertion query` | n-a — `_write_assertion(db, asset, CLASSIFICATION_FIELD, classification, "user", "accepted")` `:591` | write `asset_kind` row |
| 32 | `backend/app/plugins/expiry_tracker.py:655-656` · `get_classification()` | read | `own assertion query` | yes — delegates to `_active_assertion` `:656`, returns row or `None` | read `asset_kind.kind` |
| 33 | `backend/app/plugins/expiry_tracker.py:666-688` · `_accepted_classification_category()` | read | `own assertion query` | yes — accepted-only, `order_by(created_at.desc())` `:674`, `CATEGORIES.get(slug)` `:688`, `None` when absent | read `asset_kind.kind` |
| 34 | `backend/app/plugins/expiry_tracker.py:707-729` · `store_opened_date()` | read | `own assertion query` | no — gate `_accepted_classification_category` `:717` + `opened_date_tracking` `:722-725` rejects garment | no K4 read change |
| 35 | `backend/app/plugins/expiry_tracker.py:732-755` · `clear_opened_date()` | read | `own assertion query` | no — same gate `:741-749` | no K4 read change |
| 36 | `backend/app/plugins/expiry_tracker.py:771-814` · `clear_expiry_date()` | read | `own assertion query` | no — gate `get_classification` `:780` + `has_expiry` `:792-795` rejects non-perishable/garment path | no K4 read change |
| 37 | `backend/app/plugins/expiry_tracker.py:862-873` · `store_manual_expiry()` | read | `own assertion query` | no — gate `get_classification` `:865` + `has_expiry` `:869-870` | write `asset_kind` on accept |
| 38 | `backend/app/services/analytics/service.py:102-112` · `_active_assertion()` | read | `own assertion query` | yes — `not_in((superseded,rejected))` `:108`, `order_by(created_at.desc())` `:110` | read `asset_kind.kind` |
| 39 | `backend/app/services/analytics/service.py:115-126` · `_classification_slug()` | read | `own assertion query` | yes — `slug` or `None` `:126`; `None` → uncategorized | read `asset_kind.kind` |
| 40 | `backend/app/services/analytics/service.py:181-211` · `_fetch_active_assertion_maps()` | read | `own assertion query` | yes — batch `field_path.in_([CLASSIFICATION_FIELD, EXPIRY_FIELD])` `:194`, `order_by(created_at.desc())` `:197`, first-wins `:202,206` | read `asset_kind.kind` |
| 41 | `backend/app/services/analytics/service.py:214-246` · `_aggregate_assets()` | read | `own assertion query` | yes — `category_counts` per taxonomy + `uncategorized` `:224-237`; garment lands in `uncategorized` | read `asset_kind.kind` |
| 42 | `backend/app/services/chat/service.py:105-115` · `_active_assertion()` | read | `own assertion query` | yes — `not_in(INACTIVE_REVIEW_STATES)` `:111`, `order_by(created_at.desc())` `:113` | read `asset_kind.kind` |
| 43 | `backend/app/services/chat/service.py:185-283` · `build_catalog()` | read | `own assertion query` | no (per call) — keeps only `asset_category == slug` `:246`, drops unclassified `:240-241`; batch `order_by(created_at.desc())` `:208` first-wins `:216-217` | read `asset_kind.kind` |
| 44 | `backend/app/services/chat/service.py:148-182` · `_active_assets()` + `_unclassified_count()` | read | none / `own` | yes — `_active_assets` lists ACTIVE with no kind filter `:148-155`; `_unclassified_count` counts no-live-classification `:158-182` | add module filter |
| 45 | `backend/app/services/planning/service.py:91-101` · `_active_assertion()` | read | `own assertion query` | yes — same predicate as chat `:97`, `order_by(created_at.desc())` `:99` | read `asset_kind.kind` |
| 46 | `backend/app/services/planning/service.py:104-188` · `build_catalog()` | read | `own assertion query` | yes — every ACTIVE asset listed with `category` possibly `None` `:143-150,175-187`; no kind filter | add module filter / read `asset_kind` |
| 47 | `backend/app/services/expiry_engine.py:83-103` · `_accepted_classification_slug()` | read | `own assertion query` | yes — accepted-only, `order_by(created_at.desc())` `:91`, `None` when absent `:95` | read `asset_kind.kind` |
| 48 | `backend/app/services/expiry_engine.py:201-235` · `_fetch_expiry_assertion_maps()` | read | `own assertion query` | yes — `not_in((superseded,rejected))` `:224`, `order_by(created_at.desc())` `:225`, first-wins `:229-233` | read `asset_kind.kind` |
| 49 | `backend/app/services/expiry_engine.py:238-273` · `compute_status(category=)` | read | `own assertion query` | yes when `category=None` — `if category is not None and slug != category: continue` `:272-273`; `None` skips garment silently `:270-271` | read `asset_kind.kind` |
| 50 | `backend/app/services/opened_countdown.py:75-121` · `compute_opened_countdown()` | read | `own assertion query` (via engine) | no — skips `slug is None` `:93-94` and non-tracking `:96-97`; only tracking categories emit rows | read `asset_kind.kind` |
| 51 | `backend/app/api/v1/reminders.py:37-55` · `_serialize()` | read | `own assertion query` | yes — `category_slug = _accepted_classification_slug(...)` `:41` only sizes `window_days`, never filters reminders | read `asset_kind.kind` |
| 52 | `backend/app/services/asset_service.py:46-54` · `create_asset()` | write | `raw asset_type` | yes — `Asset(..., asset_type=payload.get("asset_type","unknown") ...)` `:46-49`; W-a writes `asset_kind` here | write `asset_kind` row |
| 53 | `backend/app/services/asset_service.py:58-67,117-121` · `create/update asset_type` | write | `raw asset_type` | yes — writes `Assertion(field_path="asset_type"/...)` `:60-66` and `setattr(asset,"asset_type",...)` `:119` | write `asset_kind` row |
| 54 | `backend/app/services/candidates.py:889-897` · `materialize Asset` | write | `raw asset_type` | yes — `Asset(..., asset_type=str(asset_type or "unknown") ...)` `:889-892` from `_field_parts(fields.get("asset_type"))` `:884` | write `asset_kind` row |
| 55 | `backend/app/services/candidates.py:50-103,648,704` · candidate `asset_type` fields | read/write | `raw asset_type` | yes — `ALLOWED`/`LABEL` vocabularies carry `asset_type`; fallback `"asset_type": _provenance("unknown",...)` `:648` | carry `asset_kind` |
| 56 | `backend/app/models/asset.py:27` · `Asset.asset_type` column | write (defines) | `raw asset_type` | n-a — `mapped_column(String(50), default="unknown")` `:27` is the raw store | add `asset_kind` table |
| 57 | `backend/app/schemas/asset.py:10,20,42-43` · `AssetCreate/Update/Out` | read/write | `raw` + `effective_kind` | yes — `asset_type` in/out plus `kind: str \| None` `:43` on `AssetOut` | serve `asset_kind.kind` |
| 58 | `backend/app/schemas/saved_search.py:18,25-26` · `SavedSearchQuery` | read/write | stored filter | yes — `SAVED_SEARCH_QUERY_KEYS = (..., "asset_type", "kind", ...)` `:18`; both optional `:25-26` | store `asset_kind` filter |
| 59 | `backend/app/plugins/descriptor.py:22-35` · `CORE_ASSET_FIELDS` | read (defines) | taxonomy guard | n-a — `"asset_type"` in core fields `:27`, categories cannot redefine | forbid `kind` redefinition |
| 60 | `backend/app/services/dedup.py:189` · proposal `asset_type` | write | `raw asset_type` | yes — `"asset_type": "unknown"` fallback `:189` for dedup proposals | carry `asset_kind` |
| 61 | `frontend/src/modules/temporaryCategoryModuleMap.ts:9-18` · map + helpers | read | `frontend map` | n-a — `{food_beverages:"pantry"}` `:9-11`, `PANTRY_CATEGORY="food_beverages"` `:14`, `pantryModuleForCategory` `:17-18` | replace with module framework |
| 62 | `frontend/src/routes/PantryPage.tsx:254-263` · Pantry list | read | `frontend map` + `own` (`category=`) | no — `pantryModuleForCategory(PANTRY_CATEGORY)` `:254` then `GET /v1/assets?category=food_beverages` `:259-263` and `fetchExpiryStatus(..., pantryCategory)` `:268` | filter `asset_kind.kind` |
| 63 | `frontend/src/routes/CatalogPage.tsx:164-205` · tabs from `facets.kind` | read | `effective_kind` (via facets) | yes — `categoryCounts = facets?.kind` `:171`; pills per raw key `:189-205`; `All` tab sends no kind filter | read `asset_kind.kind` |
| 64 | `frontend/src/routes/CatalogPage.tsx:224-231,327-350` · list + saved search | read/write | `effective_kind` + `raw` (legacy) | yes — `useAssets(..., kind, ..., legacyAssetType)` `:224-231`; save stores `kind` now, `asset_type` for legacy `:329-330`; reopen `query.kind` vs `query.asset_type` `:345-350` | read/store `asset_kind` |
| 65 | `frontend/src/types/product.ts:93-103` · `assetToProductItem` | read | `effective_kind` fallback `raw` | yes — `rawKind = asset.kind` `:98`, `kindSource = rawKind ? rawKind : asset_type` `:99`, `toProductCategory(kindSource)` `:103` | read `asset_kind.kind` |
| 66 | `frontend/src/routes/AssetDetailPage.tsx:1254-1284,1830-1836` · detail kind | read | `effective_kind` fallback `raw` | yes — `effectiveKindEarly = kind ?? asset_type` `:1254`, `effectiveKindForLabel` `:1283`, `servedKind = kind` `:1836`; label via `labelAssetType` | read `asset_kind.kind` |
| 67 | `frontend/src/components/AssetCard.tsx:61` · card line | read | `raw asset_type` | yes — `{asset.asset_type} · {asset.status}` `:61`, ignores `kind` | show `asset_kind.kind` |
| 68 | `frontend/src/components/shell/CatalogToolbar.tsx:139-140` · saved-search chip | read | stored filter | yes — `selectedSavedSearch.query.kind` `:139` labelled via `labelAssetType` `:140` | read stored `asset_kind` |
| 69 | `frontend/src/components/shell/ItemInspectorDrawer.tsx:108-122` · inspector | read | `effective_kind` fallback `raw` | yes — `current.kind ?? current.asset_type` `:121`, dep `[..., current.kind, current.asset_type]` `:122` | read `asset_kind.kind` |
| 70 | `frontend/src/hooks/useAssets.ts:14-56` · `useAssets/useFacets` | read | `effective_kind` + `raw` (legacy) | yes — `kind?` → `?kind=` `:18,30`, `legacyAssetType?` → `?asset_type=` `:20,32`; facets carry both maps `:39-40` | send `asset_kind` filter |
| 71 | `frontend/src/api/types.ts:52-55,113-119` · `Asset/SavedSearchQuery` | read (types) | `raw` + `effective_kind` | yes — `asset_type: string` `:52` + `kind?: string` `:55`; query has both `:115-116` | type `asset_kind.kind` |
| 72 | `frontend/src/api/client.ts:371-377` · `fetchExpiryStatus(category?)` | read | `own` (`category=`) | yes when `category` unset — drops empty param, server returns whole household (CatalogPage `:238`, Pantry `:268`) | filter `asset_kind.kind` |

## Excluded — hits of either method with one reason (comment/docstring/test/unrelated meaning)

- `backend/app/api/v1/assets.py:350-373` `_gone_reasons` — reads `gone.reason` assertions, not kind (unrelated meaning).
- `backend/app/api/v1/assets.py:633-636` `delete_asset` status assertion — writes `status`, not kind.
- `backend/app/api/v1/enrich.py:89,125` `read_asset_identifiers`/`label_existing_fields` — reads `Assertion` for `brand`/`identifier`/label fields only, never `CLASSIFICATION_FIELD` (unrelated meaning).
- `backend/app/api/v1/plugins.py:328-336` `read_extensions` — reads `EXTENSION_PREFIX` assertions, not classification (unrelated meaning).
- `backend/app/plugins/expiry_tracker.py:553,592,750,759,796` expiry/`opened_date` `_active_assertion` reads — `EXPIRY_FIELD`/`OPENED_DATE_FIELD`, not kind (unrelated meaning).
- `backend/app/services/expiry_engine.py:106-130` `_accepted_expiry`/`_latest_active_expiry` — expiry reads, not kind.
- `backend/app/services/opened_countdown.py:49-72` `_accepted_opened_date` — opened-date read, not kind.
- `backend/app/services/asset_service.py:209-270` `get_gone_reason`/`mark_gone`/`put_back` — `gone.reason` + `status`, not kind.
- `backend/app/services/assertion_service.py:12-51` generic `upsert`/`list` — field-agnostic helper, no kind predicate (unrelated meaning).
- `backend/app/services/candidates.py:273-484,705-707,1283-1308` `category_proposed`/`jina_result_category` — web-proposal category, never the accepted `CLASSIFICATION_FIELD` (unrelated meaning).
- `backend/app/services/dedup.py:56-177,195-239` `Observation.kind` (`phash`/`barcode_qr`) + proposal `kind` (`duplicate_of_asset`/`similar`/`new_asset`) — dedup/observation kinds, not item kind (unrelated meaning).
- `backend/app/services/providers/schemas.py:45,82` `asset_type` in provider schemas — extraction output shape, not a catalog read (comment-adjacent/writer input).
- `backend/app/services/providers/prompts/*.md` `asset_type` lines — prompt docs (docstring).
- `backend/app/plugins/descriptor.py:27` already a row (core-field guard); no other hit there.
- `backend/app/models/saved_search.py:12` docstring mentioning `asset_type` — comment.
- `backend/app/services/effective_kind.py:1-22` docstring naming `plugin:expiry-tracker/classification` — docstring.
- Frontend tests (`*.test.*`, `*.sg*test*`): counted in G2 P-A/P-C2/P-H totals but excluded from rows (test).
- `frontend/src/components/PlanningSuggestionCard.tsx:31` `suggestion.kind` — planning suggestion kind (`use_first`/`restock`), not item kind (unrelated meaning).
- `frontend/src/api/types.ts:13,161,243,250,266,302,317-318,406,422,466` `source_kind`/`subject_kind`/`prompt_category`/`category` on non-asset types — unrelated meanings (evidence/source/suggestion shapes).
- `frontend/src/routes/AssetDetailPage.tsx:368-396,445` comments + `labelAssetType` helpers naming `classification`/`category`/`asset_type` in prose — comment.

## G2 completeness — two methods, commands + raw counts quoted, diff quoted

Method 1 — `rg -n` (run from repo root; totals include tests/prompts where noted):

- `rg -n "asset_type" backend/app frontend/src` → **269 hits** (non-test backend+frontend rows §M1-A; per-file `rg -c` quoted in scratch: `assets.py:26`, `candidates.py:11`, `effective_kind.py:10`, `CatalogPage.tsx:9`, `AssetDetailPage.tsx:8`, etc.; tests hold the remainder).
- `rg -n "effective_kind_expression|effective_kinds_for_ids|kind_from_assertions" backend/app frontend/src` → **13 hits** (`assets.py:7`, `effective_kind.py:6`).
- `rg -n "CLASSIFICATION_FIELD" backend/app` → **26 hits** (`expiry_tracker.py:4`, `assets.py:1`, `chat:5`, `planning:3`, `effective_kind:4`, `analytics:5`, `expiry_engine:4`).
- `rg -n "plugin:expiry-tracker" backend/app frontend/src` → **50 hits** (backend + frontend strings/tests).
- `rg -n '"classification"' backend/app` → **3 hits** (`plugins.py:2`, `expiry_tracker.py:1`).
- `rg -n "TEMPORARY_CATEGORY_MODULE_MAP|PANTRY_CATEGORY|pantryModuleForCategory" frontend/src backend/app` → **6 hits** (`temporaryCategoryModuleMap.ts:4`, `PantryPage.tsx:2`).
- `rg -n "get_classification|_accepted_classification_category|_active_assertion|_category_asset_ids|store_opened_date|clear_opened_date|clear_expiry_date|store_manual_expiry|_accepted_classification_slug|classify_asset" backend/app` → **47 hits**.
- `rg -n "def list_assets|def asset_facets|def create_saved_search|def get_taxonomy" backend/app` → **4 hits**.
- `rg -n "\.kind" frontend/src` → **31 hits**.

Method 2 — Python AST walk over `backend/app` for `.asset_type` attribute + calls of the three effective-kind functions + `CLASSIFICATION_FIELD` names / `plugin:expiry-tracker/classification` string literals:

- Script: `output/SG-384-scratch/scan.py` (only `ast.parse`, never `import app`); output `output/SG-384-scratch/method2.txt`.
- Result: **40 hits** (listed in full in `method2.txt`; summary: `assets.py:9`, `exports.py:1`, `expiry_tracker.py:4`, `analytics:5`, `candidates:1`, `chat:4`, `effective_kind:5`, `expiry_engine:3`, `planning:3`).

Diff (Method 1 ∩ Method 2 over `backend/app` kind sites):

- Every Method 2 hit is a G1 row (1-60) or an Excluded entry above. Method 2 misses alias spellings Method 1 catches: `_CLASS_FIELD` (`assets.py:385,394`), `_CatAssertion` (`assets.py:382,390-397`), `_Assertion` (`assets.py:350-362`), `FIELD_PREFIX` (`expiry_tracker.py:29-31`), and `Asset.asset_type` column defs read as `AnnAssign` not `Attribute` (`models/asset.py:27`). Those 8 alias/definition sites are G1 rows 9, 56 via Method 1.
- Method 1 extra hits not in Method 2 are: docstrings/comments/tests/prompts (Excluded), `asset_type` schema/model string annotations (rows 56-58, AST sees `AnnAssign`/`Constant` not `Attribute`), query-param names `asset_type:`/`kind:`/`category:` (rows 11, 16, string-level, not attribute access), frontend `.kind` (outside AST scope by design — AST covers `backend/app` only), and `pantryModuleForCategory`/`TEMPORARY_*` (frontend-only).
- Net: **Method 1 ⊇ Method 2 for backend kind semantics; diff = 0 unclassified hits.** Rows (72) + Excluded (≈18 groups covering all remaining hits) = every hit of both methods. No hit is in neither the table nor Excluded.

A6: both known sites found — `backend/app/services/effective_kind.py:39` (`select(func.json_extract(Assertion.value_json, "$.category"))`) and `backend/app/api/v1/assets.py:276` (`query = query.filter(Asset.asset_type == asset_type)`).

## G3 tie-order — quoted ORDER BYs, verdict per site

- `backend/app/services/effective_kind.py:45`: `.order_by(Assertion.created_at.desc(), Assertion.id.desc())` — reference rule (newest wins, `id DESC` breaks equal `created_at`).
- `backend/app/services/effective_kind.py:69-76` + `:98`: `_assertion_sort_key` returns `(float(ts), str(id))`, `best = max(candidates, key=...)` — **same as SQL rule** (total order on `(created_at, id)`; max picks largest = newest).
- `backend/app/plugins/expiry_tracker.py:357` (`_active_assertion`): `.order_by(Assertion.created_at.desc())` — **differs**: equal `created_at` resolves by rowid/unspecified order, not `id DESC`.
- `backend/app/plugins/expiry_tracker.py:674` (`_accepted_classification_category`): `.order_by(Assertion.created_at.desc())` — **differs** (same reason).
- `backend/app/services/analytics/service.py:110` (`_active_assertion`): `.order_by(Assertion.created_at.desc())` — **differs**.
- `backend/app/services/analytics/service.py:197` (`_fetch_active_assertion_maps`): `.order_by(Assertion.created_at.desc())` — **differs** (first-wins `:202,206` inherits the tie ambiguity).
- `backend/app/services/chat/service.py:113` (`_active_assertion`): `.order_by(Assertion.created_at.desc())` — **differs**.
- `backend/app/services/chat/service.py:208` (`build_catalog` batch): `.order_by(Assertion.created_at.desc())` — **differs** (first-wins `:216-217`).
- `backend/app/services/planning/service.py:99` (`_active_assertion`): `.order_by(Assertion.created_at.desc())` — **differs**.
- `backend/app/services/planning/service.py:131` (`build_catalog` batch): `.order_by(Assertion.created_at.desc())` — **differs**.
- `backend/app/services/expiry_engine.py:91,114,127,225` (`_accepted_classification_slug`, `_accepted_expiry`, `_latest_active_expiry`, `_fetch_expiry_assertion_maps`): each `.order_by(Assertion.created_at.desc())` — **all differ**.
- `backend/app/services/opened_countdown.py:57` (`_accepted_opened_date`): `.order_by(Assertion.created_at.desc())` — differs, but reads opened date, not kind (noted for completeness).
- `backend/app/services/asset_service.py:214` (`get_gone_reason`): `.order_by(Assertion.created_at.desc())` — differs, but reads gone reason, not kind.

Verdict: **only `effective_kind_expression` and `kind_from_assertions` agree**; every other newest-accepted picker omits `id DESC` and can disagree when two accepted rows share `created_at`. The packet's `UNVERIFIED` reading of `_active_assertion` is **confirmed** at `expiry_tracker.py:357`.

## G4 migration facts W-a needs

- Alembic head: revision **`20261102_sg279_candidate_state`**, file **`backend/alembic/versions/20261102_sg279_candidate_state.py:14`** (`down_revision = "20261023_sg233_reminder"` `:15`). Chain verified by `rg -n "revision|down_revision" backend/alembic/versions/*.py` (13 files; only this revision is never a `down_revision`).
- Most recent migration creates no table/index: `20261102_sg279_candidate_state.py:70-75` uses `with op.batch_alter_table("candidate", copy_from=_candidate_table(OLD_STATES), recreate="always")` + `drop_constraint`/`create_check_constraint` to widen `ck_candidate_state`. Downgrade mirrors at `:90-94`.
- How the tree creates a table + index (most recent such migration, `20261023_sg233_reminder.py`): `op.create_table("reminder", ...)` at `:27`, `op.create_index(...)` at `:54` plus `op.f("ix_reminder_asset_id")` `:57` / `ix_reminder_status` `:58`. Same shape in `20260917_sg068_saved_search.py:27` (`create_table`) + `:48` (`create_index`).
- `batch_alter_table` for SQLite: **yes** — `20261102_sg279_candidate_state.py:71,90` and `20260916_sg048_name_optional.py:117,138` (`with op.batch_alter_table(...)`).
- `Asset` rows are created at exactly two sites in `backend/app` (`rg -n "Asset\(" backend/app` → 3 hits: 1 class def + 2 constructions):
  - `backend/app/services/asset_service.py:46`: `asset = Asset(household_id=..., display_name=..., asset_type=payload.get("asset_type","unknown"), ...)` — W-a writes `asset_kind` here.
  - `backend/app/services/candidates.py:889`: `asset = Asset(household_id=..., display_name=str(display or "Imported item"), asset_type=str(asset_type or "unknown"), ...)` — W-a writes `asset_kind` here.

## G5 leakage list — readers that today show a non-Pantry item on a Pantry surface or vice versa

- Pantry screen (`PantryPage.tsx:256-268`): **none found** — rows checked 62; `category=food_beverages` (`:261`) + `fetchExpiryStatus(..., pantryCategory)` (`:268`) admit only accepted-food; garment never listed.
- Pantry counts: **none found** — Pantry shows `pantry-count` from the same filtered query; no separate unfiltered count on that route.
- Expiry view (`plugins.py:69-100` → `expiry_engine.compute_status`): **leaks** — rows 21, 49; `category=None` lists every classified asset (`:272-273` only narrows when set); garment with a non-food classification appears on the unfiltered status read (CatalogPage expiry join `:236-240` inherits it).
- Reminders (`reminders.py:67-97` + `_serialize:41`): **leaks** — row 51; list admits every ACTIVE asset's reminder (`:84`), category only sizes `window_days`, never filters.
- Exports (`exports.py:32-67`): **leaks** — row 20; `asset_type` dumped with no kind column and no module filter.
- Analytics (`analytics/service.py:214-258`): **no cross-module listing, counts leak by design** — rows 40-41; per-category counts + `uncategorized` are correct per-module numbers, but there is no module gate: a garment inflates `uncategorized`, a food item inflates `category.food_beverages`; checked rows 40-41.
- Chat (`chat/service.py:185-283`): **none found per-category** — row 43 keeps only `asset_category == slug` (`:246`); unclassified/garment dropped for that call. Cross-category leak is by caller passing another slug, not by this reader.
- Planning (`planning/service.py:104-188`): **leaks** — row 46; `build_catalog` returns every ACTIVE asset with `category` possibly `None`, no module filter.
- Catalog list/facets (`assets.py:411,515`): **leaks when unfiltered** — rows 10, 16; no params returns household-wide items/counts; `kind=`/`category=` narrow correctly when set (rows 12-13).
- Saved searches (`assets.py:835-884`, `CatalogPage.tsx:327-350`): **leak by stored filter** — rows 18-19, 64; an `All`/empty query reopens household-wide; legacy `asset_type` rows bypass kind vocabulary.
- Garment list (catalog filtered to garment slug): **no dedicated garment route exists** — inverse leak is the same unfiltered list above; a Pantry item appears wherever the catalog is read without `kind=`/`category=` (rows 10, 16, 44, 46, 72).

## Premises (PB-1) — confirmed / falsified with file:line

- One rule `effective_kind_expression()`/`effective_kinds_for_ids()`/`kind_from_assertions()` at `effective_kind.py:33-103` — **confirmed** (`:33`, `:53`, `:79`; `json_extract` at `:39`).
- Raw `Asset.asset_type` filters/counts at `assets.py:~252-330` (e.g. `:276`) — **confirmed** (`:276`, `:330-331`).
- Direct classification queries: `CLASSIFICATION_FIELD` at `expiry_tracker.py:30` — **confirmed**; `_category_asset_ids` in `assets.py:376` — **confirmed**; `_active_assertion` in `expiry_tracker.py:348` — **confirmed**.
- `Assertion`-importing files list — **partly falsified**: `assets.py:350,382`, `enrich.py:38`, `exports.py:10`, `plugins.py:13`, `expiry_tracker.py:20`, `analytics/service.py:40`, `assertion_service.py:5`, `asset_service.py:7`, `candidates.py:14`, `chat/service.py:27`, `dedup.py:11`, `effective_kind.py:35`, `expiry_engine.py:39`, `opened_countdown.py:31`, `planning/service.py:34` all import `Assertion` — **confirmed**; **`schemas/asset.py` does NOT import the ORM `Assertion`** (defines pydantic `AssertionOut` at `:27`) — **falsified** as an ORM importer.
- Frontend `temporaryCategoryModuleMap.ts` only `food_beverages → pantry` — **confirmed** (`:9-11`); catalog + Pantry routes — **confirmed** (`CatalogPage.tsx`, `PantryPage.tsx` above).
- Tie order `effective_kind.py:~45` is `created_at DESC, id DESC` — **confirmed** (`:45`); `_active_assertion` omits `id DESC` — **confirmed, was UNVERIFIED** (`expiry_tracker.py:357`).
