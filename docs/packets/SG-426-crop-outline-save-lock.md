# SG-426 — The crop outline sits on the photo it crops, its handles sit on its corners, and the editor's fields lock while a save runs

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite is this slice's gate, named here explicitly (`CO-30`). **No behaviour is removed, so no old test is expected to fail.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; routes `/wardrobe/add` and `/wardrobe/:id/edit`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice**: the geometry is proved in a real browser at the next shots slice; here by component tests on structure and style.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Slices: W-d); defects I121, I121b and I115 (`docs/worklogs/SG-425_audit.md`, `STATE.md`). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

SG-425 measured the crop outline 25.87 px below the photo at 375 px, over *Use whole photo*; in the editor a stored crop `y 0.1625, h 0.675` was drawn at `0.1833, 0.7617`. Premises — confirm each, name any that is false:
- In `frontend/src/components/wardrobe/CropBox.tsx` the `position: relative` wrapper (`data-testid="sg409-cropbox"`) holds the `<img>`, the outline **and** the button row, so the outline's percentages are of photo + buttons, while `toFraction` measures the `<img>` alone.
- All four corner handles carry `translate(-50%, -50%)`, right only for the top-left one: the handles placed with `right: 0` or `bottom: 0` land a whole handle's width inside.
- `WardrobeEditPage.tsx`: while `savePending` is true only *Save* is disabled; every field, the file input and the crop stay usable, and a 200 then leaves the page, so what was typed meanwhile is lost (I115). `WardrobeAddPage.tsx` has the same gap: a 201 replaces the form with *Saved.*

## Goals

| ID | Change |
|---|---|
| **G1** | **`CropBox.tsx`: the outline's containing block is exactly the photo.** A new inner element, `data-testid="sg426-photo-frame"`, `position: relative`, `display: block`, `width: fit-content`, `maxWidth: 100%`, holds the `<img>` and the outline, nothing else. The button row stays in the outer wrapper, under the frame. The outer wrapper keeps its test id, its pointer handlers, `touchAction` and `display`; it needs `position` no longer. The photo's own size must not change: if `fit-content` with the image's `maxWidth: 100%` could make the photo narrower or wider than today, use what keeps it and say why. |
| **G2** | **Each handle is centred on its own corner:** `tl` `translate(-50%, -50%)`, `tr` `translate(50%, -50%)`, `bl` `translate(-50%, 50%)`, `br` `translate(50%, 50%)`. Sizes, colours, labels and key handling unchanged. At the photo's edge half a handle hangs outside the photo: accepted; nothing may clip it (no `overflow: hidden` on the frame or the wrapper). |
| **G3** | **`CropBox` takes an optional `disabled?: boolean`** (default false). When true: no press starts a drag, a drag under way ends and changes nothing more, arrow keys on the area and the handles change nothing, the two buttons and the four handles are `disabled`. Nothing else changes; no dimming. |
| **G4** | **`WardrobeEditPage.tsx`: while `savePending`, everything that edits is locked:** the file input, *Edit crop*, *Done*, *Keep the old photo*, both colour groups, *Part*, size, wearer, name, and `CropBox` through G3. Use one `<fieldset disabled={savePending}>` around them, with `border: 0; padding: 0; margin: 0; minWidth: 0` and no legend, so the layout does not move; the *Change photo* label must not open the picker meanwhile (a disabled input does that by itself — confirm). *Save*, its messages, *Reload* and *Cancel* stay outside it: **Cancel works during a save.** After any failure the fields are usable again with their values kept. |
| **G5** | **`WardrobeAddPage.tsx`: the same lock** on the same pattern around its file input, crop, *Choose another photo* and fields; *Save* outside. **And *Save* is also disabled while an upload runs**, as the editor's already is: today (`saveDisabled`, `:225`) a *Save* pressed while a replacement photo uploads stores the old photo. Nothing else in the page changes. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-426-scratch/docker-config output/SG-426-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-426-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-426/docker.sock"
export TMPDIR="$PWD/output/SG-426-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-426/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** Every file you write outside tracked paths goes under `output/SG-426-scratch/`. **Never `/tmp`, for anything.** Commands run from the repository root, **with one exception: vitest and eslint run from `frontend/`** (its config sets jsdom) — as `(cd frontend && npx vitest run <files>)`. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-426-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` and say so.

## G6 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-426_fail.log` and `SG-426_pass.log`.

**New `frontend/src/components/wardrobe/CropBox.sg426.test.tsx`** (pointer stubs and the rect mock as in `CropBox.sg409.test.tsx:10-60`):
- **T1** with a crop set and the photo loaded, the frame contains the photo and *Crop area* and **not** the button *Use whole photo*; the button is inside `sg409-cropbox`; the frame is `position: relative`. The nearest positioned ancestor of *Crop area* (walk the parents' inline `position`) is the frame.
- **T2** the four handles' `transform` values as in G2, each with its own `left/right/top/bottom: 0` pair.
- **T3** `disabled`: press and move on the photo, press and move on the area, press and move on a handle, an arrow key on the area and on a handle → `onChange` never called; the two buttons disabled (one case with a crop, one without). A drag started before `disabled` turns true changes nothing after it.
- **T4** control: the same gestures without `disabled` do call `onChange`.

**New `frontend/src/routes/sg426-save-lock.sg426.test.tsx`**, with the mocks of `sg422-wardrobe-editor.sg422.test.tsx` and `sg411-wardrobe-add-fields.sg411.test.tsx` (copied, not imported):
- **T5** editor: change the name, *Edit crop*, press *Save* with the PATCH held by a deferred promise → file input, name, size, wearer, every radio, *Done* and *Use whole photo* are disabled (`toBeDisabled()` sees a disabled fieldset); *Cancel* is a live link. Resolve 422 `unknown wearer` → all usable again, the typed name still there, *Save* enabled.
- **T6** editor: *Keep the old photo* and the file input are disabled during a held save with a new photo chosen.
- **T7** add page: photo, part and colour chosen, *Save* held → file input, every radio and field disabled; a 500 → usable again with the values kept and *Save* enabled. Second case: with everything chosen, a second upload held by a deferred promise → *Save* disabled; once it resolves → enabled.

## G7 — The full gate, never skipped

`eslint` on every changed and new frontend file, `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg426`, `sg422`, `sg418`, `sg411`, `sg409` (enumerate with `rg --files frontend/src | rg 'sg4(09|11|18|22|26)'` and list them) **twice**. Logs `docs/worklogs/SG-426_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **769 tests before this slice** (SG-422's measured gate; nothing in `frontend/` changed since) **+ 2 new files and their tests, 0 failed**. **For every old test that fails: file, test name, first assertion, one line why.** No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G5 done with their **exact** file and line; every premise in § Why confirmed or falsified (named).
- **A3** — FAIL log: T1, T2, T3, T5, T6, T7 fail on assertions before the change (T4 passes before and after: it is the control); all PASS after, twice.
- **A4** — Gate exact counts; zero old failures; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-426-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like an outline positioned against the buttons, a handle off its corner, a drag or a key changing the crop during a save, a field open during a save, *Cancel* dead during a save, or fields still locked after a failed save. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.** Say plainly that jsdom does no layout: the drawn position is unproven here and waits for the next pictures.
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/components/wardrobe/CropBox.tsx`; `frontend/src/routes/WardrobeEditPage.tsx` (G4); `frontend/src/routes/WardrobeAddPage.tsx` (G5); the two new test files; `docs/worklogs/SG-426*`; `output/SG-426-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every route, state, sentence, request and body of both pages; every gesture and key of `CropBox`; its test ids and labels. `ChoiceGroup`, the gallery and the viewer are not edited.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files and `eslint` (both spellings), the build into scratch, `rm -rf output/SG-426-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈350 s (`UNVERIFIED — my estimate`: SG-422, a whole new page with 17 test groups, took 308 s by the wrapper). Order: G0, G6 tests (FAIL), G1, G2, G3, G4, G5, PASS, G7.

## Report

Destination: `docs/worklogs/SG-426_report.md`, **under 100 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈350 s and every phase's seconds; each change with its exact file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-426`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-426 | Report: docs/worklogs/SG-426_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
