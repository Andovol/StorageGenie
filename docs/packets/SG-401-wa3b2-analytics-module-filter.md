# SG-401 — W-a3b2: analytics' category and expiry stats never count a clothing item; the opened-countdown test can fail

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**. Tests use the scripted providers already in `backend/tests`; the insight path (`analytics/service.py`, the caller of `compute_stats` near `:552`) is not called with a live provider.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D58 (W-a3), D69; plan `docs/plans/2026-12-07-w-a3-slicing.md` § W-a3b split (W-a3b2). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

W-a3's rule (P1): an expiry surface never shows an item whose `asset_kind.module` is `clothing`; an item with module NULL or no `asset_kind` row is shown as today. SG-397 applied it to the expiry status, opened countdown, reminders and planning through `exclude_module` (`backend/app/services/asset_kind.py`). **Household analytics** (`backend/app/services/analytics/service.py` `compute_stats`) still counts every ACTIVE item into the per-category counts, *uncategorized* and the expiry buckets, so a garment would show as an *uncategorized* item with an *unknown* expiry. **The rule here (Architect's call, L3):** the stats about the expiry tracker — per-category counts, *uncategorized*, the expiry buckets, *expired untouched* — leave out `clothing` items; the catalog-wide stats — total, active, by status — still count everything owned (the catalog is "everything owned, in modules"). Backlog W15 (malformed newest row in the batch readers) is **not** part of this slice and those readers are not changed.

Second part: SG-397's `test_m1_opened_countdown_hides_clothing` (`backend/tests/test_sg397_module_filter.py`, near `:195-208`) cannot fail — no fixture is in an opened-date-tracking category, so every item is absent before and after (audit I91). Only `cosmetics_personal_care` tracks opened dates (`backend/app/plugins/expiry_tracker.py`, near `:168-177`, `UNVERIFIED` — confirm).

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-401-scratch/pytest output/SG-401-scratch/db
export TMPDIR="$PWD/output/SG-401-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-401-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-401-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-401-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-401-scratch/`; never `/tmp`, for anything.** **Working directory:** run git, `rg` and `ruff` from the repository root; **run every pytest command from `backend/`** (`cd backend && python -m pytest …`, the gate's own form) with the scratch variables above already exported as absolute paths — some tests resolve the alembic folder relative to the working directory, and SG-399 lost ≈440 s to a gate run from the root. `output/` itself and `output/dispatch` are never touched. Tests use the `get_db` override pattern (`backend/tests/test_sg385_asset_kind.py`, the `sg385_db` fixture). **Run every pytest command with your tool's timeout set to this packet's hang bound, never the tool's default** (SG-390).

## G1 — Enumerate (no product change)

Write `docs/worklogs/SG-401_sites.md`.

- **The set is yours to enumerate; my list is an expectation.** Every value `compute_stats` returns, classified as **expiry-tracker stat** (filtered in G3) or **catalog-wide stat** (unchanged). Expected (`UNVERIFIED`): expiry-tracker — every `category.<id>`, *uncategorized*, every expiry bucket, *expired untouched*; catalog-wide — `assets.total`, `assets.active`, `assets.by_status`; neither — suggestions and review tasks (not item counts). Name any stat you classify differently and why.
- **Readers of these stats:** run and quote `rg -n 'compute_stats|assets\.active|uncategorized|expired_untouched' backend/app frontend/src --glob '!**/__pycache__/**' --glob '!**/node_modules/**'` (it covers the insight prompt `backend/app/services/providers/prompts/analytics-insights-v1.md`; read that prompt whole); say whether any reader assumes `assets.active` equals the sum of the category counts plus *uncategorized* (that equality breaks once a garment exists — a finding to report, not a STOP).
- **Tests that may now move:** old tests that put a garment-part `asset_type` (`top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory`) on an ACTIVE item and read `compute_stats` or the analytics route (`rg -n '"(top|jacket|bottom|one-piece|shoes|accessory)"' backend/tests`). Such a test that fails after G3 is `expected` only if it asserts the garment is counted in a category, *uncategorized* or an expiry bucket; change only that expectation, one comment line `SG-401: clothing never counts in expiry-tracker stats (W-a3)`, and report it. Any other old-test failure is a defect of this slice.

## G2 — Tests first (FAIL)

**(a)** Add `backend/tests/test_sg401_analytics_module.py`, `get_db` override pattern, items through `asset_service.create_asset` so `asset_kind` rows come from the real writer. Fixture: one food item (`food_beverages`, accepted classification and accepted expiry date), one medicine item (`medicine`, module NULL, accepted `medicine_pharma` classification), one **unclassified** item with its `asset_kind` row deleted (no row, no classification — so it counts in *uncategorized*), one unclassified garment g1 (`asset_type="top"`, module `clothing`), and one garment g2 with an accepted `food_beverages` classification and an accepted expiry date, **then its `asset_kind` row set by hand to `module="clothing"`** (reason inline: a classification moves the module today, so only a hand-set row shows the filter reads the table — SG-397's g2). Hand-made `Assertion` rows are allowed where the service refuses, as older tests do. **Every expiry date is at least 60 days from today** and every expected bucket is computed from it, so no assertion depends on the local-versus-UTC `as_of` the route uses (SG401-B).

- **N1** `compute_stats`: `category.food_beverages` counts the food item only (not g2); *uncategorized* counts the no-row item and not g1; the expiry buckets sum to the non-clothing ACTIVE items only (assert the exact count); `assets.total` and `assets.active` count all five, and `assets.by_status` includes the garments.
- **N2** the analytics route (`backend/app/api/v1/analytics.py`, the route calling `compute_stats`) returns the same values as N1 (status 200, assert the same stats by id).
- **N3** the filter reads the table: first assert *uncategorized* does **not** count g1 (this is the assertion that fails before G3, SG401-B); then refresh g1 after setting `asset_type="unknown"` through `update_asset` (module becomes NULL) → *uncategorized* now counts g1, one more than before.

**(b)** In `backend/tests/test_sg397_module_filter.py`, make `test_m1_opened_countdown_hides_clothing` able to fail: add, **in that test only**, a control item c1 with an accepted `cosmetics_personal_care` classification (module NULL, kind not a garment part) and a garment g3 with an accepted `cosmetics_personal_care` classification whose `asset_kind` row is set by hand to `module="clothing"`; assert c1 **is** a row and g3 is **not**. Reason inline: g3 is classified in a tracking category, so without SG-397's filter it would be a row exactly like c1 — the test now fails if the filter goes. No revert run is asked.

Run (a) before the change; log `docs/worklogs/SG-401_fail.log` (failure list and summary only). N1–N3 FAIL on an assertion through g1 or g2; an import error is not a FAIL. (b) passes on the current code; its proof is c1 present beside g3 absent.

## G3 — The change

In `compute_stats` only: filter the **existing** `active` list (keep `lifecycle.is_active` as the one activity rule — never a second SQL activity rule that could drift, SG401-B) down to the items not excluded by `exclude_module` (the SG-397 helper, unchanged) — e.g. one query `exclude_module(db.query(Asset.id).filter(Asset.household_id == household_id), Asset.id)` for the kept ids, then a list comprehension — and pass that list to `_aggregate_assets`; `assets.total`, `assets.active` and `assets.by_status` keep reading every item as today. Update the `source` text of each filtered stat (category, *uncategorized*, expiry buckets, *expired untouched*) to say clothing items are left out, so the insight prompt reads the right meaning; the ids and labels stay. **Do not change:** `_aggregate_assets`, `_fetch_active_assertion_maps` (W15), `exclude_module`, `only_module`, `MODULE_FOR_KIND`, any other analytics function, the stat ids or labels, any API shape, the frontend, any migration. Commits `SG-401 G2: …`, `SG-401 G3: …`. G2 tests PASS twice; log `docs/worklogs/SG-401_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`), log `docs/worklogs/SG-401_gate.log` — **the failure list and the final summary line only, no warnings**. Expected **907 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-399's gate`). `ruff check` on the changed product file and both test files.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1 classification and the reader search quoted, every hit classified; differences from my expectation named; the sum-equality answer; the old-test list (or *none*).
- **A3** — FAIL log: N1–N3 fail on an assertion before G3; (b)'s c1-present and g3-absent assertions quoted by line.
- **A4** — `git diff -U0 backend/app` quoted: only the `compute_stats` change.
- **A5** — PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — No live database or stored file touched; no key or `.env`; no provider call; scratch removed by exact path (`rm -rf output/SG-401-scratch`) after the gate, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a garment counted in a category or bucket, a medicine or no-row item dropped, `assets.active` or `by_status` narrowed, a filter on the kind word, a changed batch reader, a countdown test with no present row. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted in the report (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/services/analytics/service.py` (`compute_stats` only); `backend/tests/test_sg401_analytics_module.py`; `backend/tests/test_sg397_module_filter.py` (that one test only); an old test's expectation only in the G1 shape; `docs/worklogs/SG-401*`; `output/SG-401-scratch/`.
- **Nothing else:** no other product, config, prompt, schema, migration, dependency or frontend byte. No live database, stored file, container, image or host change. No deploy (a rider serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-401-scratch` (exactly that path), `git add`/`git commit` by exact path, `git diff`, `git status`, `git log`, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈600 s engine (`UNVERIFIED — my estimate`: SG-397 482 s engine for one helper at four sites and 6 tests; this is one call site, ~4 tests and one test rework). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-401_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈600 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-401`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-401 | Report: docs/worklogs/SG-401_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
