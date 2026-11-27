# SG-347 — Polish A: one *Add item* that makes any item, with its kind and its date, in one step

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run, and **old tests that now fail are listed, not fixed** — SG-348 aligns them.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**: this slice is frontend only; a fix that needs the backend is a STOP for that item (report it, do the rest).
**Restart: none.** No deploy; SG-348 gates it and a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.67.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** SG-346 (blind, Sol 6.2) picked the same shape for Q1–Q3; its additions are G1's link placement, G3's validation, one key per draft and the `If-Match` check, and G5 (`docs/worklogs/SG-346_report.md`).

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27: *"You don't need me to review this, you can review these yourself."* (D45) and *"Both approved."* (D48, D49 — finish stage C first). Findings from the mock trial: `docs/worklogs/SG-345_audit.md`.

## Why this exists

The mock shelf trial (SG-345) found that adding an item by hand is broken or confusing. Hypotheses (`PB-1` — establish each from the code):

- **T6:** a date typed on a newly added item never saves — the server answers *Asset must be classified before manual expiry entry* (`backend/app/plugins/expiry_tracker.py:~865`), and the add form never classifies (`frontend/src/components/AssetForm.tsx:~121-150` posts only `/v1/assets`).
- **T7:** the header *Add item* opens the photo-only bulk import dialog (`frontend/src/components/shell/AppHeader.tsx:~83-106` → `AssetImportModal`), while a photo-less item needs the separate `/capture` form (`frontend/src/routes/CapturePage.tsx`). The legacy nav on non-catalog pages does the same (`frontend/src/App.tsx`, SG-334).
- **T8:** the form's *Kind of item* lists `equipment / product / component / …` (`AssetForm.tsx:~173-183`, the core `asset_type`), not the kinds the catalog shows (*Food & beverages*, …), which are the expiry tracker's categories, served by the taxonomy query (`frontend/src/hooks/useAssets.ts:~81`, used at `routes/AssetDetailPage.tsx:~538-540`).
- **A1:** the *Add an item* heading sits at the page's left while the form is centred (`CapturePage.tsx`, `PageContainer variant="form"`; image `docs/worklogs/SG-345_shots/01-add-form-filled.png`).
- **T5 / T10 (header):** at 390 px the header *Add item* is an icon with no visible label, 28 px tall.

The client helpers already exist: `classifyAsset` and `enterManualExpiry` (`frontend/src/api/client.ts:~278-325`).

## Goals

| ID | Change |
|---|---|
| **G1** | **One way in.** The header *Add item* (catalog header and the legacy nav on every other page) **goes to `/capture`** instead of opening the import dialog. At 390 px it shows the word *Add item* (not only the icon) and is at least 44 px tall. The bulk photo import stays reachable from `/capture` as a visible secondary link **between the heading and the form** (so it is in view on a phone without scrolling), *Add several from photos*, opening the existing `AssetImportModal` unchanged. The manual add never calls the import run path. |
| **G2** | **The kind people see.** The form's *Kind of item* select lists the active expiry-tracker categories by their labels (from the taxonomy query), first option *Choose a kind*, and **no longer shows** the core `asset_type` list; the form **keeps sending `asset_type: "unknown"`** as it does today (no mapping, no schema change). Choosing nothing is allowed. |
| **G3** | **The date in the same step.** When the chosen kind has dates (the category's `has_expiry` or the field the taxonomy exposes for it — say which), a *Use by* date field appears (optional). **Validate before creating:** a date without a kind that has dates is refused on the form with a plain message, and nothing is created. On *Add to catalog*: create the item (as today, photos included), then classify it with the chosen kind, then save the date — in that order, the date only if given; a blank date is never sent as a clear. **One `Idempotency-Key` per form draft** (made once, reused on every retry of the create), so a retry never makes a second item. If a later call fails, the item still exists: go to its page and show one plain message there naming what did not save — *Item added; its kind (or date) did not save — set it below* — with no raw server text. **Before writing G3, read the two route handlers (`backend/app/api/v1/plugins.py:~130` and `:~184`) and say whether `If-Match` is required, optional or ignored; send what they need, fresh after the classify call if the version changed.** |
| **G4** | **Layout.** The *Add an item* heading lines up with the form's left edge at 1280 and 390. |
| **G5** | **The same-name offer is a decision at the button.** When a same-name item is found (SG-304), focus moves to the offer, the draft is kept, its choices read *Add another pack to it*, *Open it* and *Keep editing* (say which existing labels map to which), and pressing *Add to catalog* again while the offer is open does not repeat the lookup. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-347-scratch/docker-config output/SG-347-scratch/logs output/SG-347-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-347-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-347/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-347-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-347-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-347/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-347-scratch/`** — logs, captures, the build. **Never `/tmp`, for anything.** Run every command from the repository root; build with an absolute `--outDir "$PWD/output/SG-347-scratch/build"`. `output/` itself and `output/dispatch` never touched. **No server is started.**

## G1–G5 — The change, tests first

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log names and first assertion to `docs/worklogs/SG-347_fail.log` and `SG-347_pass.log`. One new test file `frontend/src/sg347-add-flow.sg347.test.tsx`, **fed the shapes the API really sends** (copy a real taxonomy response shape from `frontend/src/api/types.ts:~383` and an existing test that mocks it; SG-322 rule), asserting:

- **T-G1:** the header link named *Add item* navigates to `/capture` (no import dialog opens); on `/capture`, *Add several from photos* opens the import dialog.
- **T-G2:** the *Kind of item* select's options are *Choose a kind* plus the active category labels; none of `equipment`, `product`, `component`, `consumable`, `container`, `document`, `collection` is an option.
- **T-G3a:** name *Honey*, kind *Food & beverages*, date set → the calls are, in order, `POST /v1/assets`, `POST …/classification` with `{"category":"food_beverages"}`, `POST …/expiry` with that date; then navigation to the item page.
- **T-G3b:** a kind without dates shows no date field; no kind → only `POST /v1/assets`.
- **T-G3c:** the classification call fails → the item page is shown with one plain message, and the raw server text does not appear.
- **T-G3d:** a date with no kind → no call is made and a plain message shows; a create that fails once and is retried sends the same `Idempotency-Key` both times.
- **T-G5:** a same-name match moves focus to the offer; a second press of *Add to catalog* makes no second lookup.

One commit per goal or one for all, message `SG-347 G<n>: …`. **Do not edit old tests in this slice.**

## G6 — The full gate, never skipped; old failures listed, not fixed

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (the whole suite), then `*sg347*` **twice**. Logs `docs/worklogs/SG-347_<step>.log`, exact counts. **For every old test that now fails: file, test name, first assertion, and one line — `expected: asserts the old behaviour (<which>)` or `unexpected: <why>`.** An unexpected failure (a behaviour this packet did not ask to change) is a defect of this slice: fix the product code, not the test. Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G5 done with file and line; every wrong premise named; the `If-Match` finding for both handlers stated.
- **A3** — The new tests FAIL before, PASS after (twice); logs named.
- **A4** — Gate run with exact counts; every old failure listed with its expected/unexpected line; zero unexpected failures.
- **A5** — Frontend files only; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like the header still opening the import dialog, `equipment` still an option, a date posted before classification, a date posted with no kind, a second item made by a retry, a raw server message shown, a repeated lookup, an old test edited. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`. Old-test failures marked `expected` do not fail this slice.

## Scope ceiling

- **Frontend only:** `frontend/src/components/AssetForm.tsx`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/components/shell/AppHeader.tsx`, `frontend/src/App.tsx` (the legacy nav's *Add item* only), CSS they already use, new `*.sg347.test.tsx`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, tests, G1, G2, G3, G4, G5, then the gate. A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-347_report.md`. The first line states the slice ID, model and effort read from the process arguments (if they are not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-347`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-347 | Report: docs/worklogs/SG-347_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
