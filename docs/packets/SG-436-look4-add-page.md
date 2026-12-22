# SG-436 — Look 4: the add page in the approved look (slim bar, framed photo with a darkened crop, six equal parts, colour swatches, one full-width save)

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite is this slice's gate, named here explicitly (`CO-30`). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe/add`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (one set follows all the look slices); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.2` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D57 (the approved mockup, N1–N9), D82 (owner, 2026-12-19: *"D82 - as recommended."*: all four screens to the approved look); reviews WLOOK-A/B, SG436-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

Measured in SG-425 (`docs/worklogs/SG-425_report.md`, rows N1–N9) on `frontend/src/routes/WardrobeAddPage.tsx`:

| Row | Approved | Built today | In this slice |
|---|---|---|---|
| **N1** | slim bar: *Cancel* left, *Add garment* 18 px in the middle, a short hint right | heading *Add clothing* 24 px; no *Cancel* | built |
| **N2** | photo full width, 230 px tall, outside the crop darkened, thick corner marks | photo at its own height, a 2 px outline, nothing darkened | built |
| **N3** | *Drag the corners. Cropping changes only what the gallery shows; the original photo is kept unchanged.* | no such sentence | built |
| **N4** | six equal part buttons, three per row, the chosen one filled | different widths, wrapping, outlined | built |
| **N5** | sixteen swatches, eight per row, 36 px tall, the chosen name beside the label | sixteen labelled buttons | built |
| **N6** | second colour: one line with *Add*, closed until asked for | seventeen buttons always open | built |
| **N7** | *Label size* and *Whose* side by side | each on its own line; *Wearer* | built |
| **N8** | *Save garment*, filled, full width, 48 px tall, at the bottom | *Save*, small, outlined; looks enabled while disabled | built |
| **N9** | the whole form on one phone screen (390 × 844) | 2.06 screens | **not fully:** the app's top bar, the *Name* field and the photo's two buttons are not in the mockup and stay. Aim: about 1.2 screens; measured by the Architect |
| **I122** | — | the browser's own *Choose File* control | built |

**The editor (`WardrobeEditPage.tsx`) uses the same `CropBox` and `ChoiceGroup` and changes in the next slice, not here.** So every change to a shared component is an optional prop whose absence renders exactly what it renders today; the gallery's use of `ChoiceGroup` is unchanged too (`sg430` pins its HTML).

## Goals

| ID | Change |
|---|---|
| **G1** | **The slim bar**, first in the form: a grid `minmax(0, 1fr) auto minmax(0, 1fr)`, min height 44 px, items centred, margin-bottom 12 px. Left: a link *Cancel* to `/wardrobe`, 13 px, 44 px tall, no horizontal padding. Middle: the `<h1>` *Add garment*, 18 px, weight 600, no margin. Right, right-aligned, 13 px muted: *3 to go*, *2 to go*, *1 to go* or *Ready*, counting photo, part and main colour. Every other state's heading (*Add clothing* today: household error, no household, saved) reads *Add garment* in its present class. |
| **G2** | **Choosing a photo (I122).** The file input sits inside its `<label className="file-pick">` and is visually hidden without `display: none` (still focusable; the label's `:focus-within` ring shows). With no photo the label is a full-width box, 230 px tall, 1 px dashed `--ink-muted`, `--tile` ground, its text *Take or choose a photo* centred, 15 px. With a photo, or a photo that could not be shown, the label is an outlined 44 px control reading *Choose another photo*, and replaces today's button of that name. While the input is disabled (uploading or saving) the label has muted text and `cursor: not-allowed`. `accept`, `capture`, the disabled state while uploading or saving, the emptied value after a pick, *Uploading…* and all error sentences stay. |
| **G3** | **The framed photo:** `CropBox` gains `framed?: boolean` and `extra?: ReactNode`. Framed: the outer element is full width with a `--tile` ground, the photo centred in it, never taller than 230 px (420 px from 640 px of screen width, by a class in `tokens.css`), its own shape kept, never enlarged. With a crop, everything outside it is darkened (black at 55 %), and the four corners carry L-shaped marks: two 4 px strokes, 18 px long, `#FFFFFF`, lying on the crop's own edges. `extra` is drawn on the same row as *Add crop* / *Use whole photo*, `gap: 8px`, wrapping. |
| **G4** | **The sentence** of N3, verbatim, 13 px muted, between the photo and that row; shown whenever a photo is. |
| **G5** | **Part:** `ChoiceGroup` gains `columns?: number`: the options lie in a grid of `repeat(<n>, minmax(0, 1fr))`, gap 8 px, texts centred, no horizontal padding beyond 4 px. The add page uses `columns={3}` with `tone="filled"`. |
| **G6** | **Main colour:** `ChoiceGroup` gains `swatchOnly?: boolean`: each option is its colour alone, 36 px tall, filling its grid cell (`minWidth: 0`, `minHeight: 36`, no padding: today's 44 px minimums would widen eight columns to 394 px on a 375 px phone), border 1 px `--ink-muted`; name as `aria-label` and `title`. The chosen one has a double ring: `inset 0 0 0 2px hsl(var(--paper)), 0 0 0 2px hsl(var(--link))`. The label row reads the label, then the chosen name in weight 600, or *Not chosen* muted. The add page uses eight columns, gap 6 px. |
| **G7** | **Second colour:** one row, 44 px: the label, the chosen name (or *None*, muted), and at the right an outlined 44 px button. Closed: the button reads *Add*, `aria-expanded="false"`, no radio group exists. *Add* opens the swatches (a `radiogroup` named *Second colour*, `hideLabel`, no *None* option) under the row; the same button then reads *Remove*, keeps focus, and closes the group and clears the colour. |
| **G8** | **Side by side:** a grid `minmax(0, 1fr) minmax(0, 1fr)`, gap 12 px: *Label size* and *Whose* (today's *Wearer*; same select, values and order). The line about people that could not be loaded goes under both, full width. *Name* stays under them, full width. |
| **G9** | **Save garment:** full width, 48 px tall, 15 px, weight 600, no border. Enabled: `bg-primary text-primary-foreground`. Disabled: `--tile` ground, `--muted-foreground` text, `cursor: not-allowed`. Its words never change; while saving it has the disabled look and today's visible status line *Saving…* stays under it, the only place with that word. Under it, while something is missing, one 13 px line naming only what is missing: *Choose a photo, a part and a main colour to save.* · *Choose a part and a main colour to save.* · *Choose a photo to save.* and so on. The save error keeps its place and words, directly above the button. |

**Details settled here; where a row above is silent, these decide:**

- **D-a, the darkening must not cover or clip the corner handles.** They reach outside the photo when the crop touches its edge. Draw the shade in its own layer over the photo (`position: absolute; inset: 0; overflow: hidden; pointer-events: none`) holding one element at the crop's place with `box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.55)`; the crop area and its handles stay a separate layer above it.
- **D-b, the handles** keep their `aria-label`, position, transform, size class and events (`sg409-crop-handle`: 24 px, 44 px on touch); framed, the button itself is transparent with no border, and the mark is an `aria-hidden` child whose corner point is the button's centre, drawn inward. The crop's own edge is 1 px `#FFFFFF` when framed.
- **D-c, fractions** are computed from the `<img>`'s live rectangle, as today (`toFraction`); the frame `sg426-photo-frame` keeps hugging the photo (`fit-content`), so the crop's percentages stay the photo's.
- **D-d, no crop:** no shade, no marks, *Add crop* as today; a drag on the photo still draws one.
- **D-e, touch:** in the framed look only the photo's own frame has `touch-action: none`; the row under it and the tile beside the photo scroll the page.
- **D-f, keyboard** in both grids stays `ChoiceGroup`'s: one tab stop, arrows move by one and choose, *Home* and *End*.
- **D-g, colours the palette adds later** follow the same grid; an unknown name still draws, with `paletteFill`'s fallback.
- **D-h, 36 px swatches** are the approved size (N5), smaller than the project's 44 px on purpose; nothing else on the page is under 44 px except the crop handles on a mouse.
- **D-i, *Add another*** also closes the second colour.
- **D-j, *Cancel*** asks nothing and is live during a save, like the editor's.

**Not in this slice:** the editor, the gallery, the garment page, the top bar, `capture` (I114, checked in the walk), any backend file.

## Old tests

**Expected changes, only for these reasons; list each changed assertion old → new:**
- `sg409-wardrobe-add`: the heading *Add garment* (T2, T3); T14's second pick finds the input under *Choose another photo*.
- `sg411-wardrobe-add-fields`: *Save garment* for *Save*; *Whose* for *Wearer*; T1 reads colour names from `aria-label`, and opens the second colour by *Add*, without *None*; T3 opens the second colour first; T6 the second colour closed again after *Add another*.
- `sg418-wardrobe-add-groups`: T6 opens the second colour first; T7 *Save garment*; T8 (a labelled swatch on this page) becomes: the swatch button carries the fill itself, the name in `aria-label`.
- `sg426-save-lock`: T7 and T8 only (the add page): *Save garment*, *Whose*, *Choose another photo*. T5 and T6 are the editor and stay.
- `sg414-wardrobe-gallery`: the one test that saves from the add page: *Save garment*.

`CropBox.sg409`, `CropBox.sg411`, `CropBox.sg426`, `ChoiceGroup.sg418`, `sg422`, `sg430` and every other old test pass **unchanged**: they hold the shared components' present look. **If another one fails, quote its first assertion, say which rule here causes it, and do not edit it.** Before you start, run `rg -n "Add clothing" frontend/src` and report any test this list misses.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-436-scratch/docker-config output/SG-436-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-436-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-436/docker.sock"
export TMPDIR="$PWD/output/SG-436-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-436/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** Every file you write outside tracked paths goes under `output/SG-436-scratch/`. **Never `/tmp`, for anything.** Commands run from the repository root, **with one exception: vitest and eslint run from `frontend/`** (its config sets jsdom) — as `(cd frontend && npx vitest run <files>)`. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-436-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` and say so.

## G10 — Tests first (FAIL), then the change (PASS)

Write the new tests first and run them (FAIL: assertion failures, not a missing import), then change the code and run them twice (PASS). Failure list and summary only, in `docs/worklogs/SG-436_fail.log` and `SG-436_pass.log`.

**New `frontend/src/routes/sg436-add-look.sg436.test.tsx`** (mocks as `sg411`; the palette with all sixteen names):
- **X1** the bar: *Cancel* to `/wardrobe`, one `<h1>` *Add garment* at 18 px, *3 to go*; after a photo *2 to go*, a part *1 to go*, a colour *Ready*.
- **X2** no photo: the input is inside the *Take or choose a photo* label, not `display: none`, not `hidden`, focusable; with a photo the label reads *Choose another photo* and only one file input exists.
- **X3** the sentence, verbatim, only with a photo.
- **X4** with *Add crop*: the shade layer has `pointer-events: none` and its element the crop's four percentages; four marks, each inside its named handle; *Use whole photo* removes them; no crop, none.
- **X5** Part: three columns, six options, the chosen one filled and `aria-checked`.
- **X6** Main colour: eight columns, sixteen swatches 36 px tall with names and `title`, *Not chosen*, then the name; ArrowRight chooses the next.
- **X7** Second colour: closed, no such radio group, *None*; *Add* → sixteen swatches, the button reads *Remove*, `aria-expanded="true"`, keeps focus; choose Cream → its name in the row and `colour2: "cream"` in the POST; *Remove* → closed, *None*, and a save then sends no `colour2`.
- **X8** *Label size* and *Whose* share a two-column grid; a failed people list shows its line outside that grid.
- **X9** *Save garment*: disabled look and the missing-things line for four cases (nothing; photo only; photo and part; part and colour without a photo); enabled look when ready; while held, the disabled look and *Saving…* exactly once.
- **X10** *Add another*: everything empty, the second colour closed, *3 to go*.
- **X11** control, passes before and after: `CropBox` and `ChoiceGroup` without the new props give the same HTML as at BASE. Take the two HTML strings from BASE's code by running it, and pin them.

## G11 — The full gate, never skipped

`eslint` on every changed and new frontend file, `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg436`, `sg434`, `sg430`, `sg426`, `sg422`, `sg418`, `sg414`, `sg411`, `sg409` **twice**. Logs `docs/worklogs/SG-436_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **109 files / 837 tests before this slice** (SG-434's gate 835, plus SG-435's two tests), plus yours, **0 failed**. No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G9 and D-a to D-j, **one line each with its exact file and line**: built, or not, with the reason.
- **A3** — FAIL log: X1–X10 fail before the change (parts that cannot fail before the change, expected: X4's *no crop, none*, X6's ArrowRight, X9's line with nothing chosen; name any other; X11 passes before and after: it is the control); all PASS after, twice.
- **A4** — Gate exact counts, 0 failed; lint clean on changed files; build OK.
- **A5** — Old tests changed: only those § Old tests names, each changed assertion listed old → new; or a further failing one quoted as that section orders.
- **A6** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-436-scratch`) before the report, the removal shown; `git status --short` clean.
- **A7** — `PB-3` vacuity: a failure would look like the editor's or gallery's look changed, a crop saved with other fractions than drawn, the shade swallowing a drag, a corner without its handle, a second colour saved after *Remove*, a colour with no readable name, a disabled save that looks enabled, a photo that can no longer be chosen by keyboard, a field lost on a failed save. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.** Say plainly that jsdom does no layout: heights, the shade, the marks' place and the page's length are measured by the Architect in a browser.
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeAddPage.tsx`; `frontend/src/components/wardrobe/CropBox.tsx` and `ChoiceGroup.tsx` (the optional props named above); `frontend/src/theme/tokens.css` (additions; say what and why); the five old test files § Old tests names; the new test file; `docs/worklogs/SG-436*`; `output/SG-436-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** the palette probe and its not-found page without Wardrobe words; both retry paths; the upload and its three error sentences; the crop's numbers; what a save sends, trimmed and without empty keys; the lock while saving; every save error sentence; focus on *Add another* after a save.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files and `eslint` (both spellings), the build into scratch, `rm -rf output/SG-436-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git show`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈500 s (`UNVERIFIED — my estimate`: SG-430, a comparable rebuild with five old test files, took 491 s; SG-434 365 s). Order: G0, G10 tests (FAIL), G5, G6, G3, G2, G4, G1, G7, G8, G9, the old tests, PASS, G11.

## Report

Destination: `docs/worklogs/SG-436_report.md`, **under 120 lines, one fact per line, no paragraph over three lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈500 s and every phase's seconds; each change with its exact file and line; the gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-436`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-436 | Report: docs/worklogs/SG-436_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
