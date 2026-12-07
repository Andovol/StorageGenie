# SG-399 — W-a3b1: the catalog takes a `module=` filter; the export carries each item's kind and module

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**. Tests use the scripted providers already in `backend/tests`.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D58 (W-a3), D69; plan `docs/plans/2026-12-07-w-a3-slicing.md` (W-a3b, split into W-a3b1 here and W-a3b2 later). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The catalog is "everything owned, in modules" (D45–D49), so an unfiltered catalog list showing a garment is not a leak. What is missing is a way for a module's screen to ask for its own items: the Pantry screen today asks by classification (`GET /v1/assets?category=food_beverages`, `frontend/src/routes/PantryPage.tsx:259-261`), and the Wardrobe screen (W-b) will need `clothing`. Each item's module lives in the `asset_kind` table (`backend/app/services/asset_kind.py:17-25`: `food_beverages` → `pantry`, six garment parts → `clothing`, else NULL; an item may have no row). **This slice only adds the ability; no screen uses it yet** (W-a3b2 decides the Pantry screen). And the export, which is everything by design, gains each item's `kind` and `module` so a reader can tell modules apart; it filters nothing.

**The rule:** `module=<value>` on `GET /v1/assets` and `GET /v1/assets/facets` keeps exactly the items that have an `asset_kind` row with `module = <value>` (an `EXISTS` on the table, never the kind word, never `asset_type`). Absent `module` → today's behaviour, byte for byte. An unknown value (e.g. `module=garden`) → an empty `items` page with status 200, mirroring an unknown `category` (`assets.py` `list_assets`). No `module=none` value.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-399-scratch/pytest output/SG-399-scratch/db
export TMPDIR="$PWD/output/SG-399-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-399-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-399-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-399-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-399-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root**; run pytest with `PYTHONPATH=$PWD/backend` (SG-397 lost one run to an import error without it). `output/` itself and `output/dispatch` are never touched. Tests use the `get_db` override pattern (`backend/tests/test_sg385_asset_kind.py:83-94`). **Run every pytest command with your tool's timeout set to this packet's hang bound, never the tool's default** (SG-390).

## G1 — Enumerate (no product change)

**The set is yours to enumerate; my list is an expectation.** Write `docs/worklogs/SG-399_sites.md`.

- **Filter sites:** the functions that build the `GET /v1/assets` and `GET /v1/assets/facets` queries. Expected (`UNVERIFIED`): `_apply_asset_filters` (`assets.py:~253`, the one filter set both routes share), `_facet_queries` (`:~297`), `list_assets` (`:~409`), `asset_facets` (`:~515`). Say whether putting `module` into `_apply_asset_filters` makes every facet dimension honour it (it should: each dimension omits only its own filter).
- **Export readers** (`G-T6`: a change to what an artifact writes names what reads it): run and quote `rg -n 'manifest_version|storagegenie-export|"assets"\]|\[.assets.\]' backend frontend/src --glob '!**/__pycache__/**' --glob '!**/node_modules/**'`. Classify every hit as producer, reader that must accept the two new keys, or test asserting the exact asset dict. Expected (`UNVERIFIED`): producer `backend/app/api/v1/exports.py`; `backend/tests/test_export.py`; the restore drill scripts or tests if they read the export.
- **Tests that may now move:** a test that asserts the exact key set of an exported asset dict. Such a test that fails after G3 is `expected` only for that reason; change only that expectation, one comment line `SG-399: export asset carries kind and module (W-a3b1)`, and report it. Any other old-test failure is a defect of this slice.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg399_module_param.py`, `get_db` override pattern, items made through `asset_service.create_asset` so `asset_kind` rows come from the real writer. Fixture per test: food item (`asset_type="food_beverages"`, module `pantry`), garment (`asset_type="top"`, module `clothing`), medicine item (`asset_type="medicine"`, module NULL), one item with its `asset_kind` row deleted by hand (no row), and one ARCHIVED garment (archive it the way older tests do — through the lifecycle service if `create_asset` refuses a status, else by setting `status` by hand; say which).

- **C1** `GET /v1/assets?module=clothing` lists exactly the active garment; `module=pantry` exactly the food item; `module=garden` → 200 with `items == []`. Without `module`, the list equals the list a request with no `module` returns today — all four active items, assert each id.
- **C2** `module=` combines with the other filters in the same query: add one ARCHIVED food item in this test only; `module=clothing&status=ARCHIVED` lists the archived garment and not the archived food item (so it fails before G3, SG399-B); `module=pantry&kind=top` → empty.
- **C3** `GET /v1/assets/facets?module=clothing`: the `kind` map is `{"top": 1}`; the `status` map counts both garments (ACTIVE and ARCHIVED); without `module`, the maps equal today's (assert the `kind` map in full).
- **C4** the filter reads the table: set the garment's `asset_kind.module` to NULL by hand → `module=clothing` no longer lists it, while its `asset_type` is still `top`.
- **E1** `GET /v1/export`: each asset dict carries `kind` and `module` equal to its `asset_kind` row (`"top"`/`"clothing"`, `"food_beverages"`/`"pantry"`, `"medicine"`/`null`); the no-row item carries `null` for both; **every** item is exported (5 assets: archived and garments included); every pre-existing key is unchanged.

Run before the change; log `docs/worklogs/SG-399_fail.log` (failure list and summary only). C1–C4 and E1 FAIL on an assertion (an unknown query parameter is ignored today, so C1 fails on the garment filter); an import error is not a FAIL. Any that passes before G3: say which and why.

## G3 — The change

- `backend/app/api/v1/assets.py`: a `module: str | None = Query(default=None)` parameter on `list_assets` and `asset_facets`, passed into `_apply_asset_filters` (and through `_facet_queries`), which applies `EXISTS (asset_kind row of this item with module = :module)` when `module` is given. Put the predicate builder beside `exclude_module` in `backend/app/services/asset_kind.py` (e.g. `only_module(query, asset_id_column, module)`, name yours), same correlated-`EXISTS` shape. Nothing else in those functions.
- `backend/app/api/v1/exports.py`: each asset dict gains `"kind"` and `"module"` read from `asset_kind` in **one** batched query for the household (never one query per asset); a missing row gives `null`. `MANIFEST_VERSION` unchanged (additive keys; say whether any reader enumerated in G1 rejects unknown keys — if one does, STOP in G3 and report it).
- **Do not change:** `MODULE_FOR_KIND`, `refresh_asset_kind`, `exclude_module`, `effective_kind.py`, `category=` or `kind=` meaning, saved searches, the list item shape, analytics, chat, the frontend, any migration.

Commits `SG-399 G2: …`, `SG-399 G3: …`. G2 tests PASS twice; log `docs/worklogs/SG-399_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`), log `docs/worklogs/SG-399_gate.log` — **the failure list and the final summary line only, no warnings**. Expected **902 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-397's gate`). `ruff check` on every changed product file and the new test.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1 sites and the export-reader search quoted, every hit classified; differences from my expectations named; the old-test list (or *none*).
- **A3** — FAIL log: C1–C4 and E1 fail on an assertion before G3 (or the reason one passed).
- **A4** — `git diff -U0 backend/app` quoted: only the parameter, the predicate, its use in the shared filter, and the two export keys with their one batched read.
- **A5** — PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — No live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-399-scratch`) after the gate, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a list without `module` that changed, a filter on the kind word or `asset_type` instead of the table, an unknown module that errors or lists everything, a facet map that ignores `module`, an export that drops an item or a key, a per-asset query in the export. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven, never as checked** (SG-397 over-claimed one).
- **A8** — `HEAD` equals `origin/automation` after your push, **both hashes quoted in this line of the report itself**. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/api/v1/assets.py` (the parameter and its pass-through), `backend/app/api/v1/exports.py` (two keys, one batched read), `backend/app/services/asset_kind.py` (the predicate); `backend/tests/test_sg399_module_param.py`; an old test's expectation only in the G1 shape; `docs/worklogs/SG-399*`; `output/SG-399-scratch/`.
- **Nothing else:** no other product, config, prompt, schema, migration, dependency or frontend byte. No live database, stored file, container, image or host change. No deploy (a rider serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-399-scratch` (exactly that path), `git add`/`git commit` by exact path, `git diff`, `git status`, `git log`, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈500 s (`UNVERIFIED — my estimate`: SG-397 482 s engine for one helper, four sites and 6 tests; this is one predicate, one shared filter, one export read and ~5 tests; gate ≈130 s). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-399_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈500 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-399`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-399 | Report: docs/worklogs/SG-399_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them in A8. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
