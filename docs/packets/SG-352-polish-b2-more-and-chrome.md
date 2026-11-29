# SG-352 — Polish B2: *More about this item* in plain words, no paid button, every control a phone can tap

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run, and **old tests that now fail are listed, not fixed** — SG-353 aligns them (with SG-351's). **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; otherwise it is `unexpected`** (SG-351 lost *Accept date* that way). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once, do not report every value as missing.

**BASE REF: `origin/automation`** (it carries SG-351). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**: frontend only; a fix that needs the backend is a STOP for that item (report it, do the rest).
**Restart: none.** No deploy; SG-353 gates it and a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.69.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** SG-350 (blind, Sol 6.2, `docs/worklogs/SG-350_report.md`): Q3 (styled picker, chosen names, then *Attach*; Details as plain statements), Q4 (Enrich off the item page this stage), Q6 (44 px, styled *Undo*, warning style with words, not colour alone).

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27: *"Both approved."* (D48, D49). Findings: `docs/worklogs/SG-340_audit.md` (I40, I41), `SG-345_audit.md` (T10, T11, A1), `SG-348_audit.md` (A7).

**Screens:** the rendered capture at 375 and 1440 px is done by the shots slice after polish C (this lane's builders run no browser). Name these states in your report with how a browser reaches each: (s5) More open on a live item with evidence and details, (s6) files chosen but not yet attached, (s7) the *Undo* notice after *Used up*, (s8) the carried "did not save" notice.

## Why this exists

Hypotheses (`PB-1` — establish each from the code, `frontend/src/routes/AssetDetailPage.tsx`; SG-351 moved lines, so find each by its landmark):

- **T11:** More's *Evidence* uses the raw `<input id="attach-input" type="file">` and a separate *Attach evidence* button, disabled until files are chosen.
- **I40:** *Details* is a six-column table (*Detail / Value / Source / State / Confidence / Evidence*), with `—` in empty cells.
- **A1 / Q4:** `<EnrichButton lastSpendUsd={null} …>` sits in More among everyday controls; `EnrichButton` turns `null` into `0` (`lastSpendUsd ?? 0`), so its client-side cap check can never refuse; a press POSTs `/v1/enrich/<id>`.
- **I41 / T10:** the pack notice's *Undo* has `padding: 0`, plain link look (16 px tall at 390); *Edit name and amount*, its *Save*, *Attach evidence*, the *History* and *More about this item* fold toggles are under 44 px at 390.
- **A7:** the carried "did not save" notice (`carriedNotice`) uses `text-success` (green) although it reports a failure.

## Goals

| ID | Change |
|---|---|
| **G0b** | **SG-351 regression — accept a proposed date.** Before SG-351, when a pack's active date assertion had `review_state === "proposed"`, the editor's Save read *Accept date* and sent that date unchanged with the assertion's token (`frontend/src/components/ExpiryEntryForm.tsx:~155`, `submit`); SG-351's `saveAll` sends only changed fields, so an unchanged proposed date can no longer be accepted (audit `docs/worklogs/SG-351_audit.md` A9). In `PackEditor`: when the active date is proposed, the date row says *Proposed date* beside the app-words date, Save reads *Accept date*, and Save sends the date (as shown, or as edited) even when unchanged, with the active assertion's id as token; a non-proposed unchanged date still sends nothing. The data path that makes it reachable: an AI import writes the date as `proposed` (`backend/app/plugins/expiry_tracker.py`, find the writer — name its `file:line`). |
| **G1** | **Attach in one clear control.** Replace the raw file input with a styled control in the page's style (a visible `<label>` button *Choose files* over a visually hidden but focusable `<input type="file" multiple accept="image/*,.pdf">`); once files are chosen, list their names, each with a *Remove* control, then an enabled *Attach* (primary). Nothing chosen → no disabled grey button, only *Choose files*. Upload stays the existing `attachMut`. |
| **G2** | **Details in plain words.** Replace the table with one short statement per detail: *Label: value*, and beneath it, muted, where it came from in words (`plainSourceLabel`), its state (`ProvenanceBadge`) and, only when present, confidence and the evidence count. **Empty values are left out, never shown as `—`.** The *Unit* / *Amount* merge rule stays as it is. |
| **G3** | **No paid button on the item page.** Remove the `EnrichButton` and `WebAlternates` use from this page and the `enrichMut` that serves it. **Keep the `EnrichButton` export and its own tests** (other code and tests import it) — say which importers you found. No other page changes. |
| **G4** | **Every control a phone can tap, *Undo* a real control.** At 390 every interactive element of the item page is ≥ 44 px tall (the pack notice's *Undo*, *Edit name and amount* and its *Save*, *Choose files*, *Remove*, *Attach*, the *History* and *More about this item* toggles, *Put back*, and any other you find — list each with its old and new height by `getBoundingClientRect` in a test, or by the CSS that sets it). *Undo* gets the page's secondary-button look (border, padding), not plain text. |
| **G5** | **A failure looks like a failure.** The carried "did not save" notice and any partial-save notice use a warning style — the existing amber *soon* role or `text-danger`, whichever `tokens.css` defines for both themes; say which and its contrast on the page background in light and dark (≥ 4.5:1, not rounded up) — with words that say what did not save. Success notices stay `text-success`. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-352-scratch/docker-config output/SG-352-scratch/logs output/SG-352-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-352-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-352/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-352-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-352-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-352/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-352-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-352-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G1–G5 — The change, tests first

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log names and first assertion to `docs/worklogs/SG-352_fail.log` and `SG-352_pass.log`. One new test file `frontend/src/routes/AssetDetailPage.sg352.test.tsx`, **fed the shapes the API really sends** (copy from `frontend/src/api/types.ts` and the mocks in `AssetDetailPage.sg351.test.tsx`; SG-322 rule), asserting:

- **T-G0b:** a pack whose active date is `proposed` → Save reads *Accept date*; pressing it unchanged sends `POST …/expiry` with that date and the assertion id as token. Pass example: one expiry POST. Stop example: no request. An `accepted` unchanged date → Save sends nothing.
- **T-G1:** More open → a control named *Choose files*; no button named *Attach evidence* or *Attach* before a file is chosen; after choosing two files both names show, *Remove* on one leaves one, *Attach* uploads exactly the remaining file.
- **T-G2:** no `table` inside More; a detail with a value renders *Label: value*; a detail with confidence `null` shows no confidence text and no `—`. Pass example: *Amount: 500 ml* with *You entered* beneath. Stop example: a cell reading `—`.
- **T-G3:** no element with text *Enrich* and no *costs up to* text on the item page; no request to `/v1/enrich/`.
- **T-G4:** *Undo* is a `button` with non-zero padding and a border class; each listed control declares `minHeight` ≥ 44 (inline style or class); name the controls checked.
- **T-G5:** the carried failure notice does not carry `text-success`; a success notice still does.

One commit per goal or one for all, message `SG-352 G<n>: …`. **Do not edit old tests in this slice.**

## G6 — The full gate, never skipped; old failures listed, not fixed

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch (command above), `make frontend-test` (the whole suite), then `*sg352*` **twice**. Logs `docs/worklogs/SG-352_<step>.log`, exact counts. **For every old test that now fails: file, test name, first assertion, and one line — `expected: asserts the old behaviour (<which>)` or `unexpected: <why>`** — and mark which already failed after SG-351 (its report lists them). An unexpected failure is a defect of this slice: fix the product code, not the test. Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G0b and G1–G5 done with file and line; every wrong premise named; `EnrichButton` importers named; the warning token and its two contrast ratios stated.
- **A3** — The new tests FAIL before, PASS after (twice); logs named.
- **A4** — Gate run with exact counts; every old failure listed with its expected/unexpected line and whether SG-351 already had it; zero unexpected failures.
- **A5** — Frontend files only; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; **no `/tmp`**; no `frontend/output/`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like an unchanged proposed date that Save does not send, the raw *Choose Files* still shown, a disabled grey button with nothing chosen, a `—` in Details, an *Enrich* button or `/v1/enrich/` call, a 16 px *Undo*, a green failure notice, an old test edited. Say which you checked.
- **A7** — The screen states s5–s8 named with how a browser reaches each.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`. Old-test failures marked `expected` do not fail this slice.

## Scope ceiling

- **Frontend only:** `frontend/src/routes/AssetDetailPage.tsx`, CSS it already uses (`frontend/src/theme/tokens.css` only if a warning class must be added from existing tokens — no new colour value), new `AssetDetailPage.sg352.test.tsx`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`). The pack editor (SG-351) is reopened for G0b only.
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, tests, G0b, G1, G2, G3, G4, G5, then the gate. A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-352_report.md`. The first line states the slice ID, model and effort read from the process arguments (if they are not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; the s5–s8 list; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-352`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-352 | Report: docs/worklogs/SG-352_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
