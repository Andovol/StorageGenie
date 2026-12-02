# SG-369 — D50 server: one effective-kind rule for every catalog read — the item's kind, its filter and its counts

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run, and **old tests that now fail are listed, not fixed** — a later gate aligns them. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; otherwise it is `unexpected`.** This packet removes no behaviour: every existing field, parameter and count keeps its meaning.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no schema change**, **no write to any stored row** by the new code: it only reads.
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** D50 reviews SG-361 (blind), SG-362, SG-363, SG-367, SG-368 (`docs/worklogs/SG-36{1,2,3,7,8}_report.md`); this packet carries their build-scope items (ties, proposals, retired kinds, one filter before pagination, Live/Gone count parity).

**Approval:** owner 2026-12-02, *"D50 - as recommended."* — read the Pantry kind (O3), no bulk rewrite (`docs/decisions/2026-10-30-session-approvals.md`, D50). Stage C (*"d14 ok"*, L3).

## Why this exists

An item's kind lives in two places: the core column `asset.asset_type` (default `unknown`) and the Pantry module's accepted **classification** assertion. The catalog reads only `asset_type`; the add form stores the chosen kind only as the classification. D50 decides: **show and filter by the effective kind** — the accepted Pantry classification where one exists, else `asset_type`.

Hypotheses (`PB-1` — establish each from the code):

- classification is written by `expiry_tracker.classify_asset` (`backend/app/plugins/expiry_tracker.py:~586-591`) as an assertion with `field_path == CLASSIFICATION_FIELD` (`:~30`), `review_state` `accepted`, `value_json` `{"category": <slug>, "label": …, "profile": …}`; it never writes `asset_type`.
- `_active_assertion` (`:~348-360`) returns the newest row by `created_at` that is not `superseded`/`rejected` — **it can return a proposed row**; `_write_assertion` supersedes the previous active row.
- the list endpoint (`backend/app/api/v1/assets.py:~382-480`) filters by `asset_type=` (raw) and `category=` (accepted classification only, SG-273, `:~348-410`), and by default excludes `ARCHIVED` (`:~420`); facets (`:~481-523`, built in `_facet_queries` `:~284-310`) count `asset_type` and **do not exclude `ARCHIVED` by default** — so today a kind pill can count gone items the live list does not show.
- the item detail is `_asset_to_dict` (`:~196-210`); the list items are serialised in `list_assets`.

## Goals

| ID | Change |
|---|---|
| **G1** | **One effective-kind rule, one place.** A single backend function/expression (in one module — say which) that yields, per asset: the `category` of the newest **accepted** classification assertion (`review_state == "accepted"` only — proposed, superseded and rejected rows never count), ties on `created_at` broken by the assertion's `id` descending; if none, `asset.asset_type`. A slug no longer in `CATEGORIES` still counts as the kind (it is the stored answer; the screen labels it). Expressed so it can run **inside SQL** for filtering and counting (a correlated subquery or a join); say whether it uses any SQLite-only function — `json_extract` is acceptable only if you name it and say why a dialect-neutral form was not used. |
| **G2** | **The item carries its kind.** Every item in `GET /v1/assets` and `GET /v1/assets/{id}` gains `"kind": <effective kind>`. `asset_type` stays, unchanged. Computed for a page in one batched query, never one query per row. |
| **G3** | **Filter by kind, before pagination.** `GET /v1/assets` accepts `kind=<value>` matching the effective kind, applied in the same query as the other filters, **before** the cursor and `limit`. `asset_type=` and `category=` keep their exact current meaning. Pass example: 25 items whose effective kind is `food_beverages` (10 by classification over `asset_type: unknown`, 15 raw-only) → `kind=food_beverages&limit=20` returns 20 then 5 across two pages. Stop example: a page of 20 filtered after the `LIMIT`. |
| **G4** | **Count by kind, on the list's own scope.** `GET /v1/assets/facets` gains `"kind": {<effective kind>: <count>}`, built with the same G1 rule, omitting its own `kind` filter, and **counting exactly what `GET /v1/assets` would list for the same parameters** — including the default exclusion of `ARCHIVED` when `status` is absent. The existing `asset_type`, `status`, `has_evidence` maps keep their current values and scope (say so; do not change them). Pass example: 3 live + 2 `ARCHIVED` food items → `kind.food_beverages == 3` with no `status`, `== 2` with `status=ARCHIVED`. |
| **G5** | **Conflict and edge cases, proven.** Tests (fed the shapes the code really writes — create classifications through `classify_asset` or the `POST /v1/assets/{id}/classification` route, never hand-made rows unless a case cannot be reached that way, then say so): (a) accepted classification over `asset_type: unknown` → kind is the classification; (b) accepted classification **and** a different non-`unknown` `asset_type` → classification wins; (c) raw-only → `asset_type`; (d) neither → `unknown`; (e) reclassified twice → the newest accepted; (f) a newer **proposed** classification over an older accepted one → the accepted one; (g) two accepted rows with equal `created_at` → the higher `id`; (h) a slug outside `CATEGORIES` → that slug; (i) another household's items never counted or listed. Every case checks **the same answer** from `kind` on the item, the `kind=` filter and the `kind` facet. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-369-scratch/docker-config output/SG-369-scratch/logs output/SG-369-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-369-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-369/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-369-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-369-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-369/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-369-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` never touched. **No server is started.**

## G1–G5 — The change, tests first

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log names and first assertion to `docs/worklogs/SG-369_fail.log` and `SG-369_pass.log`. One new test file `backend/tests/test_sg369_effective_kind.py`. Commit message `SG-369 G<n>: …`. **Do not edit old tests in this slice.**

## G6 — The full gate, never skipped; old failures listed, not fixed

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`, whose image step builds a Docker image — not authorised here), then `test_sg369_effective_kind.py` **twice**; `ruff` / the project's lint if configured (say which ran); the facets PostgreSQL-dialect compile test, if present, still passes (name it). Logs `docs/worklogs/SG-369_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** **For every old test that now fails: file, test name, first assertion, and one line — `expected: <why>` or `unexpected: <why>`.** This packet removes nothing, so **any** old failure is `unexpected` unless it asserts the exact key set of a response (a new `kind` key) — name it. Frontend untouched, so the frontend suite is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G5 done with file and line; the rule lives in one place (named); every wrong premise named.
- **A3** — The new tests FAIL before, PASS after (twice); all nine G5 cases, each checking item, filter and facet agree.
- **A4** — Gate run with exact counts; every old failure listed; zero `unexpected`.
- **A5** — Backend files only; no migration, schema, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no stored row written by the new code; no old test edited; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like the kind read from a proposed row, a raw kind beating an accepted classification, a filter applied after `LIMIT`, facet counts including `ARCHIVED` by default, an N+1 query per row, a changed `asset_type`/`category=` meaning, an old test edited. Say which you checked and how (for N+1: count the SQL statements for a 20-item page).
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Backend only:** `backend/app/api/v1/assets.py`, one new or existing module for the G1 rule (name it; `backend/app/plugins/expiry_tracker.py` read-only unless the rule belongs there — say why), `backend/app/schemas/asset.py` (the `kind` field only), new `backend/tests/test_sg369_effective_kind.py`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** `asset_type=` and `category=` filters, saved searches (`backend/app/models/saved_search.py`, untouched), the three existing facet maps, cursor pagination and its 422, the `ARCHIVED` default, every write path.
- **Authorised runtimes:** the preflight, pytest, lint. No install, no server, no Docker build, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, tests, G1, G2, G3, G4, G5 cases green, then the gate. A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-369_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the SQL statement count for a 20-item page before and after; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-369`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-369 | Report: docs/worklogs/SG-369_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
