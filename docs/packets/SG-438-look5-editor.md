# SG-438 — Look 5: the editor in the approved look (the add page's bar, photo band, parts, swatches and save button, shared, not copied)

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite is this slice's gate, named here explicitly (`CO-30`). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe/:id/edit`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (one set follows all the look slices); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.2` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D57 (the approved mockup, N1–N9), D82 (owner, 2026-12-19: *"D82 - as recommended."*: all four screens to the approved look); reviews WLOOK-A/B, SG438-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The add page has the approved look since SG-436/SG-437. The editor (`frontend/src/routes/WardrobeEditPage.tsx`) still has the old one. Measured in SG-425 (`docs/worklogs/SG-425_report.md`, shots 06–12):

| Row | Approved | The editor today | In this slice |
|---|---|---|---|
| **N1** | slim bar: *Cancel*, title 18 px, short hint | *Edit clothing* 24 px; *Cancel* alone at the very bottom, 12 px off the text edge (I120) | built |
| **N2** | photo in a full-width band, 230 px tall; outside the crop darkened, thick corner marks | a preview at most 240 px wide in a 327 px column, half the row empty; the crop box with a thin outline | built |
| **N3** | the cropping sentence | none | built, while the crop is edited |
| **N4–N6** | six equal parts; swatches; second colour on request | old buttons, all open | built |
| **N7, N8** | *Label size* and *Whose* side by side; *Save garment* full width | each on its own line, *Wearer*; *Save*, small, looks enabled while disabled | built |
| **N9** | one phone screen | 2.28 screens | **not fully**, as on the add page; measured by the Architect |
| **I122** | — | the browser's own *Choose File* control | built |

## Goals

| ID | Change |
|---|---|
| **G1** | **Share, do not copy.** New file `frontend/src/components/wardrobe/formLook.tsx` with three exports, their markup and styles **moved** out of `WardrobeAddPage.tsx`: `FormBar({ cancelTo, title, hint })` · `ColourFields({ paletteItems, colour, onColour, colour2, onColour2, secondOpen, onSecondOpen })` (the main colour's label row and swatches, the second colour's row, button and swatches) · `saveButtonStyle(disabled)`. The add page uses them and **renders the same HTML as before, with one addition:** the words *Second colour* get an `id` and the *Add* / *Remove* button an `aria-describedby` naming it, so a screen reader says what is added; its name stays *Add* or *Remove*. |
| **G2** | **The bar:** `FormBar`, *Cancel* to `/wardrobe/<id><searchSuffix>`, title *Edit garment*, hint *No changes* or *Changed* (from `hasChanges`). The old *Cancel* link at the bottom goes. The two other *Edit clothing* headings (household error, no household) read *Edit garment* in their present class; so does the file's header comment. |
| **G3** | **The preview** (no crop editing): a full-width band, `--tile` ground, its height `var(--sg438-photo)`: 230 px, 420 px from 640 px of screen width, by one class in `tokens.css`. In it, centred both ways, today's inner box (`role="img"`, `aria-label`, `data-aspect`, the picture placed by `cropView`, hidden until loaded), with `width: "100%"`, its `aspectRatio`, and `maxWidth: calc(var(--sg438-photo) * <aspect>)` instead of today's 240 px rule. So the whole crop shows, as large as the band allows, and the band does not change its height when the picture loads. |
| **G4** | **Editing the crop:** `CropBox` with `framed` (no `extra`). Its own row keeps *Add crop* / *Use whole photo*. |
| **G5** | **One photo row under the band, always the same elements in the same place**, `display: flex`, gap 8 px, wrapping, margin-top 12 px: first the file label, then — only when the photo can be shown — one button that reads *Edit crop* or, while editing, *Done*; then *Keep the old photo* when it applies. **The label is one element in every state, so its input is never replaced while a file dialog is open (I140).** The input sits inside the label, visually hidden exactly as on the add page (focusable, no `display: none`), without `capture`. With a photo the label is the outlined 44 px control *Change photo*. Without one it is the 230 px dashed full-width box *Add a photo*. Locked (uploading or saving): muted text, `cursor: not-allowed`. **It has no press handler.** |
| **G6** | **Part:** `columns={3}`, `tone="filled"`. **Colours:** `ColourFields`. The second colour **starts open when the garment has one**, closed otherwise; *Remove* closes it and clears it, which sends `colour2: null`. |
| **G7** | *Label size* and *Whose* (today's *Wearer*; same select, values, extra option and order) in the add page's two-column grid; the line about people that could not be loaded, words unchanged, under both, full width. *Name* under them. |
| **G8** | **Save garment**, `saveButtonStyle`, full width; its words never change. The save error directly above it. Under it: *Nothing changed yet.* on its own 13 px line when nothing changed; the status *Saving…*, once; the conflict block as today. |

**Decisions, already taken:**
- **D-a** — The crop stays behind *Edit crop*: a finger that scrolls past the photo never changes a stored crop.
- **D-b** — `CropBox`, `ChoiceGroup`, `cropView`, `garmentChanges` and `saveSentence` do not change. What a save sends does not change.
- **D-c** — A new upload still opens the crop editing at once. *Keep the old photo* keeps its behaviour.
- **D-d** — A photo that cannot be shown, stored or new, **also while its crop is being edited**: today's sentence alone, no band, no `CropBox`, no *Edit crop* or *Done*; the row with *Change photo* (and *Keep the old photo* when it applies) stays.
- **D-e** — Inside the fieldset the places are fixed, so React never moves the label: (1) the band, or `CropBox`, or the sentence of D-d, or nothing; (2) *Uploading…*; (3) the upload error; (4) the photo row, its label always first. The row's margin-top is 12 px, or 0 when nothing stands above it (no photo, no message). While uploading, only the label is locked, as today.
- **D-f** — A stored colour outside the palette: its name in words in the label row, no swatch checked, nothing sent for it.
- **D-g** — `FormBar`'s *Cancel* lies outside the locked fieldset and stays live during a save, as today's does.
- **D-h** — Every grid track is `minmax(0, 1fr)`. Nothing is wider than its column at 375 px.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-438-scratch/docker-config output/SG-438-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-438-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-438/docker.sock"
export TMPDIR="$PWD/output/SG-438-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-438/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** Every file you write outside tracked paths goes under `output/SG-438-scratch/`. **Never `/tmp`, for anything.** Commands run from the repository root, **with one exception: vitest and eslint run from `frontend/`** (its config sets jsdom) — as `(cd frontend && npx vitest run <files>)`. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-438-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` and say so.

## G10 — Tests first (FAIL), then the change (PASS)

Write the new tests first and run them (FAIL: assertion failures, not a missing import), then change the code and run them twice (PASS). Failure list and summary only, in `docs/worklogs/SG-438_fail.log` and `SG-438_pass.log`.

**New `frontend/src/routes/sg438-editor-look.sg438.test.tsx`** (mocks as `sg422`; the palette with all sixteen names):
- **Y1** the bar: *Cancel* to `/wardrobe/A` with the search kept, one `<h1>` *Edit garment* at 18 px, *No changes*; after typing a name, *Changed*. Exactly one link named *Cancel*.
- **Y2** the band: has the class; the `role="img"` box is inside it, its `maxWidth` holds `var(--sg438-photo)` and the crop's aspect; no `240px` anywhere in it. (If jsdom drops that `calc`, say so and assert on the function that builds the style.)
- **Y3** *Edit crop*: the framed `CropBox` with shade and four marks and the N3 sentence; the same button element then reads *Done* and keeps focus; *Done* brings the band back.
- **Y4** the file input is **the same element** before *Edit crop*, while editing, after *Done*, after pressing the label's text, and after an upload; it lies inside its label, focusable, no `capture`.
- **Y5** no photo: the dashed box *Add a photo*, no band, no *Edit crop*. A stored photo that fails: the sentence, *Change photo* still there. A new photo that fails while its crop is edited: the sentence *… Choose another.*, no `CropBox`, no *Done*, *Keep the old photo* and *Change photo* there; the next photo picked on the same input is uploaded and shown.
- **Y6** Part: three columns, the stored one filled.
- **Y7** colours: the stored names in words beside both labels; the second colour open at the start with its swatch checked, *Remove* → closed, *None*, and the save sends `colour2: null`; a garment without one starts closed with *Add*.
- **Y8** *Label size* and *Whose* share a two-column grid; the failed-people line is outside it.
- **Y9** *Save garment*: the disabled look with *Nothing changed yet.*; the enabled look after a change; while held, the disabled look and *Saving…* exactly once; after a failed save the sentence stands before the button in the document.
- **Y10** control, passes before and after: the add page's form HTML (no photo; and with a photo, a crop and the second colour open) equals BASE's, G1's two new attributes removed before comparing. Take the two strings from BASE's code by running it, and pin them.

## Old tests

**Expected changes, only for these reasons; list each changed assertion old → new:**
- `sg422-wardrobe-editor`: heading *Edit garment* for *Edit clothing* (four places and one title); *Save garment* for *Save*; *Whose* for *Wearer*; T3 clears the second colour by *Remove* instead of the radio *None*.
- `sg426-save-lock`: T5 and T6 (the editor), and the heading in their shared render helper: the same three renames.
- `sg432-side-panel`: one heading, *Edit garment*.

Every other old test passes **unchanged** — `sg436`, `sg411`, `sg409` and `sg418` are the proof that the add page did not move. **If another one fails, quote its first assertion, say which rule here causes it, and do not edit it.** Before you start, run `rg -n "Edit clothing" frontend/src` and report any test this list misses.

## G11 — The full gate, never skipped

`eslint` on every changed and new frontend file, `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg438`, `sg436`, `sg434`, `sg432`, `sg430`, `sg426`, `sg422`, `sg418`, `sg414`, `sg411`, `sg409` **twice**. Logs `docs/worklogs/SG-438_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **110 files / 858 tests before this slice** (SG-436's gate 856, plus SG-437's two tests), plus yours, **0 failed**. No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G8 and D-a to D-h, **one line each with its exact file and line**: built, or not, with the reason.
- **A3** — FAIL log: Y1–Y9 fail before the change (expected parts that cannot: Y4's same input across *Edit crop* and *Done* and its missing `capture`, Y5's stored-photo sentence; name any other; Y10 passes before and after: it is the control); all PASS after, twice.
- **A4** — Gate exact counts, 0 failed; lint clean on changed files; build OK.
- **A5** — Old tests changed: only those § Old tests names, each changed assertion listed old → new; or a further failing one quoted as that section orders.
- **A6** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-438-scratch`) before the report, the removal shown; `git status --short` clean.
- **A7** — `PB-3` vacuity: a failure would look like the add page's look changed, a replaced file input, a crop changed without *Edit crop*, a second colour kept after *Remove* or cleared without it, a field sent that did not change, a lost search on *Cancel*, two *Cancel* links, a disabled save that looks enabled, a typed value lost on a failed save. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.** Say plainly that jsdom does no layout: heights, places and the page's length are measured by the Architect in a browser.
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeEditPage.tsx`; `frontend/src/components/wardrobe/formLook.tsx` (new); `frontend/src/routes/WardrobeAddPage.tsx` (only to use G1's exports); `frontend/src/theme/tokens.css` (one class with its media rule); the three old test files § Old tests names; the new test file; `docs/worklogs/SG-438*`; `output/SG-438-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** the palette probe and its not-found page without Wardrobe words; the item's own not-found page; every loading, error and retry path; the reload after a conflict and its remounting key; `If-Match`; only changed fields sent; the late save that does not pull the person back; the lock while saving; every sentence not named above.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files and `eslint` (both spellings), the build into scratch, `rm -rf output/SG-438-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git show`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈500 s (`UNVERIFIED — my estimate`: SG-436, the same look with six old test files, took 478 s by the wrapper). Order: G0, Y10's strings from BASE, G10 tests (FAIL), G1, G2, G3, G4, G5, G6, G7, G8, the old tests, PASS, G11.

## Report

Destination: `docs/worklogs/SG-438_report.md`, **under 120 lines, one fact per line, no paragraph over three lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈500 s and every phase's seconds; each change with its exact file and line; the gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-438`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-438 | Report: docs/worklogs/SG-438_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
