# SG-357 — Polish C gate: align the old catalog and review tests to SG-356, suite green

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run and must end green.

**BASE REF: `origin/automation`** (it carries SG-356). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**, **no product change**: tests only; a failure that needs product code is a STOP for that test (report it, do the rest).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.69.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27, *"Both approved."* (D48, D49 — finish stage C first). Builds on SG-356 (`docs/worklogs/SG-356_report.md`, audit `SG-356_audit.md`).

## Why this exists

SG-356 changed the catalog and the review card and left old tests asserting the old screens (hypotheses, `PB-1`):

- **The old failures — 14 by SG-356's count** — are listed with file, test name, first assertion and the goal that removed the behaviour in `docs/worklogs/SG-356_report.md` § "Old failures".
- **What changed:** grid cards carry no kind line (`product-kind` gone from cards; kinds stay in filters and the List); the title counts cards in the grid (*things*), rows in the List (*packs*), rows in Gone; grid names wrap to two lines; the review page has one heading (*Check this item* pending, *In your catalog* committed; *Review workspace* and the card's `<h2>` gone); *Kind of item* and *Status* are not shown on the review card but stay in every decision payload; no *Confidence … · Source …* line; the blocked line reads *Finish checking this item in the Inbox first.*; 13 px floor, 44 px controls, square corners.

## Goals

| ID | Change |
|---|---|
| **G1** | **Align every listed old test** to the new behaviour, one by one. A test is changed only to state the new behaviour, **never weakened**: each keeps the property it was proving (name it per test) — for example a kind-on-card test now proves the kind is reachable where it lives (the filter or the List column) and absent from the card; *every field key has a plain label* still proves no raw key shows, for the fields still shown; the blocked tests still prove the Inbox link and that the reason shows once. A test whose property no longer exists (a *Confidence* line) states its absence, or is named as retired with the SG-356 packet line that removed it. |
| **G2** | **No test deleted, none skipped**, no `it.skip` / `it.todo` / `.only`. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-357-scratch/docker-config output/SG-357-scratch/logs output/SG-357-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-357-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-357/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-357-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-357-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-357/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-357-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-357-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G3 — The full gate, never skipped

First `make frontend-test` once **before** any edit and log it as `docs/worklogs/SG-357_before.log` (the failing set you start from — compare it with SG-356's list and name any difference). Then align. Then `eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (**the whole suite, 0 failed**), then `*sg356*` and every old file changed here, **run twice**. Logs `docs/worklogs/SG-357_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only, never the full verbose run** (SG-352 committed 10,640 lines). Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — The before-set logged and compared with SG-356's list; every difference named.
- **A3** — G1: a table of every aligned test — file · test · what it proved before · what it asserts now · same property kept (yes, named) or retired (with the packet line). Pass example: *blocked zero dedup — before: old sentence + Inbox link; now: new sentence + the same Inbox link; kept: yes, the link*. Stop example: the Inbox-link assertion removed.
- **A4** — G2: none deleted, none skipped — `git diff` shows no removed `it(`/`test(` without a matching new one, and no `.skip`/`.todo`/`.only` added.
- **A5** — Gate green with exact counts: frontend suite 0 failed; the named files twice green.
- **A6** — Test files only (`frontend/src/**/*.test.tsx`); no product file, backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A7** — `PB-3` vacuity: a failure would look like a token or reason assertion dropped, a test deleted or skipped, a property moved nowhere, a red suite. Say which you checked.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Test files only:** the old test files named in SG-356's list, and any old test file the before-run shows failing for the same cause (name it). Any product file is a STOP for that test — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, the before-run, G1 file by file, G3. A stop leaves the rest `REMAINING`, named per test.

## Report

Destination: `docs/worklogs/SG-357_report.md`. The first line states the slice ID, model and effort read from the process arguments (if they are not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; the before-set comparison; the G1 table; gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-357`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-357 | Report: docs/worklogs/SG-357_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
