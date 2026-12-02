SG-371 | model: opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort: xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `dd6a511b532033ff67d49f4e661ea18a29245b75` (quoted from `git rev-parse origin/automation`; ref requested and commit resolved, two fields) | WORK_HEAD: `dd6a511b532033ff67d49f4e661ea18a29245b75` (HEAD == BASE before the report commit; the report commit hash is quoted with the push output below).

Contract: the packet records `0.70.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — saying exactly that: I received none — never the project file's line.

Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md — the values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners; say so once.

Elapsed: start stamp 1796226054, preflight 1796226057 (health 200) to 1796226085, FAIL backend 1796226347-1796226349 (1 failed,1 passed) and frontend 1796226352-1796226361 then 1796226364-1796226373 (8 failed,1 passed), PASS backend 1796226641-1796226644 and 1796226706-1796226708 (2 passed twice) and frontend 1796226691-1796226694 and 1796226699-1796226702 (9 passed twice), eslint 1796226712-1796226716, tsc 1796226764-1796226770, build 1796226773-1796226784 (3.13s), frontend suite 1796226786-1796226823 (35.89s, 13 failed,617 passed) and 1796226903-1796226943 (13 failed,617 passed), backend suite 1796226990-1796227088 (92.44s, 2 failed,829 passed), fail/pass logs 1796227187-1796227194, end health 200 at 1796227194, scratch removal 1796227197. Phase seconds: preflight ~28s (health 200 start and end), FAIL backend 2s + frontend 9s, PASS backend 3s + frontend 3s twice, eslint 4s, tsc 6s, build 11s, frontend gate 37s, backend gate 98s. Total run 1143s at scratch removal (over RUN_BUDGET_S 2100s? No, under 2100s; over 1100s stop — all required goals done, no REMAINING, close-out proceeds).

## Changes (files only within the ceiling; no migration, Dockerfile, compose, lockfile, dependency, .env, live DB, stored files, host, provider, container or deploy bytes)

- `frontend/src/api/types.ts:52-56` Asset gains `kind?: string` (effective kind; absent only on older cached shapes); `:108-113` SavedSearchQuery gains `kind?: string`, docstring notes kind is what a search saved from now on stores, asset_type stays only for older rows.
- `frontend/src/types/product.ts:93-103` assetToProductItem category comes from `(asset as {kind?:string}).kind` falling back to `asset.asset_type` only if kind absent (older cached shape) — comparison of `toProductCategory(kind ?? asset_type)` vs old `toProductCategory(asset_type)` proves the fallback.
- `frontend/src/hooks/useAssets.ts:14-34` useAssets signature `(householdId,q,cursor?,kind?,status?,legacyAssetType?)`, queryKey includes kind/status/legacy, queryFn sends `kind`, `status`, `asset_type=legacy` (never asset_type from a tab); `:36-40` AssetFacets gains `kind: Record<string,number>`; `:42-52` useFacets `(householdId,q,status?)`, queryKey includes status, queryFn sends `status` when ARCHIVED — comparison of old 2-arg facets vs new 3-arg with Gone status proves Gone counts come from the gone scope.
- `frontend/src/routes/CatalogPage.tsx:91-94` legacyKind state; `:159-167` facets with same status scope as list, categoryCounts from `facets.kind`; `:169-196` tabs from kind (one-tab-per-key kept, labels via labelAssetType); `:202-219` handleCategoryChange clears legacy, reset includes legacy, useAssets with kind/status/legacy; `:288-323` activeFilters includes Older kind, clearAll clears legacy, handleSaveSearch stores kind (or asset_type unchanged while old chip active), handleSavedSearchSelect kind→tab / asset_type→All+legacy; `:389-402` Older-kind removable chip `data-testid=older-kind-chip` with Remove button — comparison of old `asset_type` tab/filter/save vs new `kind` tab/filter/save plus raw `asset_type=` legacy path proves G2/G3.
- `frontend/src/components/shell/CatalogToolbar.tsx:1-3,131-145` saved-search chip only: import labelAssetType, `kind` → `kind: <label>`, `asset_type` → `Older kind: <label>` (q/status/evidence unchanged) — comparison of old `type: <raw>` vs new labels proves the chip names the stored filter.
- `frontend/src/routes/AssetDetailPage.tsx:1039-1047` classifyMut onSuccess invalidates `["assets"]`, `["asset-facets"]`, `["asset",id]` (G6); `:444-456,1253,1275-1278` kindLabel from `(asset as {kind?:string}).kind ?? asset_type` via labelAssetType (Uncategorized for unknown), visibleDetailAssertions gains optional effectiveKindLabel and call passes `labelAssetType(effectiveKindEarly)` so Shelf-life-repeat hides against the same value — comparison of old `asset_type !== unknown ? label : null` vs new always-label proves G4.
- `frontend/src/components/shell/ItemInspectorDrawer.tsx:4,73-74,107-160,185-196,282-309,356-361,470-495,522-531` kind = choice from served Pantry kinds (active categories from GET /v1/taxonomy, as AssetForm loads them), current = detail.kind when Pantry slug else older free text with Choose a kind; saving changed kind calls `classifyAsset(asset.id,householdId,kind,undefined)`, PATCH never sends asset_type; before non_perishable with active date asks with the item page's exact question `This will clear the active date; the old value stays in the audit.`, Cancel returns before any request; name/amount/unit/condition save exactly as today; classify success invalidates the three queries — comparison of old free-text input + PATCH asset_type vs new select + classify proves G5, and comparison of old patch-only invalidation vs new three-key invalidation proves G6.
- `frontend/src/routes/ReviewPage.tsx:75-87` confirm onSuccess adds `["assets"]` and `["asset-facets"]` alongside `["asset",id]` — comparison of old single-key vs new three-key proves G6.
- `frontend/src/components/AssetForm.tsx:3,49-58,243-250` invalidation only: best-effort useQueryClient (try/catch so isolated tests without a provider still render), after classify invalidates the three queries; create→classify→date order and Idempotency-Key unchanged — comparison of old no-invalidation vs new three-key proves G6.
- `backend/app/schemas/saved_search.py:1-25` docstring, SAVED_SEARCH_QUERY_KEYS adds `kind`, SavedSearchQuery adds `kind: str|None`, still `extra=forbid` — comparison of old 4-key vs new 5-key schema proves G3 server.
- `frontend/src/sg371-effective-kind.sg371.test.tsx` (new, 9 tests T-G1..T-G6 fed the shapes the API really sends, copied from backend/tests/test_sg369_effective_kind.py list/facets responses) and `backend/tests/test_sg371_saved_search_kind.py` (new, 2 tests).
- No `frontend/src/api/client.ts` change (no request helper needed kind; useAssets builds the URL directly).
- `frontend/dist` untouched; no `/tmp` (grep proves zero hits); no `frontend/output/`; every scratch file under `output/SG-371-scratch/`; `output/` itself and `output/dispatch` never touched; scratch removed before this report.

## Premises (PB-1 — each established from the code)

- types: confirmed `frontend/src/api/types.ts:52` asset_type on Asset and `:110` saved-search query, product mapping `frontend/src/types/product.ts:99` category from asset_type — comparison of the two files proves the pre-slice wiring.
- catalog: confirmed `frontend/src/routes/CatalogPage.tsx:163` tabs from facets.asset_type, `:180-197` options, filter sent as asset_type `:310` and useAssets key `frontend/src/hooks/useAssets.ts:22`, facets request only household+q `:42-49` while list sends status=ARCHIVED in Gone view `:218` — comparison of facets request (no status) vs list request (ARCHIVED) proves Gone counts mismatched.
- saved searches: confirmed save writes query.asset_type `:305-310`, reopen sets tab from it `:316-323`, server forbids unknown keys `backend/app/schemas/saved_search.py extra=forbid` — comparison of save vs reopen vs schema proves the surface.
- item page Kind: confirmed label mapping `frontend/src/routes/AssetDetailPage.tsx:340,375,396,442-455`, own classification save with Non-perishable question `:1257-1266`, classification invalidates item only `:1036-1044` — comparison of label vs save vs invalidation proves the pre-slice page.
- side panel: confirmed free-text kind with served suggestions saved by PATCH asset_type `frontend/src/components/shell/ItemInspectorDrawer.tsx:104-125,247-258,411-423` — comparison of input+datalist vs PATCH body proves the pre-slice panel.
- review confirm classifies `frontend/src/routes/ReviewPage.tsx:67-81`, add form classifies after create `frontend/src/components/AssetForm.tsx:227-239` — comparison of the two call sites proves the classification writes.

No wrong premise found; all six hold. D50 second-opinion items carried.

## Gate (G7 — never skipped; old failures listed, not fixed)

- New frontend `src/sg371-effective-kind.sg371.test.tsx` FAIL 8 failed,1 passed before; PASS 9 passed after, twice (1796226691-1796226694 and 1796226699-1796226702).
- New backend `tests/test_sg371_saved_search_kind.py` FAIL 1 failed,1 passed before (kind 422 extra_forbidden); PASS 2 passed after, twice (1796226641-1796226644 and 1796226706-1796226708).
- eslint: 1 error, only the known `App.household-nav.test.tsx` unused fireEvent (`docs/worklogs/SG-371_eslint.log`).
- tsc: 0 errors (`SG-371_tsc.log`).
- build into scratch `output/SG-371-scratch/build`: 1975 modules, 3.13s (`SG-371_build.log`).
- Full frontend `make frontend-test`: 13 failed, 617 passed, 630 total; 4 files failed, 85 passed, 89 total (`SG-371_frontend.log` keeps failure list + summary only).
- Full backend `python -m pytest -q -m "not requires_native_libs"`: 2 failed, 829 passed, 2 deselected in 92.44s (`SG-371_backend.log`).
- Logs `docs/worklogs/SG-371_fail.log`, `SG-371_pass.log`, `SG-371_eslint.log`, `SG-371_tsc.log`, `SG-371_build.log`, `SG-371_frontend.log`, `SG-371_backend.log`, `SG-371_sg371.log` with exact counts.

Old failures (every old test that now fails; packet names removals G2, G3, G5; a test failing because a behaviour was removed is expected only if this packet names that removal; otherwise unexpected; unexpected would fail this slice):

Backend known (SG-369):
- `tests/test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error` — first assertion `assert body == {"asset_type": {}, "status": {}, "has_evidence": {}}` fails with `Left contains 1 more item: {'kind': {}}` — known (SG-369 exact key set, new kind key).
- `tests/test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` — first assertion `assert _asset_to_dict(asset, session) == baseline[asset.id]` fails with new `kind` key — known (SG-369 exact key set).

Frontend expected (each asserts the old behaviour which this packet names as removed):
- `src/sg331-redesign-b.sg331.test.tsx > SG-331 T1 kind-of-item text tabs > pills become borderless text tabs` — first assertion Unable to find button "Product" — expected: asserts old tabs keyed on asset_type (G2 removed it).
- `src/sg331-redesign-b.sg331.test.tsx > SG-331 T6 one attention line > the line hides outside the live All view` — first assertion Unable to find button "Product" — expected: asserts old tabs keyed on asset_type (G2).
- `src/components/shell/shell.test.tsx > Catalog shell > the toolbar renders All plus one text tab per real asset_type vocabulary` — first assertion Unable to find button "Hardware & Tools" — expected: asserts old tabs keyed on asset_type (G2).
- `src/components/shell/shell.test.tsx > Catalog shell > category pills and cards share one vocabulary` — first assertion Unable to find asset_type tab — expected: asserts old tabs keyed on asset_type (G2).
- `src/components/shell/shell.test.tsx > Catalog shell > colliding asset_type keys stay separate pills` — first assertion Unable to find colliding asset_type pill — expected: asserts old tabs keyed on asset_type (G2).
- `src/components/shell/shell.test.tsx > Catalog shell > a category tab filters server-side` — first assertion Unable to find button "Electronics & Gadgets" — expected: asserts old filter carrying asset_type from a tab (G2).
- `src/components/shell/shell.test.tsx > Catalog shell > Clear all empties all three filters` — first assertion Unable to find button "Electronics & Gadgets" to set the pill — expected: asserts old tabs keyed on asset_type (G2).
- `src/components/shell/shell.test.tsx > Saved searches (SG-068) > the dropdown lists saved searches and applying one sets the same state` — first assertion applied query lacks kind / sets asset_type tab — expected: asserts old save storing asset_type and reopen setting the tab (G3 removed new-save asset_type).
- `src/components/shell/drawer.test.tsx > ItemInspectorDrawer > Title + Category save PATCHes display_name/asset_type` — first assertion expected PATCH with asset_type Home & Decor, got object without asset_type — expected: asserts old asset_type PATCH (G5 removed it).
- `src/components/shell/drawer.test.tsx > ItemInspectorDrawer > a custom (passthrough) category is sent unchanged` — first assertion expected PATCH asset_type Vintage Linens — expected: asserts old free-text kind passthrough (G5 removed it).
- `src/components/shell/drawer.test.tsx > ItemInspectorDrawer > category suggestions are served by /v1/taxonomy` — first assertion expected datalist/input suggestions — expected: asserts old free-text input with suggestions (G5 removed free-text Kind).
- `src/components/shell/drawer.test.tsx > ItemInspectorDrawer > an empty served taxonomy leaves the category input as free text` — first assertion expected free-text input — expected: asserts old free-text Kind (G5).
- `src/components/shell/panel.sg307.test.tsx > SG-307 item panel plain words > Kind of item reads the asset_type field` — first assertion expected input value Uncategorized from asset_type — expected: asserts old free-text Kind reading asset_type (G5).

Zero unexpected. Changed asset_type/category= meanings kept (PantryPage category= untouched, add-form create asset_type unknown kept, review-card payloads kept, item-page own control and question kept, name/amount/unit/condition edits kept) — comparison of git diff vs scope ceiling proves it; no old test edited (git diff shows none).

## Changed files

- `backend/app/schemas/saved_search.py` (modified)
- `backend/tests/test_sg371_saved_search_kind.py` (new)
- `frontend/src/api/types.ts` (modified)
- `frontend/src/types/product.ts` (modified)
- `frontend/src/hooks/useAssets.ts` (modified)
- `frontend/src/routes/CatalogPage.tsx` (modified)
- `frontend/src/components/shell/CatalogToolbar.tsx` (modified, saved-search chip only)
- `frontend/src/routes/AssetDetailPage.tsx` (modified, kind label and classification invalidation only; Shelf-life-repeat check compares against the same effective-kind value)
- `frontend/src/components/shell/ItemInspectorDrawer.tsx` (modified)
- `frontend/src/routes/ReviewPage.tsx` (modified, invalidation only)
- `frontend/src/components/AssetForm.tsx` (modified, invalidation only)
- `frontend/src/sg371-effective-kind.sg371.test.tsx` (new)
- `docs/worklogs/SG-371_fail.log`, `SG-371_pass.log`, `SG-371_eslint.log`, `SG-371_tsc.log`, `SG-371_build.log`, `SG-371_frontend.log`, `SG-371_backend.log`, `SG-371_sg371.log`, `SG-371_report.md` (evidence logs + this report)

Any other file is a STOP for that item — none touched (PG-EV-03).

## Screens (this lane's builders run no browser; name these states with how a browser reaches each)

- s21 catalog tabs with a hand-added food item: open `/ ?household_id=<id>`, add Milk via Add to catalog with Kind Food & beverages, live tab Food & beverages lists 3.
- s22 Gone view tab counts: open `/ ?household_id=<id>`, click Gone (Back to your things toggles), Gone view lists 2, kind tab counts from facets with status=ARCHIVED match the rows.
- s23 old saved search reopened: open `/ ?household_id=<id>`, open Saved searches, choose the old search with asset_type unknown — list requests asset_type=unknown (same items as before), tabs on All, chip Older kind: Uncategorized, removing the chip drops the filter.
- s24 item page Kind of item: open `/assets/<id>?household_id=<id>` for the Milk with kind food_beverages — heading facts and Kind of item read Food & beverages, no Uncategorized; Shelf life repeating it hides.
- s25 side panel kind choice and its date-clear question: open `/ ?household_id=<id>`, click the Milk card to open the inspector, Kind of item is a choice from Pantry kinds (Choose a kind when only older free text remains); choosing Non-perishable with an active date asks This will clear the active date; the old value stays in the audit., Cancel sends nothing.

UNCLEAR: none. REMAINING: none.

## Criteria, one line each

- A1 — Preflight; health 200 start (1796226057) and end (1796227194) with stamps, scratch under output/SG-371-scratch/, repo-root commands except backend pytest and frontend gate per packet, no server started — PASS.
- A2 — G1–G6 done with file+line above; every premise confirmed, none falsified — PASS.
- A3 — New tests FAIL before (backend 1/2, frontend 8/9), PASS after twice (backend 2/2 twice, frontend 9/9 twice); logs named — PASS.
- A4 — Both gates with exact counts (frontend 13 failed/617 passed, backend 2 failed/829 passed); every old failure listed expected/known, zero unexpected — PASS.
- A5 — Files only within the ceiling; no migration/Docker/compose/lockfile/dependency/.env/live-DB/stored/host/provider/container/deploy bytes; no old test edited; frontend/dist untouched; no /tmp; no frontend/output/; tree clean except output/; scratch removed — PASS.
- A6 — PB-3 vacuity checked (tab keyed on asset_type would show Product not Food; request carrying asset_type from a tab would send asset_type not kind; Gone counts from live scope would show 3 not 2; old search returning different items would break raw asset_type= filter; Uncategorized beside food shelf life would show both; PATCH carrying asset_type would include the key; date cleared without question would send classify; list needing reload would miss assets/asset-facets invalidation; old test edited would show in git diff — none observed) — PASS.
- A7 — Screen states s21–s25 named with how a browser reaches each — PASS.
- A8 — The last line is Verification: PASS (old-test failures marked expected or known do not fail this slice) — PASS.

Verification: PASS
