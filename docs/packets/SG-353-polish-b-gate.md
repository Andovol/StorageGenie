# SG-353 — Polish B gate: align the old item-page tests to the new pack editor and *More*, suite green

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run and must end green.

**BASE REF: `origin/automation`** (it carries SG-351 and SG-352). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**, **no product change**: tests only; a failure that needs product code is a STOP for that test (report it, do the rest).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.69.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27, *"Both approved."* (D48, D49 — finish stage C first). Builds on SG-351 and SG-352 (`docs/worklogs/SG-351_report.md`, `SG-352_report.md`, audits `SG-351_audit.md`, `SG-352_audit.md`).

## Why this exists

SG-351 and SG-352 rebuilt the item page's pack editor and *More about this item* and left old tests asserting the old page (hypotheses, `PB-1`):

- **The old failures — 17 by SG-352's count** — are listed with file, test name and first assertion in `docs/worklogs/SG-351_report.md` § "Old failures" and `SG-352_report.md`'s matching list. Two of SG-351's (*Accept date*) pass again after SG-352 G0b; SG-352's list is the current one.
- **What changed:** one editor per pack with a date row (native input + app-words date + *Date type*), an amount row, **one Save** (classify → date → amount, only what changed; a proposed date is sent on *Accept date*), a quiet *Clear date* that empties the draft for Save; *Kind* first on an item with no kind; *Thrown away* / *Given away* inside the editor for that pack; no live *Use it up* buttons in More (*Put back* stays for a gone item); a styled *Choose files* → names → *Attach*; Details as statements; no *Enrich* on the item page (`EnrichButton` still exported and tested on its own); 44 px controls; a warning style for failures.

## Goals

| ID | Change |
|---|---|
| **G1** | **Align every listed old test** to the new behaviour, one by one. A test is changed only to state the new behaviour, **never weakened**: each keeps the property it was proving (name it per test) — e.g. *Clear writes null* now clears the draft and Saves, and still asserts `clearExpiryDate` with the active token; *three reasons* now finds the reasons in the pack editor and still asserts each sends its reason for that pack; *documents row shows Valid until* still asserts `valid_until` is the default for documents. A test whose property no longer exists on this page (an Enrich press from the item page) moves its assertion to where the property now lives, or is named as retired with the line from SG-352's packet that removed it. |
| **G2** | **No test deleted, none skipped**, no `it.skip` / `it.todo` / `.only`. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-353-scratch/docker-config output/SG-353-scratch/logs output/SG-353-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-353-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-353/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-353-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-353-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-353/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-353-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-353-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G3 — The full gate, never skipped

First `make frontend-test` once **before** any edit and log it as `docs/worklogs/SG-353_before.log` (the failing set you start from — compare it with the two reports' lists and name any difference). Then align. Then `eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (**the whole suite, 0 failed**), then `*sg351*`, `*sg352*` and every old file changed here, **run twice**. Logs `docs/worklogs/SG-353_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only, never the full verbose run** (SG-352 committed 10,640 lines). Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — The before-set logged and compared with both reports' lists; every difference named.
- **A3** — G1: a table of every aligned test — file · test · what it proved before · what it asserts now · same property kept (yes, named) or retired (with the packet line). Pass example: *Clear writes null — before: immediate clear call with token; now: Clear date + Save sends `clearExpiryDate` with token; kept: yes, the token*. Stop example: an assertion on the token removed.
- **A4** — G2: none deleted, none skipped — `git diff` shows no removed `it(`/`test(` without a matching new one, and no `.skip`/`.todo`/`.only` added.
- **A5** — Gate green with exact counts: frontend suite 0 failed; the named files twice green.
- **A6** — Test files only (`frontend/src/**/*.test.tsx`); no product file, backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A7** — `PB-3` vacuity: a failure would look like a token or reason assertion dropped, a test deleted or skipped, a property moved nowhere, a red suite. Say which you checked.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Test files only:** the old test files named in the two reports' lists, and any old test file the before-run shows failing for the same cause (name it). Any product file is a STOP for that test — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, the before-run, G1 file by file, G3. A stop leaves the rest `REMAINING`, named per test.

## Report

Destination: `docs/worklogs/SG-353_report.md`. The first line states the slice ID, model and effort read from the process arguments (if they are not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; the before-set comparison; the G1 table; gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-353`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-353 | Report: docs/worklogs/SG-353_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
