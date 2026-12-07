# SG-397 — W-a3a: expiry, reminders and planning never show a clothing item

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**. Tests use the scripted providers already in `backend/tests`.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D58 (W-a3), D69 (*"D69 - ok, but alraedy prepare the slice in this session"*); plan `docs/plans/2026-12-07-w-a3-slicing.md` (P1). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

W-a3 (D58) keeps the Wardrobe's garments off every Pantry and expiry surface. The `asset_kind` table (W-a1/B2) gives each item a `module`: `pantry` for `food_beverages`, `clothing` for the six garment parts (`top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory`; `backend/app/services/asset_kind.py:17-25`), else NULL. Today the expiry status, the reminders list and the planning catalog admit every active item, so a garment with any classification would show there (`docs/worklogs/SG-384_inventory.md` § G5). **The rule (plan P1):** these surfaces never show an item whose `asset_kind.module` is `clothing`; an item with module NULL, or with no `asset_kind` row, is shown exactly as today. No live item has module `clothing`, so nothing the owner sees changes.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-397-scratch/pytest output/SG-397-scratch/db
export TMPDIR="$PWD/output/SG-397-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-397-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-397-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-397-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-397-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched. Tests use the `get_db` override pattern (`backend/tests/test_sg385_asset_kind.py:83-94`). **Run every pytest command with your tool's timeout set to this packet's hang bound, never the tool's default** (SG-390).

## G1 — Enumerate (no product change)

**The set is yours to enumerate; my list is an expectation.** Write `docs/worklogs/SG-397_sites.md`. Criterion: every function in `backend/app` that **lists or iterates items (or their reminders) for the expiry status, the reminders list, the reminder-creating pass, or the planning catalog** — i.e. every query over `Asset` (or `Reminder` joined to `Asset`) reached from `backend/app/services/expiry_engine.py`, `backend/app/api/v1/reminders.py`, `backend/app/api/v1/plugins.py`, `backend/app/plugins/expiry_tracker.py`, `backend/app/services/planning/service.py`, and whatever creates `Reminder` rows. Run and quote `rg -n 'query\(Asset|query\(Reminder|Reminder\(|select\(Asset' backend/app --glob '!**/__pycache__/**'` and `rg -n 'def compute_status|def build_catalog|def list_reminders|Reminder\(' backend/app --glob '!**/__pycache__/**'`. Classify each hit: **site** (filter in G3), **already narrowed** (say by what), or **other surface** (catalog, exports, analytics, chat — out of scope, W-a3b). Expected (`UNVERIFIED — SG-384's inventory`, SG397-A): `expiry_engine.compute_status` (`:238`), the opened-countdown read (`plugins.py:95-117` → `opened_countdown.compute_opened_countdown`), the reminders list (`reminders.py:68`), the reminder-creating pass (`app/services/reminders/service.py`, find it), `planning/service.py` `build_catalog` (`:104`).

**Tests that may now move:** list old tests that put a garment-part `asset_type` (`top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory`) on an item and read it through a G1 site (`rg -n '"(top|jacket|bottom|one-piece|shoes|accessory)"' backend/tests`). Such a test that fails after G3 is `expected` only if it asserts the garment **appears** on that surface; change only that expectation, one comment line `SG-397: clothing never shows on expiry/reminders/planning (W-a3)`, and report it. Any other old-test failure is a defect of this slice.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg397_module_filter.py`, `get_db` override pattern, items made through `asset_service.create_asset` (so `asset_kind` rows are written by the real writer). Fixture per test: one food item (`asset_type="food_beverages"`, module pantry), one garment (`asset_type="top"`, module clothing), one medicine item (`asset_type="medicine"`, module NULL), each with an accepted expiry date; the food and medicine items with an accepted classification (`food_beverages`, `medicine_pharma`); **two garments**: (g1) unclassified (`asset_type="top"`, module `clothing` through the real writer) and (g2) given an accepted `food_beverages` classification **and then its `asset_kind` row set by hand to `module="clothing"`** (reason inline: the expiry, countdown and reminder-creating readers skip unclassified items, and today a classification also moves the module, so only a hand-set row shows that the filter reads the table — the case W-b's garments will create; SG397-B); and one item with its `asset_kind` row deleted (no row → shown). Expiry facts and classifications may be hand-made `Assertion` rows where the service refuses an unclassified item (SG397-B), as older tests do.

- **M1** expiry status (route `GET /v1/plugins/expiry-tracker/status`, with and without `category=food_beverages`) and the opened-countdown read: g1 and g2 absent; food, medicine and the no-row item present where they are today.
- **M2** reminders: the reminder-creating pass creates no reminder for g1 or g2; a reminder row inserted by hand for g2 is absent from the `GET` reminders list; the others present.
- **M3** planning `build_catalog`: g1 and g2 absent; the others present.
- **M4** a garment whose `asset_kind.module` is later changed to NULL (by refreshing after setting `asset_type="unknown"` through `update_asset`) appears again — the filter reads the table, not the kind word.

Run before the change; log `docs/worklogs/SG-397_fail.log`. M1–M3 FAIL on an assertion through g2 (and M3 through g1); an import error is not a FAIL; M4 may pass — say which.

## G3 — The change

One helper in `backend/app/services/asset_kind.py`, e.g. `exclude_module(query, asset_id_column, module="clothing")` (name yours), implemented as `NOT EXISTS (asset_kind row of this item with module = 'clothing')` so an item with no row is kept and `module IS NULL` is kept — **never** `outerjoin(...)` with `module != 'clothing'` alone, which drops NULL and missing rows (SQL `NULL != x` is unknown; SG397-A). Use it at **every** G1 site, including a site that does not leak today (defensive: the rule must hold once a garment's module and classification differ), nothing else in those functions. **Do not change:** `MODULE_FOR_KIND`, `refresh_asset_kind`, `effective_kind.py`, the catalog list/facets/saved searches, exports, analytics, chat, any API response shape, the frontend, any migration. Commits `SG-397 G2: …`, `SG-397 G3: …`. G2 tests PASS twice; log `docs/worklogs/SG-397_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`), log `docs/worklogs/SG-397_gate.log` — failure list and summary lines only. Expected **896 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-394's gate`). `ruff check` on every changed product file and the new test.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1 searches quoted, every hit classified; differences from my four expected sites named; the old-test list (or *none*).
- **A3** — FAIL log: M1–M3 fail on an assertion before G3; M4's pre-change state named.
- **A4** — `git diff -U0 backend/app` quoted: only the helper and its calls at the G1 sites.
- **A5** — PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — No live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-397-scratch`) after the gate, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like an unclassified hit, M1 passing before G3, the medicine or no-row item hidden, a filter on the kind word instead of the table, a changed out-of-scope surface. Say which you checked.
- **A8** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/services/asset_kind.py` (the helper); the G1 site functions only; `backend/tests/test_sg397_module_filter.py`; an old test's expectation only in the G1 shape; `docs/worklogs/SG-397*`; `output/SG-397-scratch/`.
- **Nothing else:** no other product, config, prompt, schema, migration, dependency or frontend byte. No live database, stored file, container, image or host change. No deploy (SG-398 serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-397-scratch` (exactly that path), `git add`/`git commit` by exact path, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈700 s (`UNVERIFIED — my estimate`: SG-394 717 s for one helper, two call sites, a script and 17 tests; this is one helper, three to five call sites and ~8 tests; gate ≈130 s).  Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-397_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈700 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-397`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-397 | Report: docs/worklogs/SG-397_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
