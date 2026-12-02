# SG-371 — D50 screens: the catalog and the item page show, filter and edit the item's effective kind

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run, and **old tests that now fail are listed, not fixed** — SG-372 aligns them. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; otherwise it is `unexpected`.** Removals this packet names: catalog kind tabs and counts keyed on `asset_type` (G2), new saved searches storing `asset_type` (G3), the side panel's free-text *Kind of item* and its `asset_type` PATCH (G5). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once.

**BASE REF: `origin/automation`** (it carries SG-369). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration.** One backend file may change: the saved-search schema (G3).
**Restart: none.** No deploy; SG-372 gates it, a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** D50 reviews SG-361, SG-362, SG-363, SG-367, SG-368 (`docs/reviews/review-ledger.md`); this packet implements the owner-approved text.

**Approval:** owner 2026-12-02, *"D50 - as recommended."* (`docs/decisions/2026-10-30-session-approvals.md`, D50). The approved promise, verbatim: *"The catalog's kind tabs, counts and List and the item page use the Pantry kind where one was saved, else the older field, else Uncategorized. The Pantry kind wins a conflict … Kind of item becomes a choice from the Pantry kinds; choosing one can change shelf life and can open or close a date check; wherever it would clear a date, the app asks first. An older free-typed kind shows only where no Pantry kind is saved, and can be replaced only by a Pantry kind. Searches you already saved keep their old filter and return the same items as before; a search saved from now on keeps the filter it was saved with."*

**Screens:** this lane's builders run no browser. Name these states with how a browser reaches each: (s21) catalog tabs with a hand-added food item, (s22) Gone view tab counts, (s23) an old saved search reopened, (s24) item page *Kind of item*, (s25) side panel kind choice and its date-clear question.

## Why this exists

SG-369 (live as the next rider ships) gives the server one **effective kind** per item: `kind` on every item in `GET /v1/assets` and `GET /v1/assets/{id}`, a `kind=` list filter applied before pagination, and a `kind` map in `GET /v1/assets/facets` counting exactly what the list shows (ARCHIVED excluded unless `status=ARCHIVED`). Read `backend/app/services/effective_kind.py` and `docs/worklogs/SG-369_report.md`. The screens still read `asset_type`.

Hypotheses (`PB-1` — establish each from the code):

- types: `frontend/src/api/types.ts:~52` (`asset_type` on the asset), `:~110` (saved-search query); the product mapping sets `category: toProductCategory(asset.asset_type)` (`frontend/src/types/product.ts:~99`).
- catalog: tabs from `facets.asset_type` (`frontend/src/routes/CatalogPage.tsx:~163`, options `:~180-197`), the filter sent as `asset_type` (`:~310`, `useAssets` key `frontend/src/hooks/useAssets.ts:~22`); facets request sends only household and `q` (`useAssets.ts:~42-49`) while the list sends `status=ARCHIVED` in the Gone view (`CatalogPage.tsx:~218`) — so Gone tab counts do not match.
- saved searches: save writes `query.asset_type` (`CatalogPage.tsx:~305-310`), reopen sets the tab state from it (`:~316-323`); the server schema forbids unknown keys (`backend/app/schemas/saved_search.py`, `extra="forbid"`, keys `q, asset_type, status, has_evidence`).
- item page *Kind of item*: label mapping `frontend/src/routes/AssetDetailPage.tsx:~340, 375, 396, 442-455`; the item page's own classification save with the Non-perishable date question `:~1257-1266`; classification success invalidates the item only (`:~1036-1044`).
- side panel: free-text kind with served suggestions, saved by PATCH `asset_type` (`frontend/src/components/shell/ItemInspectorDrawer.tsx:~104-125, 247-258, 411-423`).
- review page confirm classifies (`frontend/src/routes/ReviewPage.tsx:~67-81`); the add form classifies after create (`frontend/src/components/AssetForm.tsx:~227-239`).

## Goals

| ID | Change |
|---|---|
| **G1** | **Types and mapping.** The asset type gains `kind: string`; the facets type gains `kind: Record<string, number>`; the catalog product's `category` comes from `asset.kind`, falling back to `asset.asset_type` only if `kind` is absent (older cached shape). |
| **G2** | **Catalog tabs, counts and filter on kind.** Tabs come from `facets.kind` (labels via `labelAssetType`, the SG-118 one-tab-per-key rule kept); selecting a tab sends `kind=<key>`, never `asset_type`. The facets request carries the **same status scope as the list** (Gone view → `status=ARCHIVED`; live → none), and its query key includes that scope. Pass example: 3 live + 2 gone food items → live tab *Food & beverages* lists 3, Gone view lists 2. Stop example: a tab count that differs from the rows it lists. |
| **G3** | **Saved searches.** The server schema accepts `kind` (`SAVED_SEARCH_QUERY_KEYS`, the model, the docstring; still `extra="forbid"`; a backend test proves a `kind` save round-trips and an unknown key is still 422). A search saved from now on stores `kind`. Reopening a search with `kind` selects that tab. **Reopening an old search with `asset_type` applies the raw `asset_type=` filter** (as today, same items), shown as one removable chip *Older kind: <label>* with the tabs on *All*; choosing a tab or removing the chip drops it. Saving while an old chip is active stores `asset_type` unchanged. |
| **G4** | **Item page *Kind of item*** shows `labelAssetType(detail.kind)` (`Uncategorized` for `unknown`); the existing rule that hides a *Shelf life* line repeating the kind compares against the same value. |
| **G5** | **Side panel kind = Pantry kind.** *Kind of item* becomes a choice from the served Pantry kinds (active categories from `GET /v1/taxonomy`, as `AssetForm` loads them), current value = `detail.kind` when it is a Pantry slug; when only an older free-typed kind exists, show it as the current text with *Choose a kind* to replace it. Saving a changed kind calls the classification endpoint (`classifyAsset`), **never** PATCH `asset_type`; the PATCH no longer sends `asset_type`. Before a change that would clear an active date (to Non-perishable with an active date — the item page's rule), ask with the item page's exact question; *Cancel* sends nothing. Name, amount, unit and condition save exactly as today. |
| **G6** | **Refresh after a kind change.** Every classification success — item page, side panel, review confirm, add form — invalidates `["assets"]`, `["asset-facets"]` and `["asset", id]`, so tabs, counts and List update without a reload. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-371-scratch/docker-config output/SG-371-scratch/logs output/SG-371-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-371-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-371/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-371-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-371-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-371/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-371-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-371-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G1–G6 — The change, tests first

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log names and first assertion to `docs/worklogs/SG-371_fail.log` and `SG-371_pass.log`. New `frontend/src/sg371-effective-kind.sg371.test.tsx` and `backend/tests/test_sg371_saved_search_kind.py`, **fed the shapes the API really sends** — copy the `kind` shapes from `backend/tests/test_sg369_effective_kind.py` and the list/facets responses SG-369 serves (SG-322 rule):

- **T-G1:** an asset with `asset_type: "unknown"`, `kind: "food_beverages"` → the grid card's List kind column reads *Food & beverages*.
- **T-G2:** facets `kind: {food_beverages: 3}` → a *Food & beverages* tab; selecting it requests `kind=food_beverages` and no `asset_type`; switching to Gone re-requests facets with `status=ARCHIVED`.
- **T-G3:** saving with the food tab sends `query: {kind: "food_beverages"}`; reopening a saved `{asset_type: "unknown"}` requests `asset_type=unknown`, shows the *Older kind* chip, tabs on *All*; removing the chip drops the filter. Backend: `kind` round-trips, `{foo: 1}` → 422.
- **T-G4:** item page with `asset_type: "unknown"`, `kind: "food_beverages"` → *Kind of item: Food & beverages*; no *Uncategorized*.
- **T-G5:** side panel offers the Pantry kinds; changing to Medicine calls the classification endpoint with `medicine_pharma` and the PATCH body has no `asset_type`; changing to Non-perishable with an active date shows the question, *Cancel* sends no request; an item with `kind: "Hardware & Tools"` (older free text) shows it as current text.
- **T-G6:** after a successful classification, the `["assets"]` and `["asset-facets"]` queries are invalidated (spy on the query client).

One commit per goal or one for all, message `SG-371 G<n>: …`. **Do not edit old tests in this slice.**

## G7 — The full gate, never skipped; old failures listed, not fixed

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (the whole suite), `*sg371*` **twice**; backend: `cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; SG-369's two exact-key-set failures `test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error` and `test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` are known — list them as `known (SG-369)`), then `test_sg371_saved_search_kind.py` twice. Logs `docs/worklogs/SG-371_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** **For every old test that now fails: file, test name, first assertion, and one line — `expected: asserts the old behaviour (<which goal removed it>)` or `unexpected: <why>`.** An unexpected failure is a defect of this slice: fix the product code, not the test.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G6 done with file and line; every wrong premise named.
- **A3** — The new tests FAIL before, PASS after (twice); logs named.
- **A4** — Both gates run with exact counts; every old failure listed with its expected/unexpected/known line; zero unexpected.
- **A5** — Files only within the ceiling; no migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; **no `/tmp`**; no `frontend/output/`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like a tab keyed on `asset_type`, a request carrying `asset_type` from a tab, Gone counts from the live scope, an old saved search returning different items, *Uncategorized* beside a food shelf life, a PATCH carrying `asset_type`, a date cleared without the question, a list that needs a reload after a kind change, an old test edited. Say which you checked.
- **A7** — The screen states s21–s25 named with how a browser reaches each.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`. Old-test failures marked `expected` or `known (SG-369)` do not fail this slice.

## Scope ceiling

- **Files:** `frontend/src/api/types.ts`, `frontend/src/types/product.ts`, `frontend/src/hooks/useAssets.ts`, `frontend/src/routes/CatalogPage.tsx`, `frontend/src/components/shell/CatalogToolbar.tsx` (the saved-search chip only), `frontend/src/routes/AssetDetailPage.tsx` (kind label and classification invalidation only), `frontend/src/components/shell/ItemInspectorDrawer.tsx`, `frontend/src/routes/ReviewPage.tsx` and `frontend/src/components/AssetForm.tsx` (invalidation only), `frontend/src/api/client.ts` (only if a request helper needs a `kind` parameter), `backend/app/schemas/saved_search.py`, new `*.sg371.test.tsx`, new `backend/tests/test_sg371_saved_search_kind.py`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** `PantryPage`'s `category=` use; the add form's create → classify → date order and Idempotency-Key; every review-card decision payload; the item page's own classification control and its question; name/amount/unit/condition edits.
- **Authorised runtimes:** the preflight, the `make` frontend gate, the backend pytest command above, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no Docker build, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; backend suite **900 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, tests, G1, G2, G6, G4, G3, G5, then the gates. A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-371_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; the s21–s25 list; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-371`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-371 | Report: docs/worklogs/SG-371_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
