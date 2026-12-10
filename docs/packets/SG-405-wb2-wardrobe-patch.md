# SG-405 — W-b2: edit a garment, create it in one commit, keep clothing out of the general catalog while hidden

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.75.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49 (P2 approved), D54 (P2 design, § Leakage rules), D70; plan `docs/plans/2026-12-07-w-b-slicing.md` (W-b2); SG-403 audit (I100). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

W-b1 (SG-403, live and switched off) can create, list and read a garment. Three things must land **before the switch `sg_wardrobe_enabled` ever flips**:

1. **Edit.** `PATCH /v1/wardrobe/garments/{id}` changes any field. A part change goes through the real writer (`asset_service.update_asset` → `refresh_asset_kind`), so the kind moves with it.
2. **One commit (I100).** Today `create_garment` (`backend/app/services/wardrobe.py:136-168`) calls `asset_service.create_asset`, which **commits on its own** (`backend/app/services/asset_service.py:107`); the facts commit later. A failure between them leaves a garment without its colour. `update_asset` commits the same way (`:140`). The fix: a keyword `commit: bool = True` on both; `False` flushes instead of committing. **Every existing caller keeps the default and does not change.** The Wardrobe service passes `commit=False` and commits once.
3. **Hidden from the general catalog.** Design § Leakage rules: *"the general catalog leaves garments out until the switch flips."* With the switch off, `GET /v1/assets` and `GET /v1/assets/facets` must not list or count an item whose `asset_kind.module` is `clothing`. Both reads go through **one** helper, `_apply_asset_filters` (`backend/app/api/v1/assets.py:252-302`, called at `:333-371` and `:475`). Add there: switch off → `exclude_module(query, Asset.id, "clothing")` (`backend/app/services/asset_kind.py:28`, `NOT EXISTS`, keeps items with no row or a NULL module). Switch on → no change. One place, so list and every facet dimension agree by construction.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-405-scratch/pytest output/SG-405-scratch/db
export TMPDIR="$PWD/output/SG-405-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-405-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-405-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-405-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-405-scratch/`; never `/tmp`, for anything.** **Working directory:** git, `rg` and `ruff` from the repository root; **every pytest command from `backend/`** (`cd backend && python -m pytest …`) — the one exception to "from the root" — with the scratch variables above exported as absolute paths. `output/` itself and `output/dispatch` are never touched. Tests reuse the `get_db` override and the flag helper of `backend/tests/test_sg403_wardrobe_api.py` (`monkeypatch.setattr(settings, "sg_wardrobe_enabled", …)`, near `:31`). **Run every pytest command with your tool's timeout set to this packet's hang bound.**

## G1 — Read (no product change)

Write `docs/worklogs/SG-405_notes.md`, short: (1) every caller of `create_asset` and `update_asset` under `backend/app` (`rg -n 'create_asset\(|update_asset\(' backend/app`), confirming none passes a `commit` argument today; (2) whether `audit_service.record`, `refresh_asset_kind` or `upsert_assertion` commit (**expected: none does — they add or flush**, `UNVERIFIED`); (3) what `update_asset` does with `display_name` and `asset_type` (assertion supersession, version bump); (4) every test that creates an item whose module is `clothing` and then reads `GET /v1/assets` or `/v1/assets/facets` with the switch off — `rg -n 'clothing|"top"|"jacket"|"bottom"|"one-piece"|"shoes"|"accessory"' backend/tests`. **Expected (`UNVERIFIED`):** `backend/tests/test_sg399_module_param.py` tests `c1`, `c2`, `c3` (and possibly `c4`) read clothing through the catalog with the switch off; they test the `module=` filter for the day the switch is on. **Each such test is an expected fixture update: turn the switch on in that test (or its fixture) and change nothing else** — name each one, file and test, in the notes and the report. A test outside that description that fails is not expected: report it as found.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg405_wardrobe_patch.py`, `get_db` override, switch on unless the test says off. Two households, each with users made through the existing route or service; garments made through `POST /v1/wardrobe/garments`.

- **P1** switch off: `PATCH /v1/wardrobe/garments/<any>?household_id=<h>` → 404.
- **P2** `PATCH` with `{"colour":"red","size":"L"}` → 200, the SG-403 R3 shape plus a new `version` field (`id`, `display_name`, `part`, `colour`, `colour2`, `size`, `wearer_id`, `sources`, `version`); `colour="red"`, `size="L"`, untouched fields unchanged; exactly **one** accepted assertion per wardrobe field path (the old one `superseded`); `version` went up by exactly one (a fact-only edit bumps it too). `POST` and `GET` now also return `version`.
- **P3** `PATCH {"part":"jacket"}` on a `top` → 200, `part="jacket"`; the item's `asset_kind` row is `kind="jacket", module="clothing"`; `Asset.version` went up by one; the `asset_type` assertion of the old part is `superseded`.
- **P4** clearing: `PATCH {"wearer_id":null}` → `wearer_id` null, `sources` has no `wearer_id`, no accepted `plugin:wardrobe/wearer` assertion remains, and `GET /v1/wardrobe/garments?household_id=<h>&wearer=unassigned` lists it. Same for `colour2: null` and `size: null`. A field **absent** from the body is left as it is (send `{"size":"S"}` to a garment with a wearer; the wearer stays).
- **P5** validation → 422 and **nothing written** (assert the assertion count and `Asset.version` unchanged): `part` `hat`; `part` `product` (a non-clothing kind); `part: null`; `colour: null`; `colour` not in the palette; `colour2` not in the palette; `size` of 13 characters; `wearer_id` of the **other** household's user; `wearer_id` unknown.
- **P6** 404: a food item's id; another household's garment with this household's id; an unknown garment id; an unknown `household_id`.
- **P7** one commit on create: monkeypatch `app.services.wardrobe.upsert_assertion` to raise `RuntimeError` on its **second** call, call `wardrobe.create_garment(...)` directly on a session, expect the error, `rollback()`, then on a **fresh** session assert: no new `asset`, no new `asset_kind` row, no new assertion. **This fails before G3** (`create_asset` has already committed).
- **P8** one commit on patch: the same with a `PATCH`-path service call that changes `part` and two facts, raising on the second fact; after rollback on a fresh session the garment's part, kind row, version and facts are exactly as before.
- **P9** the general catalog while hidden: one household with a garment (made with the switch on), one food item and one item with no kind row; then switch **off**: `GET /v1/assets?household_id=<h>` lists the food item and the no-kind item and not the garment; `GET /v1/assets?household_id=<h>&module=clothing` → empty `items`; `GET /v1/assets/facets?household_id=<h>` counts no garment in **any** dimension (`asset_type`, `status`, `has_evidence` base, `kind`) — assert each map's exact value. Switch **on**: the same list includes the garment and `module=clothing` lists exactly it.
- **P11** concurrency, the catalog's own rule (`patch_asset`, `backend/app/api/v1/assets.py:618-641`): `If-Match: <current version>` → 200; `If-Match: <stale version>` → 409, nothing written; `If-Match: abc` → 422; no header → allowed. An empty body `{}` → 422 (`patch_asset` answers 422 *No fields to update*), nothing written.
- **P10** existing callers unchanged: `POST /v1/assets` and `PATCH /v1/assets/{id}` on a food item still commit on their own (an item made there is visible from a fresh session with no further call).

Run before the change; log `docs/worklogs/SG-405_fail.log` (failure list and summary only). P1–P9 and P11 FAIL on an assertion, a 404/405 from a route that does not exist yet, or (P8 only) an `AttributeError` because `update_garment` does not exist yet — each expected, say which; P10 passes before and after (it guards the default — say so). An import error is not a FAIL.

## G3 — The change

- `backend/app/services/asset_service.py`: `commit: bool = True` keyword on `create_asset` and `update_asset`; `False` → `db.flush()` in place of `db.commit()` (keep `db.refresh(asset)`). Nothing else in the file.
- `backend/app/services/wardrobe.py`: `create_garment` passes `commit=False` and commits once at the end; new `update_garment(db, household_id, garment_id, changes: dict)` — `changes` holds only the fields the request sent (absent ≠ null); validate everything first (reuse the create validation; `part`/`colour` may not be null), then one `update_asset(..., commit=False)` call for `part`/`display_name` if present, then the fact writes (`upsert_assertion` to set; to clear, mark the accepted assertion `superseded` and write none — an audit record like `upsert_assertion`'s, through `audit_service.record`), then **one** `db.commit()`. Every non-empty edit calls `update_asset` exactly once (with `part`→`asset_type` and `display_name` if sent, else an empty payload), so `version` goes up by exactly one; an empty body → 422, nothing written. `_garment_to_dict` adds `version` (additive; no existing key changes).
- `backend/app/api/v1/wardrobe.py`: `PATCH /wardrobe/garments/{garment_id}`, a request model with every field optional, reading `model_dump(exclude_unset=True)` (the locations router does this) so absent and null differ; the optional `If-Match` header checked exactly as `patch_asset` does (non-integer → 422, mismatch → 409), before any write.
- `backend/app/api/v1/assets.py` `_apply_asset_filters`: switch off → `exclude_module(query, Asset.id, "clothing")`, read from `app.config.settings` at call time (not import time; tests flip it). A comment naming D49/§ Leakage rules.
- Expected fixture updates only as named in G1 (4).
- **Do not change:** `asset_kind.py`, `MODULE_FOR_KIND`, `refresh_asset_kind`, `exclude_module`, `only_module`, `upsert_assertion`, the plugin registry, any other route or response shape, `GET /v1/assets/{id}`, exports, analytics, the frontend, any migration, `config.py`.

Commits `SG-405 G2: …`, `SG-405 G3: …`. G2 tests PASS twice; log `docs/worklogs/SG-405_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"`, log `docs/worklogs/SG-405_gate.log` — **the failure list and the final summary line only**. Expected **919 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-403's gate, 919`). `ruff check` on every new or changed product file and the new test. **A gate failure outside the tests named in G1 (4) is not fixed** (its file is outside the ceiling): `Verification: STOPPED — gate = <test id>`, with its failure quoted.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1 notes, four answers, every expected fixture update named by file and test.
- **A3** — FAIL log: P1–P9 and P11 fail before G3, each failure's kind named; P10 passes before and after.
- **A4** — `git diff -U0 backend/app` quoted: only the two `commit` keywords and their flush branches, the Wardrobe service and router changes, and the one filter line (with its import and comment) in `_apply_asset_filters`.
- **A5** — PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — No live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-405-scratch`) after the gate, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a garment created or edited half-way after an error, an existing caller that stopped committing, a part change that left the kind row behind, a non-clothing part accepted, a null clearing a field that was only absent, a garment counted by any facet or listed by the catalog with the switch off, the catalog losing a garment with the switch on, a no-kind item dropped by the new filter, a stale `If-Match` that still wrote, or an edit that did not move `version` by exactly one. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted in the report (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/services/asset_service.py` (two keywords, two flush branches), `backend/app/services/wardrobe.py`, `backend/app/api/v1/wardrobe.py`, `backend/app/api/v1/assets.py` (`_apply_asset_filters` only); `backend/tests/test_sg405_wardrobe_patch.py`; the test files named in G1 (4) for the switch only; `docs/worklogs/SG-405*`; `output/SG-405-scratch/`.
- **Nothing else:** no other product, prompt, schema migration, dependency or frontend byte; no `.env` or compose change (the switch stays off everywhere but tests). No live database, stored file, container, image or host change. No deploy (a rider serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-405-scratch` (exactly that path), `git add`/`git commit` by exact path, `git diff`, `git status`, `git log`, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈750 s engine (`UNVERIFIED — my estimate`: SG-403 took 497 s for two new files and 9 tests; this is four changed files, ~10 tests and up to four fixture updates).

## Report

Destination: `docs/worklogs/SG-405_report.md`, evidence beside it, **under 120 lines** — enough to audit from alone (SG-403 lost 2 points for 15 lines). The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈750 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-405`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-405 | Report: docs/worklogs/SG-405_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
