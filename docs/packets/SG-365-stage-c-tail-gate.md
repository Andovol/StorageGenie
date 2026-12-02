# SG-365 — Stage C tail gate: align the old item-page tests to SG-364, finish I49 and the List cue, suite green

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run and must end green. **`lang/frontend.md` binds** for the two small product fixes (G3, G4); no `DESIGN.md` — values are `frontend/src/theme/tokens.css`.

**BASE REF: `origin/automation`** (it carries SG-364). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**. Product code changes **only** for G3 and G4 below; any other failure that needs product code is a STOP for that test (report it, do the rest).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-12-02: *"the tail slice for I44–I51 …, its gate slice and a rider"*. Builds on SG-364 (`docs/worklogs/SG-364_report.md`, audit `docs/worklogs/SG-364_audit.md`, findings I49, I54, I55).

## Why this exists

Hypotheses (`PB-1`):

- **The old failures — 4 by SG-364's count** — are listed in `docs/worklogs/SG-364_report.md` § "Old failures": three assert the removed *Use it up* heading/region (`AssetDetailPage.sg272.test.tsx` ×2, `AssetDetailPage.sg351.test.tsx`), one asserts per-line *You entered* (`AssetDetailPage.sg352.test.tsx`).
- **I49 remainder:** under each *Details* line, `ProvenanceBadge` (`frontend/src/components/ProvenanceBadge.tsx:~2`, `accepted: "Kept"`) still prints *Kept* for user-entered, accepted facts (`frontend/src/routes/AssetDetailPage.tsx:~1827`). The goal was that a user-entered, kept line says nothing about its source or state.
- **I54:** the List's *Swipe for more* cue measures overflow once at mount and on scroll/resize (`frontend/src/components/catalog/ProductGrid.tsx:~127-143`, effect deps `[]`), not when the rows change.
- **I55:** SG-364's new test file is named `frontend/src/sg363-stage-c-tail.sg363.test.tsx` (an old ID left by the packet).

## Goals

| ID | Change |
|---|---|
| **G1** | **Align every listed old test** to the new behaviour, one by one, **never weakened**: each keeps the property it was proving (name it per test). The *Use it up* tests now find the gone and *Put back* controls without the removed region name and still prove what they proved (three reasons at the pack, *Used up* marks it gone, *Put back* on a gone item, no raw state name). The *You entered* test now proves a user line shows no source word and a non-user line keeps one. |
| **G2** | **No test deleted, none skipped**, no `it.skip` / `it.todo` / `.only`. |
| **G3** | **I49 remainder — product:** on *Details*, a line whose `source_type` is `user` **and** `review_state` is `accepted` shows no badge; every other state (proposed, superseded, rejected, any non-user source) keeps its badge unchanged. Test first (FAIL then PASS) in the renamed file (G5). Pass example: three user/accepted lines → no *Kept* text. Stop example: a proposed line losing its badge. |
| **G4** | **I54 — product:** the cue re-measures when the rendered rows change (add the rows, or their count, to the effect's dependencies, or use a `ResizeObserver` on the table — say which). Test: render with a narrow region, then re-render with wider rows (stub `scrollWidth`) → the cue appears without a scroll or resize event. |
| **G5** | **I55:** `git mv frontend/src/sg363-stage-c-tail.sg363.test.tsx frontend/src/sg364-stage-c-tail.sg364.test.tsx`; contents unchanged except new G3/G4 tests. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-365-scratch/docker-config output/SG-365-scratch/logs output/SG-365-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-365-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-365/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-365-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-365-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-365/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-365-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-365-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G6 — The full gate, never skipped

First `make frontend-test` once **before** any edit and log it as `docs/worklogs/SG-365_before.log` (the failing set you start from — compare it with SG-364's list and name any difference). Then G5, G3 and G4 tests first (FAIL logged to `docs/worklogs/SG-365_fail.log`), the two fixes (PASS, `SG-365_pass.log`), then align. Then `eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (**the whole suite, 0 failed**), then `*sg364*` and every old file changed here, **run twice**. Logs `docs/worklogs/SG-365_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only, never the full verbose run** (SG-352 committed 10,640 lines). Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — The before-set logged and compared with SG-364's list; every difference named.
- **A3** — G1: a table of every aligned test — file · test · what it proved before · what it asserts now · same property kept (yes, named) or retired (with the packet line). Pass example: *gone item — before: region "Use it up" + Put back; now: Put back found by its button name; kept: yes, Put back on a gone item*. Stop example: the Put back assertion removed.
- **A4** — G2: none deleted, none skipped — `git diff` shows no removed `it(`/`test(` without a matching new one, and no `.skip`/`.todo`/`.only` added.
- **A5** — Gate green with exact counts: frontend suite 0 failed; the named files twice green.
- **A6** — Test files plus exactly `AssetDetailPage.tsx` (G3) and `ProductGrid.tsx` (G4) as product files; no other product file, backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A7** — `PB-3` vacuity: a failure would look like a reason or *Put back* assertion dropped, a test deleted or skipped, a property moved nowhere, *Kept* still under user lines, a proposed line without its badge, a cue that needs a scroll to appear, a red suite. Say which you checked.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files:** the old test files named in SG-364's list, any old test file the before-run shows failing for the same cause (name it), the renamed test file, `frontend/src/routes/AssetDetailPage.tsx` (the Details badge only), `frontend/src/components/catalog/ProductGrid.tsx` (the cue effect only). Any other product file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, the before-run, G5, G3, G4, G1 file by file, G6. A stop leaves the rest `REMAINING`, named per test.

## Report

Destination: `docs/worklogs/SG-365_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; the before-set comparison; G3–G5 with file and line; the G1 table; gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-365`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-365 | Report: docs/worklogs/SG-365_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
