# SG-428 — With the Wardrobe switched off, only what the Wardrobe made is hidden, and it is hidden on every item route

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full backend suite is this slice's gate, named here explicitly (`CO-30`).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72). **No migration.**
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Leakage rules: *"the general catalog leaves garments out until the switch flips"*); defects I123, I101 (`STATE.md`); reviews I101-A (blind) and I101-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

Reproduced by the Architect on a throwaway database, switch off (the live state):

| Done | Seen |
|---|---|
| `POST /v1/assets` with `asset_type` *shoes*, *accessory* or *top* | 201, then **missing from `GET /v1/assets`** (I123) |
| the same with *unknown*, *electronics* | 201, listed |
| `GET /v1/assets/{id}` of an item in module `clothing` | 200 (I101) |

Cause: `refresh_asset_kind` puts an item in module `clothing` by its kind word alone (`MODULE_FOR_KIND`, `backend/app/services/asset_kind.py:17-25`), and the general list leaves that module out while the switch is off (`_apply_asset_filters`, `backend/app/api/v1/assets.py:273-277`). The Wardrobe that would show such an item is off, so its owner sees it nowhere.

**The rule this slice installs — one definition, one place:** an item is **hidden** when the switch is off **and** its `asset_kind.module` is `clothing` **and** it carries a `plugin:wardrobe/colour` assertion. Every garment the Wardrobe creates has that fact (`create_garment` always writes it; a `PATCH` refuses `null` for it); nothing else writes it — **confirm by search and name where you looked**. Stored data does not change and does not depend on the switch.

## Goals

| ID | Change |
|---|---|
| **G1** | **`asset_kind.py`: the one rule.** A helper `exclude_hidden_garments(query, asset_id_column)`: switch on → the query unchanged; off → `NOT (EXISTS asset_kind row with module clothing AND EXISTS assertion with field_path = plugin:wardrobe/colour)` for that id, whatever the assertion's review state. The field path is not a second literal: use `FIELD_COLOUR` of `services/wardrobe.py`, imported **inside the function** (`wardrobe.py:26` imports `asset_kind` at the top, so a top-level import is circular). Beside it `is_hidden_garment(db, asset_id) -> bool`, built on the same condition, true only for an existing hidden item (a missing id is false). The module condition stays: a garment a person reclassified as something else is a general item by their own act. `exclude_module` and `only_module` stay as they are, for expiry, reminders, planning and analytics. |
| **G2** | **`_apply_asset_filters`** uses G1's helper in place of `exclude_module`. List, facets, search and `module=` follow, since they share it. |
| **G3** | **Every route with an `{asset_id}` in its path answers 404 `Asset not found` for a hidden item,** by one shared dependency (new file `backend/app/api/hidden_garments.py`, or the place this repo already keeps shared dependencies — look first and say): it reads `request.path_params.get("asset_id")`; no such parameter or switch on → returns without a query; otherwise one lookup with `is_hidden_garment` (by `asset_id`, indexed); hidden → 404. It must run before the routers' own switches and checks (`include_router` dependencies run first — confirm by R3). It is attached in `backend/app/main.py` to the `assets`, `locations`, `relations`, `enrich` and `plugins` routers (`dependencies=[Depends(…)]` at `include_router`), so a route added later is covered too. A hidden item of another household answers the same 404. An id that does not exist is left to the route. |
| **G4** | **Chat:** `_active_assets` (`backend/app/services/chat/service.py:148`) uses G1's helper, so a hidden garment is neither in the assistant's catalogue nor in its count of unclassified items. |
| **G5** | **The export stays complete** — no code change. It is the person's own full copy, each row already names its module, and leaving rows out would lose data silently. Add one comment line in `exports.py` saying so, and the test R6. |

**Not in this slice, accepted as known limits — do not build:** with the switch turned off again after real garments exist, an import of a garment's own photo may still name that garment as its duplicate (`services/dedup.py`), a relation from a general item may still carry a hidden garment's id, and a merge or relation request may still name one in its body. With the switch on, a general *shoes* item also shows in the Wardrobe without a colour, as today.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-428-scratch/pytest output/SG-428-scratch/db
export TMPDIR="$PWD/output/SG-428-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-428-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-428-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-428-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-428-scratch/`; never `/tmp`, for anything.** **Working directory:** git, `rg` and `ruff` from the repository root; **every pytest command from `backend/`** (`cd backend && python -m pytest …`) with the scratch variables above exported as absolute paths. `output/` itself and `output/dispatch` are never touched. **Run every pytest command with your tool's timeout set to this packet's hang bound.**

## G6 — Tests first (FAIL), then the change (PASS)

Write the tests, run them (FAIL), then change the code and run them twice (PASS). Failure list and summary only, in `docs/worklogs/SG-428_fail.log` and `SG-428_pass.log`.

**New `backend/tests/test_sg428_hidden_garments.py`**, fixture pattern of `backend/tests/test_sg403_wardrobe_api.py:29-78` (own database, `get_db` override, the flag helper). Garment **W** is made through `POST /v1/wardrobe/garments` with the switch on; then the switch goes off.

- **R1** switch off: `POST /v1/assets` with each of the six part words → 201, listed by `GET /v1/assets`, counted in the facets, found by `q=` on its name, 200 by id.
- **R2** switch off: W is not in the list, not in the facet counts, not found by `q=`, and `module=clothing` returns R1's items but not W. Switch on again: W is listed.
- **R3** switch off: **every mounted route whose path contains `{asset_id}`** answers 404 `Asset not found` for W. Take the routes from `app.routes` (each path and method), not from a hand list; send a body that would be valid where one is needed, so no 422 hides the check; assert how many routes were walked and that the number is above 20 (the Architect counts 24: assets 10, plugins 8, relations 3, locations 2, enrich 1). A route on any other router with that path parameter is reported, and covered the same way if `main.py` mounts it. Nothing is written: W's version, assertion count and audit count are unchanged afterwards.
- **R4** control: the same walk over a general *shoes* item and over a food item never answers `Asset not found` — a fresh item per route, since some routes archive or change it; any other answer (a 403 for consent, a 404 naming something else, a 422) is fine, and **no provider may be reached: leave consent off**. With the switch on, `GET /v1/assets/{W}` is 200.
- **R5** a garment whose colour was changed by `PATCH` (its first colour assertion superseded) is still hidden; a garment of another household → 404, the same text.
- **R6** switch off: `GET /v1/export` still carries W with `module` `clothing` and its assertions.
- **R7** switch off: the chat's catalogue and unclassified count (`build_catalog`, `_unclassified_count`) leave W out and count a general *shoes* item (before the change only the count fails: an unclassified garment is never in the catalogue).
- **R8** query count: listing 1 and 20 items with the switch off uses the same number of SQL statements; with the switch on, the dependency sends none (count statements on `GET /v1/assets/{id}` with and without it, or assert on the helper).

**Expected old-test changes: none.** Tests that seed garments with `create_asset(asset_type="top")` run the list with the switch on (`test_sg399`) or read only expiry, reminders, planning and analytics (`test_sg397`, `test_sg401`), which keep `exclude_module`; `test_sg405` P9 makes its garment through the Wardrobe. Any old test that fails is reported with its first assertion and **not edited**: `Verification: STOPPED — gate = <test id>`.

## G7 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"`, log `docs/worklogs/SG-428_gate.log` — the failure list and the final summary line only. Expected **937 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-407's gate; tests added since are yours to name`). `ruff check` on every new or changed file. No frontend command (no frontend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G5 done with their **exact** file and line; the search proving who writes `plugin:wardrobe/colour` quoted.
- **A3** — FAIL log: R1, R3, R5 and R7 fail on assertions before the change (R2, R4, R6 may pass in part — name each); all PASS after, twice.
- **A4** — Gate exact counts, 0 failed; lint clean.
- **A5** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, migration, frontend, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy byte; no old test edited; no `/tmp`; scratch removed by exact path (`rm -rf output/SG-428-scratch`) before the report, the removal shown; `git status --short` clean but for what was there before.
- **A6** — `PB-3` vacuity: a failure would look like a general item still vanishing, a garment shown in the list, the counts or the search, one item route still answering for a garment, a write that went through, a general item refused, an export missing a row, one query per item. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/services/asset_kind.py`; `backend/app/api/v1/assets.py` (G2 only); `backend/app/api/hidden_garments.py` (new) or the existing dependency file named in G3; `backend/app/main.py` (the five `include_router` lines and one import); `backend/app/services/chat/service.py` (`_active_assets` only); `backend/app/api/v1/exports.py` (one comment); `backend/tests/test_sg428_hidden_garments.py`; `docs/worklogs/SG-428*`; `output/SG-428-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every route's answers for items that are not hidden; `MODULE_FOR_KIND`, `refresh_asset_kind`, `exclude_module` and `only_module`; the Wardrobe API; what expiry, reminders, planning and analytics leave out.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight and the end health `curl`, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-428-scratch` (exactly that path), `git add`/`git commit` by exact path, `git diff`, `git status`, `git log`, and the git commands in § Report. No install, no server, no Docker, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; full backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈450 s (`UNVERIFIED — my estimate`: the backend gate alone took 132 s at SG-407). Order: G0, G6 tests (FAIL), G1, G2, G3, G4, G5, PASS, G7.

## Report

Destination: `docs/worklogs/SG-428_report.md`, **under 100 lines, one fact per line, no paragraph over three lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈450 s and every phase's seconds; each change with its exact file and line; the route count of R3; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-428`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-428 | Report: docs/worklogs/SG-428_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
