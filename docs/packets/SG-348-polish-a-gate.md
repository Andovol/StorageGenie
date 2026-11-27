# SG-348 — Polish A gate: align the 11 old tests, show the "did not save" notice on the item page, drop a test-only guard

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run and must end green.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**: frontend only; a fix that needs the backend is a STOP for that item (report it, do the rest).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.67.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27, D45 and *"Both approved."* (D48, D49 — finish stage C first). Builds on SG-347 (`docs/worklogs/SG-347_report.md`, audit `SG-347_audit.md`).

## Why this exists

SG-347 rebuilt the add-item flow and left three things (hypotheses, `PB-1`):

- **Eleven old tests** fail because they assert the old behaviour — listed with file, test name and first assertion in `docs/worklogs/SG-347_report.md` § "Old failures".
- **The notice is carried but not shown:** after a partial save, `CapturePage.tsx:~61-68` navigates to the item page with `location.state.notice` holding plain text (*Item added; its kind did not save — set it below* / *…its date did not save — set it below*), but `frontend/src/routes/AssetDetailPage.tsx` never reads navigation state.
- **A test-only guard in product code:** `frontend/src/components/AssetForm.tsx:~78` `if (typeof apiGet !== "function") return;` exists only so old module mocks without `apiGet` keep rendering.

## Goals

| ID | Change |
|---|---|
| **G1** | **Show the notice.** `AssetDetailPage.tsx` reads `location.state.notice` (a string) and shows it once, near the top of the item's details, as one plain line in the page's existing notice style (say which), with `role="status"`. It is not shown again after a reload or a later visit (clear the state with `navigate(…, { replace: true, state: null })` or equivalent — say which). The URL's `sg347_unsaved` query value is removed from the address the same way, or say why it must stay. |
| **G2** | **Remove the guard** at `AssetForm.tsx:~78`; fix each test module mock that lacked `apiGet` by adding it (returning a real-shaped taxonomy where the test renders the form). |
| **G3** | **Align the 11 old tests** to the new behaviour, one by one: the header *Add item* now navigates to `/capture`; *Add several from photos* on `/capture` opens the import dialog (move the import-dialog assertions there rather than deleting them — SG-198's household-id test still proves the dialog uses the shared household); the labels *Add another pack to it* / *Keep editing*; the first kind option *Choose a kind*; `onCreated(id, notice?)`; the capture page's one form-width container. **A test is changed only to state the new behaviour, never weakened:** each keeps the property it was proving (name it per test). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-348-scratch/docker-config output/SG-348-scratch/logs output/SG-348-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-348-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-348/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-348-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-348-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-348/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-348-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root** (SG-347 wrote `frontend/output/` once from the wrong directory); build with an absolute `--outDir "$PWD/output/SG-348-scratch/build"`. `output/` itself and `output/dispatch` never touched. **No server is started.**

## Tests first for G1

New file `frontend/src/sg348-notice.sg348.test.tsx`, fed real shapes (copy an existing `AssetDetailPage` test's mocks): rendering the item page with `state: { notice: "Item added; its date did not save — set it below" }` shows that text once in a `role="status"` element; rendering it without state shows no such element; after the first render the state is cleared (assert the router's location state is null, or the text is gone after a re-render — say which). FAIL before, PASS after; logs `docs/worklogs/SG-348_fail.log`, `SG-348_pass.log`.

## G4 — The full gate, never skipped

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (**the whole suite, 0 failed**), then `*sg347*`, `*sg348*` and every old file changed here, **run twice**. Logs `docs/worklogs/SG-348_<step>.log`, exact counts. Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1, G2 done with file and line; every wrong premise named.
- **A3** — The new test FAIL before, PASS after; logs named.
- **A4** — G3: a table of the 11 tests — file · test · what it proved before · what it asserts now · same property kept (yes, named). None deleted; none skipped.
- **A5** — Gate green with exact counts: frontend suite 0 failed; the named files twice green.
- **A6** — Frontend files only; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A7** — `PB-3` vacuity: a failure would look like the notice shown twice or after reload, the guard still present, an old test deleted or turned into `it.skip`, an import-dialog test that no longer opens the dialog anywhere, a red suite. Say which you checked.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Frontend only:** `frontend/src/routes/AssetDetailPage.tsx` (G1 only), `frontend/src/components/AssetForm.tsx` (G2 only), the 11 old test files named in SG-347's report, test files whose mocks lack `apiGet` (G2), new `*.sg348.test.tsx`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, the G1 test, G1, G2, G3, G4. A stop leaves the rest `REMAINING`, named per goal and per test.

## Report

Destination: `docs/worklogs/SG-348_report.md`. The first line states the slice ID, model and effort read from the process arguments (if they are not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the G3 table; gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-348`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-348 | Report: docs/worklogs/SG-348_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
