# SG-356 — Polish C: the catalog says each thing once, counts what it shows, shows whole names; the review card speaks plainly

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run, and **old tests that now fail are listed, not fixed** — SG-357 aligns them. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; otherwise it is `unexpected`.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**: frontend only; a fix that needs the backend is a STOP for that item (report it, do the rest).
**Restart: none.** No deploy; SG-357 gates it, shots and a rider follow.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.69.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** SG-355 (blind, Sol 6.2, `docs/worklogs/SG-355_report.md`; disposition in `docs/reviews/review-ledger.md`).

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27: *"Both approved."* (D48, D49 — finish stage C first). Findings: `docs/worklogs/SG-340_audit.md` (I37, I42), `SG-345_report.md` (T9), `SG-326_audit.md` (I8, I11, I12, I13).

**Screens:** captured at 375 and 1440 px by the shots slice SG-358 (this lane's builders run no browser). Name these states with how a browser reaches each: (s9) grid with same-name packs, (s10) List view, (s11) a long name at 390 three across, (s12) a pending review card, (s13) a duplicate review card, (s14) a blocked review card.

## Why this exists

Hypotheses (`PB-1` — establish each from the code):

- **I42:** `frontend/src/components/catalog/ProductCard.tsx:~238-240` renders the kind (`labelAssetType(item.category)`) under every card; `.sg-card-kind` already hides it under 640 px (`frontend/src/theme/tokens.css:~225-237`).
- **I37:** the title count is `titleCount={displayed.length}` (`frontend/src/routes/CatalogPage.tsx:~344`) — every loaded pack — while the grid renders `groupedItems` (`:~283`) and the List renders the ungrouped rows.
- **T9:** `.sg-card-name` is one line with ellipsis (`tokens.css:~204-211`, 13 px under 640 px); the table name cell is also one line, `maxWidth: 200` (`frontend/src/components/catalog/ProductGrid.tsx:~177-188`).
- **I8:** the review card lists every candidate field as an editable text input (`frontend/src/components/CandidateCard.tsx:~149-158`), including `asset_type` (*Kind of item*, value `unknown`) and `status` (`ACTIVE`).
- **I11:** under every field: *Confidence: … · Source: …* (`:~156`).
- **I12:** the page `<h1>` *Review workspace* (`frontend/src/routes/ReviewPage.tsx:~100`) sits above the card's `<h2>` *Check this item* (`CandidateCard.tsx:~123`).
- **I13:** the capture form's formats note is 11 px (`frontend/src/components/AssetForm.tsx:~366`); the review photo fallback is 11 px too (`CandidateCard.tsx:~164`).
- **Corners:** `borderRadius` 10 / 6 on the review card and the committed section (`CandidateCard.tsx:~121,126,155`, `ReviewPage.tsx:~100`) — the look is square.

## Goals

| ID | Change |
|---|---|
| **G1** | **The kind once, not under every card.** Remove the kind line from grid cards (`ProductCard`), at every width. Kinds stay in the filters and in the List's kind column. Leave the `.sg-card-kind` class unused or remove it — say which. |
| **G2** | **The count is what the view shows.** Grid: the number of cards rendered, *N things* (*1 thing*). List: the number of rows rendered, *N packs* (*1 pack*). Gone: the number of rows rendered, as today's word. The count follows search, filters and *Load more* from the same array the view renders. Pass example: 13 loaded packs in 10 cards → grid *10 things*, List *13 packs*. Stop example: *13 things* above 10 cards. |
| **G3** | **Whole names.** Grid card names wrap to **two lines**, then ellipsis (`-webkit-line-clamp: 2` or equivalent), at today's sizes (13 px floor kept); the List's name cell wraps likewise without widening the table. Card heights in one row stay aligned (say how). |
| **G4** | **The review card in plain words.** (a) The page shows **one heading**: *Check this item* while pending, *In your catalog* once committed; the card's own `<h2>` and *Review workspace* go. (b) **Hide** `asset_type` and `status` from *What we read* — they are system-owned; their raw values stay in `values` and in every decision payload unchanged (Accept, *It's another pack*, *It's the same pack*, the keyboard *a* path, edits). (c) Drop the *Confidence … · Source …* line under each field. (d) The blocked line reads *Finish checking this item in the Inbox first.* with the existing Inbox link. |
| **G5** | **Phone floor and square corners.** The formats note and the review photo fallback ≥ 13 px. At 390 these are ≥ 44 px tall: the review inputs, the duplicate choices, Accept / Hold / Reject, the List's row action, *Load more*. Every `borderRadius` on `CandidateCard.tsx` and the committed section of `ReviewPage.tsx` becomes `0`. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-356-scratch/docker-config output/SG-356-scratch/logs output/SG-356-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-356-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-356/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-356-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-356-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-356/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-356-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-356-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G1–G5 — The change, tests first

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log names and first assertion to `docs/worklogs/SG-356_fail.log` and `SG-356_pass.log`. One new test file `frontend/src/sg356-catalog-review.sg356.test.tsx`, **fed the shapes the API really sends** (copy from `frontend/src/api/types.ts` and existing `CatalogPage.sg272` / `CandidateCard.sg304` mocks; SG-322 rule), asserting:

- **T-G1:** a grid card shows its name and date but no *Food & beverages* text; the List still shows the kind.
- **T-G2:** 13 packs, three names twice and one name three times (10 cards) → grid title *10 things*; switch to List → *13 packs*.
- **T-G3:** the card name element's computed or inline style sets a two-line clamp (name the property asserted).
- **T-G4a:** a pending candidate → exactly one heading *Check this item* on the page; no *Review workspace*; a committed one → *In your catalog*, no *Check this item*.
- **T-G4b:** fields include `asset_type: "unknown"` and `status: "ACTIVE"` → neither label nor value is shown; Accept sends `fields` still holding `asset_type: "unknown"` and `status: "ACTIVE"`; *It's another pack* likewise. Pass example: payload equal to the candidate's fields. Stop example: `status` missing from the payload.
- **T-G4c:** no *Confidence:* text on the card; the blocked card reads *Finish checking this item in the Inbox first.*
- **T-G5:** the formats note's font size is 13 px; *Load more*, Accept and the duplicate choices declare `minHeight` ≥ 44; the card's `borderRadius` is 0.

One commit per goal or one for all, message `SG-356 G<n>: …`. **Do not edit old tests in this slice.**

## G6 — The full gate, never skipped; old failures listed, not fixed

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch (command above), `make frontend-test` (the whole suite), then `*sg356*` **twice**. Logs `docs/worklogs/SG-356_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only, never the full verbose run.** **For every old test that now fails: file, test name, first assertion, and one line — `expected: asserts the old behaviour (<which goal removed it>)` or `unexpected: <why>`.** An unexpected failure is a defect of this slice: fix the product code, not the test. Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G5 done with file and line; every wrong premise named; how card heights stay aligned.
- **A3** — The new tests FAIL before, PASS after (twice); logs named.
- **A4** — Gate run with exact counts; every old failure listed with its expected/unexpected line naming the goal; zero unexpected failures.
- **A5** — Frontend files only; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; **no `/tmp`**; no `frontend/output/`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like the kind still under a card, a count of packs above cards, a one-line name, two headings, `asset_type` or `status` shown or dropped from a payload, a *Confidence:* line, an 11 px note, a rounded corner, an old test edited. Say which you checked.
- **A7** — The screen states s9–s14 named with how a browser reaches each.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`. Old-test failures marked `expected` do not fail this slice.

## Scope ceiling

- **Frontend only:** `frontend/src/components/catalog/ProductCard.tsx`, `ProductGrid.tsx`, `frontend/src/routes/CatalogPage.tsx`, `frontend/src/components/shell/AppShell.tsx` (the count line only), `frontend/src/theme/tokens.css` (the card-name and card-kind rules only), `frontend/src/components/CandidateCard.tsx`, `frontend/src/routes/ReviewPage.tsx`, `frontend/src/components/AssetForm.tsx` (the formats note only), new `*.sg356.test.tsx`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, tests, G1, G2, G3, G4, G5, then the gate. A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-356_report.md`. The first line states the slice ID, model and effort read from the process arguments (if they are not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; the s9–s14 list; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-356`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-356 | Report: docs/worklogs/SG-356_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
