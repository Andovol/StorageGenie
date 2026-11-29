# SG-351 — Polish B1: the pack editor as quiet rows, kind first when missing, every way a pack leaves in one place

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run, and **old tests that now fail are listed, not fixed** — SG-353 aligns them. **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once, do not report every value as missing.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**: frontend only; a fix that needs the backend is a STOP for that item (report it, do the rest).
**Restart: none.** No deploy; SG-353 gates it and a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.69.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** SG-350 (blind, Sol 6.2, `docs/worklogs/SG-350_report.md`). Its Q1 pick (two quiet rows, one Save, kind first) and Q5 pick (native input, app-words date beside it) are this slice; its Q2 missed option (the other gone reasons inside the pack editor) is G3; its partial-save risk is G1's failure rule; its Q6 finding on *None left* is G4.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27: *"Both approved."* (D48, D49 — finish stage C first). Findings: `docs/worklogs/SG-340_audit.md` (I39, I40), `SG-345_audit.md` (T12, T13).

**Screens:** the rendered capture at 375 and 1440 px that `lang/frontend.md` asks for is done by the shots slice after polish C (this lane's builders run no browser). Name the states below in your report so that slice can find them: item page with one pack editor open — (s1) item with a kind that has dates, (s2) item with no kind, (s3) counted pack, (s4) a save where one write failed.

## Why this exists

Hypotheses (`PB-1` — establish each from the code):

- **I39:** a pack's *Edit* embeds the old `ExpiryEntryForm` (`frontend/src/routes/AssetDetailPage.tsx:~604-612`): a *Manual expiry entry* card with *Date type*, *Save date*, *Clear expiry date*, then a separate amount block with its own Save (`:~613-660`) — two blocks, two Saves.
- **No kind:** for an item with no kind the editor still offers a date (`packExpiryContext`, `:~542-550`, `hasWindows` true when unclassified), which the server refuses (`backend/app/plugins/expiry_tracker.py:~862-870`, *Asset must be classified before manual expiry entry*).
- **T12:** per-pack *Used up* sends `used_up` for that pack (`:~957-967`); *Thrown away* / *Given away* exist only in More's *Use it up* section (`:~1498-1535`), which acts on the opened item (`asset.id`), not a chosen pack.
- **T13:** the date input shows the browser's order (`12/02/2026`) while rows say *2 Dec 2026* (`formatUseByDate`, `frontend/src/lib/labels.ts:~189`).
- **None left:** `noneLeft` treats an unknown count as zero (`:~1069-1071`, `(qtyValue ?? 0) <= 0`), so an uncounted pack can read *None left*.

Client helpers exist: `classifyAsset`, `enterManualExpiry`, `clearExpiryDate` (`frontend/src/api/client.ts:~278-325`), `markGone` (used `:~960`).

## Goals

| ID | Change |
|---|---|
| **G1** | **Quiet rows, one Save.** In `PackEditor` replace the embedded `ExpiryEntryForm` and the separate amount Save with rows in the page's style: a **date row** (native `type="date"` input, and beside it the draft in app words via `formatUseByDate`, e.g. *2 Dec 2026*, or *No date*), a quiet **Clear date** control when a date exists, a small **date-kind** choice (the old form's *Date type*) defaulting to what the old form defaulted to — say which — not given equal weight; an **amount row** (counted packs keep −1/+1, which act at once as today; every pack has quantity and unit fields). **One Save** writes only what changed, in order classify → date → amount, each with the `If-Match` its handler needs, fresh after an earlier write in the same Save changed the version (read `backend/app/api/v1/plugins.py` and the assets PATCH handler; state required / optional / ignored for each). **If a write fails:** what saved shows as saved, the unsaved draft stays in the fields, one plain message names what did not save (*Date saved; amount did not save — try again*), styled as a warning (not `text-success`), no raw server text; Save again sends only the unsaved part. Leave `frontend/src/components/ExpiryEntryForm.tsx` and `frontend/src/routes/ExpiryPage.tsx` unchanged. |
| **G2** | **Kind first when missing.** When the item has no kind, the editor's first row is a *Kind* select (active expiry categories by label, first option *Choose a kind*); the date row is disabled with the line *Choose a kind first* until a kind with dates is chosen; on Save the kind is classified before the date. A kind without dates hides the date row. The amount row never waits for a kind. |
| **G3** | **Every way a pack leaves, at the pack.** Inside the open editor, two secondary controls *Thrown away* and *Given away* mark **that pack** gone with that reason (same call as the row's *Used up*, `markGone(packId, …, reason)`). The notice names the reason (*Honey thrown away · Undo*); *Undo* restores that pack only, as today. **Remove More's *Use it up* section's three live buttons**; keep its *Put back* for an opened item that is already gone (`:~1500-1515`). |
| **G4** | **Unknown is not zero.** *None left* shows only when the count is known and ≤ 0; an unset count shows *No count yet* and never *None left*. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-351-scratch/docker-config output/SG-351-scratch/logs output/SG-351-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-351-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-351/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-351-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-351-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-351/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-351-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-351-scratch/build"` (SG-347 and SG-348 built from `frontend/` and wrote `frontend/output/` — that is a defect). `output/` itself and `output/dispatch` never touched. **No server is started.**

## G1–G4 — The change, tests first

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log names and first assertion to `docs/worklogs/SG-351_fail.log` and `SG-351_pass.log`. One new test file `frontend/src/routes/AssetDetailPage.sg351.test.tsx`, **fed the shapes the API really sends** (copy taxonomy, asset and item-packs shapes from `frontend/src/api/types.ts` and an existing `AssetDetailPage.sg27*.test.tsx` mock; SG-322 rule), asserting:

- **T-G1a:** a classified pack, date and amount changed, one Save → calls in order `POST …/expiry` then `PATCH /v1/assets/<pack id>`; both carry that pack's id; no `Manual expiry entry` text in the editor; the draft date shows as *2 Dec 2026* beside the input.
- **T-G1b:** only the amount changed → only the PATCH. Pass example: quantity 2→3 sends one PATCH. Stop example: an expiry POST is sent.
- **T-G1c:** the date saves, the PATCH fails → the warning names the amount, the amount draft stays, a second Save sends only the PATCH; no raw server text.
- **T-G2:** an unclassified pack → *Kind* select first, date input disabled with *Choose a kind first*; choose *Food & beverages*, set a date, Save → `POST …/classification` then `POST …/expiry`. A kind without dates → no date input.
- **T-G3:** *Thrown away* in pack B's editor → `markGone` for pack B with `thrown_away`, pack A untouched; notice reads *… thrown away · Undo*; More has no *Used up / Thrown away / Given away* buttons for a live item; a gone item still shows *Put back*.
- **T-G4:** quantity `null` on a counted unit → no *None left*; quantity `0` → *None left*.

One commit per goal or one for all, message `SG-351 G<n>: …`. **Do not edit old tests in this slice.**

## G5 — The full gate, never skipped; old failures listed, not fixed

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch (command above), `make frontend-test` (the whole suite), then `*sg351*` **twice**. Logs `docs/worklogs/SG-351_<step>.log`, exact counts. **For every old test that now fails: file, test name, first assertion, and one line — `expected: asserts the old behaviour (<which>)` or `unexpected: <why>`.** An unexpected failure is a defect of this slice: fix the product code, not the test. Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G4 done with file and line; every wrong premise named; the `If-Match` finding for each handler stated; the date-kind default named.
- **A3** — The new tests FAIL before, PASS after (twice); logs named.
- **A4** — Gate run with exact counts; every old failure listed with its expected/unexpected line; zero unexpected failures.
- **A5** — Frontend files only; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `ExpiryEntryForm.tsx`, `ExpiryPage.tsx`, `frontend/dist` untouched; **no `/tmp`**; no `frontend/output/`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like the old *Manual expiry entry* card still shown, two Saves, a date posted before classification, a date offered with no kind, a full re-send after a partial failure, a raw server message, a reason button acting on the opened item instead of the pack, *None left* on an unknown count, an old test edited. Say which you checked.
- **A7** — The four screen states (s1–s4) named with how a browser reaches each.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`. Old-test failures marked `expected` do not fail this slice.

## Scope ceiling

- **Frontend only:** `frontend/src/routes/AssetDetailPage.tsx`, CSS it already uses, new `AssetDetailPage.sg351.test.tsx`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`). More's Evidence, Details, Enrich, *Undo* styling and tap sizes outside the editor are SG-352's — not here.
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, tests, G1, G2, G3, G4, then the gate. A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-351_report.md`. The first line states the slice ID, model and effort read from the process arguments (if they are not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; the s1–s4 list; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-351`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-351 | Report: docs/worklogs/SG-351_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
