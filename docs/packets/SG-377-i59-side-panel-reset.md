# SG-377 — I59: the side panel keeps typed fields when the kind list lands late

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none — every old failure is `unexpected` unless it is a known one listed below.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. This slice changes no visible style.

**BASE REF: `origin/automation`** (it carries SG-371–SG-373). The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none** — frontend tests only. No live database read or write. **No migration. No backend file.**
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-12-05 session start: *"First: one slice for I59 (side panel resets typed fields when the kind list loads late)"*. Defect I59 is named in `docs/worklogs/SG-372_audit.md`.

## Why this exists

The side panel (`frontend/src/components/shell/ItemInspectorDrawer.tsx`) resets its editable fields from the stored record in one effect (`:~148-158`). That effect lists `expiryPlugin` (the `/v1/taxonomy` answer, `:~111`) in its dependencies only so it can decide whether the stored kind is a Pantry kind (`:~153`). So when the taxonomy answer lands **after** the user has started typing, the effect runs again and the typed name, amount, unit and condition are thrown away. SG-372's tests waited for the taxonomy before typing, which hid it.

Hypotheses (`PB-1` — establish each from the code): the reset effect `:~148-158`; `allPantryCategories` `:~115`; `currentEffectiveKind` and `isPantrySlug` `:~120-127`; the old tests that drive this panel: `frontend/src/components/shell/drawer.test.tsx`, `ItemInspectorDrawer.sg272.test.tsx`, `ItemInspectorDrawer.sg300.test.tsx`, `panel.sg307.test.tsx`, `frontend/src/routes/sg307r1-fixes.sg307r1.test.tsx`, `sg318-plain-words.sg318.test.tsx`, `frontend/src/sg324-p7.sg324.test.tsx`, `frontend/src/sg371-effective-kind.sg371.test.tsx`.

## Goals

| ID | Change |
|---|---|
| **G1** | **The record reset no longer depends on the taxonomy.** Name, amount, unit and condition are reset only when the record changes (`current.id`, `current.version` and the fields themselves) — never when `/v1/taxonomy` lands. **Suggested shape** (yours to improve, say if you do): split into two effects — (a) name/amount/unit/condition on the record keys only; (b) the kind choice on the record keys plus whether the effective kind is a Pantry kind (`isPantrySlug` / `currentEffectiveKind`). The kind choice is a select fed by the taxonomy, so it cannot have been changed before the taxonomy lands. Pass example: type *Oat milk* into the name, then the taxonomy lands → the name still reads *Oat milk* and the kind choice shows the stored Pantry kind. Stop example: any typed field going back to the stored value when the taxonomy lands. |
| **G2** | **Keep:** a different item selected without unmount still resets every field to that item's values (`id` change); a successful save (`version` change) still resets to the saved values; an item whose kind is a Pantry slug shows that kind selected once the taxonomy lands; an item with only an older free-typed kind still shows it as the current text with *Choose a kind*; the date-clear question and the classification call are unchanged (SG-371 G5). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-377-scratch/docker-config output/SG-377-scratch/logs output/SG-377-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-377-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-377/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-377-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-377-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-377/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-377-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-377-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G1–G2 — The change, test first

**Write the test first and run it (FAIL), then change the code and run it again (PASS)**; log names and first assertion to `docs/worklogs/SG-377_fail.log` and `SG-377_pass.log`. New `frontend/src/components/shell/sg377-late-taxonomy.sg377.test.tsx`, **fed the shapes the API really sends** — copy the asset, assertion and `/v1/taxonomy` response shapes from `frontend/src/sg371-effective-kind.sg371.test.tsx` (SG-322 rule). Hold the taxonomy answer back with a promise you resolve by hand, so the order is certain, never a timer:

- **T-1 (I59):** panel open on an item with `kind: "food_beverages"`, taxonomy **not yet answered** → type a new name, amount, unit and condition → resolve the taxonomy → every typed value is still in its field **and** the kind choice shows *Food & beverages*. Check all five; a test that checks only the name does not pass this goal (I49 rule: every half of a goal).
- **T-2 (keep):** with the taxonomy answered, re-render the panel with a different item (`id` change) → every field shows the new item's values.
- **T-3 (keep):** with the taxonomy answered, re-render with the same item at a higher `version` and a new `display_name` → the name field shows the new name.
- **T-4 (keep):** an item with `kind: "Hardware & Tools"` (older free text), taxonomy resolved late → the older text still shows as current with *Choose a kind*.

One commit, message `SG-377 G1: …`. **Do not edit old tests.** **No timer, `waitFor` loop or sleep is added to make T-1 pass** — if T-1 passes only by waiting, the product still races: say so, that is `FAIL`.

## G3 — The full gate, never skipped

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch, `make frontend-test` (the whole suite), `*sg377*` **twice**, then the eight old panel test files named above once more by name. Logs `docs/worklogs/SG-377_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** **For every old test that now fails: file, test name, first assertion, and one line why.** This packet removes no behaviour, so an old failure is a defect of this slice: fix the product code, not the test. No backend suite runs (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1 done with file and line; G2's keeps each pointed at the test that proves it; every wrong premise named.
- **A3** — T-1–T-4 FAIL/PASS as expected (T-1 FAIL before; T-2–T-4 may PASS before — say which), all PASS after, twice; logs named; the held-back promise quoted from the test.
- **A4** — The gate run with exact counts; zero old failures, or each one fixed in product code and named.
- **A5** — Files only within the ceiling; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; **no `/tmp`**; no `frontend/output/`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like a typed field reset when the taxonomy lands, a kind choice left empty after it lands, an item switch that keeps the old item's text, a save that does not show the saved name, an added wait in a test, an old test edited. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files:** `frontend/src/components/shell/ItemInspectorDrawer.tsx`; new `frontend/src/components/shell/sg377-late-taxonomy.sg377.test.tsx`; `docs/worklogs/SG-377*`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** G2's list; name/amount/unit/condition PATCH bodies exactly as today; the classification call and date-clear question (SG-371 G5); focus and Escape handling.
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no Docker build, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Expected ≈600 s (`UNVERIFIED — my estimate`: one effect, one new test file, one suite run). Order G0, test, G1, gate.

## Report

Destination: `docs/worklogs/SG-377_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-377`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-377 | Report: docs/worklogs/SG-377_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
