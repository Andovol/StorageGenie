# SG-389 — W-a2a: the catalog reads an item's kind from `asset_kind`

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files.
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D58 (W-a order), D62 (*"D62 - ok. You are in L3 mode. Proceed"*), D63; plan `docs/plans/2026-12-06-w-a2-slicing.md` (reviews W2-A/B). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

`asset_kind` (SG-385) holds one row per item, kept equal to the catalog rule at every writer, and is full on the live app (SG-388: 7 rows, parity 0). The catalog still computes the kind from assertions on every read (`backend/app/services/effective_kind.py:35-68`, `backend/app/api/v1/assets.py:206`). This slice moves the **catalog** reads to the table, including `category=` (newest accepted classification only, from the table); analytics, chat, planning and the expiry domain stay on assertions (plan P1/P2). **While the table equals the rule, nothing visible changes**; the proof that reads use the table is a drift test.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-389-scratch/pytest output/SG-389-scratch/db
export TMPDIR="$PWD/output/SG-389-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-389-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-389-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-389-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-389-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched. Tests use the `get_db` override pattern (`backend/tests/test_sg385_asset_kind.py:83-94`).

## G1 — Writer re-check (no product change; before any change)

The table is only as good as its writers. Run and quote, every hit listed:

```
rg -n 'CLASSIFICATION_FIELD|review_state\s*=|\.asset_type\s*=|asset_type=' backend/app --glob '!**/__pycache__/**'
rg -n 'refresh_asset_kind' backend/app
```

Classify each hit of the first search, one line each, in `docs/worklogs/SG-389_writers.md`: **changes an item's kind** (writes an accepted classification, supersedes or rejects an accepted one, or sets `asset_type`) and whether a `refresh_asset_kind` call runs in the same transaction after it (file:line), or **does not change a kind** (with the reason: proposed only, another field, a read). Expected (`UNVERIFIED — SG-385's hit map`): every kind-changing path reaches one of `asset_service.py:86,128`, `candidates.py:968`, `expiry_tracker.py:650`. **A kind-changing path with no refresh is a STOP before G2**, named with its file:line — that is a W-a1 gap, fixed in its own slice first.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg389_catalog_reads_table.py`. Build items through the app's own paths (as `test_sg385_asset_kind.py` does); then **plant drift** by updating that item's `asset_kind.kind` row directly to a different taxonomy slug, so the table and the assertions disagree. Assert the catalog follows **the table** on every read:

- (a) `GET /v1/assets/{id}` → `kind` equals the planted value;
- (b) `GET /v1/assets?household_id=…&kind=<planted>` lists the item; `kind=<rule value>` does not;
- (c) `GET /v1/assets/facets?household_id=…` (the route `asset_facets` serves) counts it under the planted kind;
- (d) the list item's `kind` equals the planted value;
- (e) an **unclassified** item with **no** `asset_kind` row (deleted for the test) falls back to `asset_type` on (a)–(d);
- (f) **`category=` follows the newest accepted classification only:** an item with two accepted classification rows (food older, medicine newer — hand-set as `test_sg385_asset_kind.py` case (g) does, reason named inline) is listed under `category=medicine_pharma` and **not** under `category=food_beverages` (today it is listed under both: `_category_asset_ids` matches any accepted row, `assets.py:376-411`); an unclassified item whose `asset_type` equals a category slug is **not** listed under `category=` (accepted classifications only, as today);
- (g) **unchanged on purpose:** the `asset_type=` filter and facet still follow raw `asset_type`.

Run them before the change: (a)–(d) and (f)'s two-accepted case FAIL on an assertion (an import error alone is not a FAIL; make the FAIL reach an assertion); (e), (f)'s unclassified case and (g) pass. Log `docs/worklogs/SG-389_fail.log`.

## G3 — The change

- `effective_kind_expression()` (`effective_kind.py:35`) returns `COALESCE((SELECT asset_kind.kind FROM asset_kind WHERE asset_kind.asset_id = asset.id), asset.asset_type)` — a correlated scalar subquery on the `AssetKind` model, no `json_extract`. Keep the function name and signature: the `kind=` filter (`assets.py:288`), the facet (`assets.py:325`) and `effective_kinds_for_ids` (`effective_kind.py:55`) switch through it. Update the module docstring to say the catalog reads the table and the writer's rule stays in `kind_and_winner`.
- `_asset_to_dict` (`assets.py:206`): `kind` from the item's `asset_kind` row, else `asset.asset_type` — one query per call is acceptable (single-item route), no new relationship needed; if you add one, say why.
- `_category_asset_ids` (`assets.py:376`): ids whose `asset_kind.kind == category` **and** `asset_kind.source_assertion_id IS NOT NULL` (the newest accepted classification, as the table records it); unknown slug still `None`, empty still an empty page.
- **Do not change:** `kind_and_winner`, `kind_from_assertions` (the writer's rule; `refresh_asset_kind` uses them), the raw `asset_type` filter/facet, the API response shapes, the frontend, analytics, chat, planning, the expiry plugin or engine. **No migration.**

One commit per goal: `SG-389 G2: …`, `SG-389 G3: …`. Then G2's tests PASS, twice; log `docs/worklogs/SG-389_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`), log `docs/worklogs/SG-389_gate.log` — **failure list and summary lines only**. Expected **≥ 849 passed + the new tests, 0 failed** (pytest prints no `failed` count when it is zero). An old test that now fails is reported with its assertion: it is `expected` only if this packet names the behaviour it covers as changed (it names none) — otherwise fix the cause in the product change, never the old test. Lint the two changed product files and the new test (`ruff check <files>`; the full-tree 18 pre-existing errors are known).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1's grep quoted, every hit classified; no kind-changing path without a refresh (or a STOP naming it).
- **A3** — FAIL log: (a)–(d) and (f)'s two-accepted case fail on assertions before the change; (e), (f)'s unclassified case and (g) pass.
- **A4** — Only `effective_kind.py` and `assets.py` changed in `backend/app` (`git diff --stat` quoted); no `json_extract` left in `effective_kind_expression`; the writer's rule functions byte-identical (`git diff` shows none of their lines).
- **A5** — PASS twice; gate exact counts, 0 failed; lint of the changed files clean.
- **A6** — No live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-389-scratch`), the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a kind-changing path with no refresh, a drift test that passes before the change, a reader still computing from assertions (planted drift ignored), `category=` still matching an older accepted row, an `asset_type=` result that moved, a red gate. Say which you checked.
- **A8** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/services/effective_kind.py`, `backend/app/api/v1/assets.py` (G3 only, as named); `backend/tests/test_sg389_catalog_reads_table.py`; `docs/worklogs/SG-389*`; `output/SG-389-scratch/`.
- **Nothing else:** no other product, config, schema, migration, dependency or test byte; no old test edited. No live database, stored file, container, image or host change. No deploy (SG-390 serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-389-scratch` (exactly that path), `git add`/`git commit` by exact path, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈600 s (`UNVERIFIED — my estimate`: SG-387 364 s for a gate and two small edits; this adds G1's classification and six tests). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-389_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈600 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-389`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-389 | Report: docs/worklogs/SG-389_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
