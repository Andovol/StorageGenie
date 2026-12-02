# SG-372 — D50 gate: align the old catalog, side-panel and server tests to SG-369/SG-371, suite green

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run and must end green. **`lang/frontend.md` binds** for the type fix (G3); no `DESIGN.md` — values are `frontend/src/theme/tokens.css`.

**BASE REF: `origin/automation`** (it carries SG-371). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend product change** (backend test files may change, G1). Product code changes **only** for G3 below (types); any other failure that needs product code is a STOP for that test (report it, do the rest).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-12-02: *"D50 - as recommended."* (D50). Builds on SG-369 and SG-371 (`docs/worklogs/SG-369_report.md`, `docs/worklogs/SG-371_report.md`, audits `docs/worklogs/SG-369_audit.md`, `docs/worklogs/SG-371_audit.md`, finding I58).

## Why this exists

Hypotheses (`PB-1`):

- **The old failures — 13 frontend and 2 backend by SG-371's count** — are listed in `docs/worklogs/SG-371_report.md` § "Old failures": frontend tests asserting kind tabs keyed on `asset_type`, a saved search storing `asset_type`, and the side panel's free-text kind and `asset_type` PATCH (`frontend/src/sg331-redesign-b.sg331.test.tsx`, `frontend/src/components/shell/shell.test.tsx`, `frontend/src/components/shell/drawer.test.tsx`, `frontend/src/components/shell/panel.sg307.test.tsx`); backend tests asserting an exact response key set without the new `kind` (`backend/tests/test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error`, `backend/tests/test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline`).
- **I58:** `frontend/src/components/shell/ItemInspectorDrawer.tsx` reads `kind` through `(current as Asset & { kind?: string })` casts although SG-371 added `kind` to `frontend/src/api/types.ts` — establish which type the panel imports and why the field is not on it.

## Goals

| ID | Change |
|---|---|
| **G1** | **Align every listed old test** to the new behaviour, one by one, **never weakened**: each keeps the property it was proving (name it per test). Tab tests now prove one tab per raw `kind` key, labels via `labelAssetType`, colliding keys kept separate, a tab filters server-side with `kind=`; the saved-search test proves applying a saved search sets the same state (a `kind` search selects its tab; an `asset_type` search shows the older-kind chip); side-panel tests prove a kind change goes through classification and the PATCH carries name/amount/unit/condition only, the kind choices come from `/v1/taxonomy`, and an empty taxonomy leaves a usable control; the backend key-set tests now expect `kind` (`{}` for an empty household; the item's effective kind in the SG-136 baseline — recompute the baseline value from the fixture, never copy it from the failure). |
| **G2** | **No test deleted, none skipped**, no `it.skip` / `it.todo` / `.only`. |
| **G3** | **I58 — type only:** the type the side panel reads carries `kind: string`, and the casts go; no behaviour change (the `sg371` tests stay green). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-372-scratch/docker-config output/SG-372-scratch/logs output/SG-372-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-372-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-372/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-372-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-372-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-372/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-372-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-372-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G6 — The full gate, never skipped

First `make frontend-test` once **before** any edit and log it as `docs/worklogs/SG-372_before.log` (the failing set you start from — compare it with SG-371's list and name any difference). Then G3, then align. Then `eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (**the whole suite, 0 failed**) and `(cd backend && python -m pytest -q -m "not requires_native_libs")` (**0 failed**), then `*sg371*` and every old file changed here, **run twice**. Logs `docs/worklogs/SG-372_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only, never the full verbose run** (SG-352 committed 10,640 lines). `make backend-test` is not run (its image step builds a Docker image) — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — The before-set logged and compared with SG-371's list; every difference named.
- **A3** — G1: a table of every aligned test — file · test · what it proved before · what it asserts now · same property kept (yes, named) or retired (with the packet line). Pass example: *a category tab filters server-side — before: tab "Electronics & Gadgets" sends `asset_type=`; now: the same tab from `facets.kind` sends `kind=`; kept: yes, a tab filters on the server*. Stop example: the server-request assertion removed.
- **A4** — G2: none deleted, none skipped — `git diff` shows no removed `it(`/`test(` without a matching new one, and no `.skip`/`.todo`/`.only` added.
- **A5** — Gate green with exact counts: frontend suite 0 failed; the named files twice green.
- **A6** — Test files plus `ItemInspectorDrawer.tsx` and the type file it imports (G3, types only); no other product file, backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A7** — `PB-3` vacuity: a failure would look like a tab or filter assertion dropped, a collision test that no longer collides, a baseline value copied from the failure, a test deleted or skipped, a property moved nowhere, a behaviour change from G3, a red suite. Say which you checked.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files:** the old test files named in SG-371's list (frontend and backend), any old test file the before-run shows failing for the same cause (name it), `frontend/src/components/shell/ItemInspectorDrawer.tsx` and the type file it imports (G3, types only). Any other product file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, the before-run, G3, G1 file by file, G6. A stop leaves the rest `REMAINING`, named per test.

## Report

Destination: `docs/worklogs/SG-372_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; the before-set comparison; G3 with file and line; the G1 table; gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-372`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-372 | Report: docs/worklogs/SG-372_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
