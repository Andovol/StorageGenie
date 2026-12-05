# SG-381 — I61 + I67: Details show the item's real kind; an old saved search shows its kind once

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none — every old failure is `unexpected` unless it is a known one listed below.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. This slice changes no visible style.

**BASE REF: `origin/automation`** (it carries SG-371–SG-380). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none** — frontend tests only. No live database read or write. **No migration. No backend file.**
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3) and D50's approved promise (owner 2026-12-02, *"D50 - as recommended."*): *"The catalog's kind tabs, counts and List and the item page use the Pantry kind where one was saved, else the older field, else Uncategorized. The Pantry kind wins a conflict"*. Defect I61 is named in `docs/worklogs/SG-379_audit.md` (shots 09–12 of `docs/worklogs/SG-379_shots/`); I67 in `docs/worklogs/SG-380_audit.md` (shots 05–06 of `docs/worklogs/SG-380_shots/`). SG-371 G3 promised *one* removable chip.

## Why this exists

On the item page of a hand-added food item, the header and *Kind of item* read *Food & beverages* (SG-371 G4), but *More about this item* → *Details* reads *Kind of item: Uncategorized*. Details lists the stored statements (`visibleDetailAssertions`, `frontend/src/routes/AssetDetailPage.tsx:~446-460`); the core `asset_type` statement (value `unknown`) is labelled *Kind of item* (`plainFieldLabel`, `:~340`) and its value read through `labelAssetType` (`plainDetailValue`, `:~375`, `:~396`) — so the older field shows, not the effective kind. SG-371 G4 fixed the line above and the Shelf life repeat check (`:~444-455`, `:~1253-1283`), not this one.

Hypotheses (`PB-1` — establish each from the code): `plainFieldLabel` `:~340`; `plainDetailValue` `:~371-408`; `visibleDetailAssertions` `:~446-460` and its caller near `:~1253`; the Details render near `:~1500-1540`; old tests on Details: `grep -rlE 'visibleDetailAssertions|Details' frontend/src --include=*.test.tsx` — name them.

**I67:** reopening an old saved search keyed on `asset_type` shows *Older kind: Uncategorized* **three times**: in the toolbar's saved-search labels (`frontend/src/components/shell/CatalogToolbar.tsx:~143`), in the active-filter list beside *Clear all* (`frontend/src/routes/CatalogPage.tsx:~305`), and as the content chip with *Remove* (`CatalogPage.tsx:~393`). SG-371 G3 asked for one removable chip.

## Goals

| ID | Change |
|---|---|
| **G1** | **Details show one *Kind of item*, the effective kind.** Wherever Details would show a *Kind of item* line, it reads `labelAssetType(detail.kind)` (the same value as the *Kind of item* line above, `Uncategorized` for `unknown`) — exactly one such line, never two, never the older `asset_type` value when a Pantry kind is saved. Where no statement exists for the kind, add none. Pass example: `asset_type: "unknown"`, `kind: "food_beverages"`, statements for `asset_type` = `unknown` and a classification `food_beverages` → Details has one line *Kind of item: Food & beverages*. Stop example: any *Uncategorized* in Details for that item, or two *Kind of item* lines. |
| **G3** | **I67 — one *Older kind* chip.** With an old `asset_type` search reopened, the text *Older kind: <label>* appears exactly once on the page, as one removable chip; removing it (or choosing a tab) drops the filter, as today. Keep the content chip with *Remove* (`CatalogPage.tsx:~393`) and drop the other two copies; if *Clear all* would then have nothing else to clear, it may hide. Pass example: reopen *Old uncategorized* → one *Older kind: Uncategorized*; *Remove* → the list request has no `asset_type`. Stop example: two or more copies. |
| **G2** | **Keep:** an item with only an older free-typed kind (`kind: "Hardware & Tools"`) shows *Kind of item: Hardware & Tools*; a never-classified item shows *Uncategorized*; the Shelf life repeat rule (SG-371 G4) still drops a repeating Shelf life; superseded rows stay out (SG-324 P3); Amount + Unit one row; every other Details line unchanged; History unchanged. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-381-scratch/docker-config output/SG-381-scratch/logs output/SG-381-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-381-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-381/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-381-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-381-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-381/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-381-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-381-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G1–G2 — The change, test first

**Write the test first and run it (FAIL), then change the code and run it again (PASS)**; log names and first assertion to `docs/worklogs/SG-381_fail.log` and `SG-381_pass.log`. New `frontend/src/routes/sg381-details-kind.sg381.test.tsx`, **fed the shapes the API really sends** — copy the asset and assertion shapes from `frontend/src/sg371-effective-kind.sg371.test.tsx` (its T-G4) and the classification statement shape from `backend/tests/test_sg369_effective_kind.py` (SG-322 rule):

- **T-1 (I61):** the pass example above, rendered through the item page with *More about this item* open → exactly one *Kind of item* in Details reading *Food & beverages*; no *Uncategorized* anywhere on the page.
- **T-2 (keep):** older free text `kind: "Hardware & Tools"` → Details *Kind of item: Hardware & Tools*.
- **T-3 (keep):** never classified (`kind: "unknown"`, `asset_type` statement `unknown`) → Details *Kind of item: Uncategorized*.
- **T-4 (keep):** a Shelf life statement equal to the effective kind is still dropped.
- **T-5 (I67):** catalog with a saved search `query: {asset_type: "unknown"}` reopened → `getAllByText(/Older kind: Uncategorized/)` has length 1; *Remove* → the next list request has no `asset_type`. Copy the saved-search shapes from the SG-371 test's T-G3.

One commit, message `SG-381 G1: …`. **Do not edit old tests.**

## G3 — The full gate, never skipped

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (the whole suite), `*sg381*` **twice**, then the old Details test files you named once more by name. Logs `docs/worklogs/SG-381_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** **For every old test that now fails: file, test name, first assertion, and one line why.** This packet removes no behaviour, so an old failure is a defect of this slice: fix the product code, not the test. No backend suite runs (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1 done with file and line; G2's keeps each pointed at the test that proves it; every wrong premise named.
- **A3** — T-1–T-5 FAIL/PASS as expected (T-1 and T-5 FAIL before; T-2–T-4 may PASS before — say which), all PASS after, twice; logs named.
- **A4** — The gate run with exact counts; zero old failures, or each one fixed in product code and named.
- **A5** — Files only within the ceiling; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; **no `/tmp`**; no `frontend/output/`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like *Uncategorized* in Details beside a food kind, two *Kind of item* lines, an older free-typed kind hidden, a never-classified item with no kind line, a repeating Shelf life shown, a superseded row shown, two or more *Older kind* chips, a chip whose removal keeps the filter, an old test edited. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files:** `frontend/src/routes/AssetDetailPage.tsx` (Details only); `frontend/src/routes/CatalogPage.tsx` and `frontend/src/components/shell/CatalogToolbar.tsx` (the *Older kind* copies only); new `frontend/src/routes/sg381-details-kind.sg381.test.tsx`; `docs/worklogs/SG-381*`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** G2's list; the header, *Kind of item* line, packs, editors, *Shelf life* control and History exactly as today; saved searches with `kind` and the save/reopen/delete flow exactly as today (SG-371 G3).
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no Docker build, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Expected ≈600 s (`UNVERIFIED — my estimate`: SG-377 took 290 s for a change of the same size). Order G0, test, G1, gate.

## Report

Destination: `docs/worklogs/SG-381_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-381`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-381 | Report: docs/worklogs/SG-381_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
