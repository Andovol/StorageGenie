# SG-434 — Look 3: the garment page in the approved look (square photo, 32 px name, two-column facts, two buttons), and a sharp photo

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite is this slice's gate, named here explicitly (`CO-30`). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe/:id`, as its own page and in the side panel); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (one set follows all the look slices); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.2` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D57 (the approved mockup, M8 and M9), D82 (owner, 2026-12-19: *"D82 - as recommended."*: all four screens to the approved look); reviews WLOOK-A/B, SG434-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

Measured in SG-424 (`docs/worklogs/SG-424_report.md`, rows M8 and M9) and by the owner's pictures:

| Row | Approved | Built today (`frontend/src/routes/WardrobeViewerPage.tsx`) |
|---|---|---|
| **M8** | square photo; name at 32 px; the facts as a two-column table, a line above each row, the source under each value | photo box shaped like the crop (472 × 428); name 24 px; one stacked `dl`; no lines |
| **M9** | *Edit* filled and *Show original photo* outlined, side by side | *Show whole photo* alone under the photo; *Edit* a text link at the bottom |
| **I119** | a sharp photo | the 512 px copy is enlarged: a crop 48 % wide is drawn from a picture stretched to 983 px |
| **I120** | edges line up; the navy square is visible on dark | link rows start 12 px right of the text (`LINK_STYLE` padding); the colour square's border is `--line`, the gallery's is `--ink-muted` |

One component, `WardrobeViewerPage`, serves two places since SG-432: its own page (`<h1>`, `PageContainer variant="form"`, 520 px wide) and the side panel (`panel`, `<h2>`, 380–460 px wide with 24 px padding). Every rule below holds in both, and at 375 px.

## Goals

| ID | Change |
|---|---|
| **G1** | **Order, top to bottom:** the way out (*Back to clothes* / *Close*), the photo, the name, the two buttons, the facts. The DOM order is the visual order. This is the garment itself; the not-there and not-found pages keep their order (heading, line, link). |
| **G2** | **The photo box is a square**, always: `width: 100%`, `max-width: min(480px, 70vh)`, `aspect-ratio: 1`, `--tile` ground. The whole crop is centred inside it, never cut, with the tile colour around it: the same inner box as the gallery's card (`components/wardrobe/GarmentTile.tsx`, `innerStyle`). The inner box is sized by percentages like the card's, with no `aspect-ratio` of its own; `data-aspect` moves to it, with the crop's aspect. Before the copy loads it fills the square and reads `1.0000`. With no photo, or a failed copy, there is no inner box and no `data-aspect`: the part name is centred in the square, as today. |
| **G3** | **The name** is the heading: 32 px, weight 600, line-height 1.15, margin `16px 0 12px`, `overflow-wrap: anywhere`. Only the garment's name changes; every other heading this component draws stays as it is. |
| **G4** | **Two buttons side by side** under the name: a flex row, `gap: 8px`, wrapping. *Edit*: the existing link, filled (`bg-primary text-primary-foreground`, no border, no underline). *Show original photo*: the existing toggle, outlined (`sg-paper-control`, border `--ink-muted`). Both: min height 44 px, padding `10px 16px`, 13 px, weight 600, `focus-ring`. No crop, no toggle, as today. |
| **G5** | **The toggle works in the same box.** Pressed, the square shows the whole picture (crop `null` in `cropView`) instead of the crop; pressed again, the crop. No second image appears and nothing below moves. The label stays *Show original photo* in both states; `aria-pressed` tells which. The box's `aria-label` is the caption, and `Whole photo: <caption>` while pressed. |
| **G6** | **The facts:** the same `dl`, seven rows, same labels, values and sources. Each `dt`/`dd` pair sits in a `div`: grid `minmax(0, 112px) minmax(0, 1fr)`, column gap 16 px, padding `10px 0`, `border-top: 1px solid hsl(var(--line))`. `dt` 13 px `--muted-foreground`; `dd` 15 px `--ink`, no margin, `overflow-wrap: anywhere`; the source line stays 13 px muted, under its value. |
| **G7** | **I120:** every text link this component draws, the not-found and not-there branches included, has no horizontal padding, so its text starts on the photo's left edge; min height 44 px stays. The colour square's border is `--ink-muted`. |
| **G8** | **The sharp photo**, as below. |

## G8 — The sharp photo

The 512 px copy (`/v1/evidence/{id}/thumb/512`, upright, the picture the crop fractions refer to) shows at once, as today. After it has loaded, the original (`/v1/evidence/{id}/file`, same `household_id`) is loaded off-screen with `new Image()`, and takes the copy's place in the visible `<img>` only when it can be trusted.

- **Swap rule:** a pure exported function in a new `frontend/src/components/wardrobe/sharpPhoto.ts`: `canReplace(oW, oH, cW, cH)` is true when all four are > 0, `max(oW, oH) > max(cW, cH)`, and `Math.abs(cW * oH - cH * oW) <= Math.max(oW, oH)` (the shapes agree within one pixel of the copy's rounding). Worked cases, original then copy: `4032×3024, 512×384` true · `1000×333, 512×170` true · `3024×4032, 512×384` false (an original not turned upright) · `400×300, 400×300` false (nothing gained) · any 0 false.
- **The geometry never changes on the swap.** The box and the picture's place are computed from the copy's natural size only; the visible `<img>`'s later `load` events do not change it.
- **Whose state it is.** What has loaded, failed or been swapped belongs to one household and one `photo.evidence_id`: when either changes, it starts again from the copy (today's reset watches only `garmentId`). The toggle resets when the garment changes, as today. The off-screen load must not depend on state that the swap itself changes, or it would run again.
- **Silent.** On an error, an unshowable type (TIFF, HEIC), or a mismatch, the copy stays. No message, no spinner, no retry.
- **If the visible `<img>` fails after the swap**, it goes back to the copy; the part-name fallback stays for a copy that fails.
- **One request per garment shown.** The toggle uses whatever source is showing and starts nothing. When the garment changes, the household changes or the component goes away, the pending off-screen load is dropped (`onload`/`onerror` cleared, `src` emptied), and its late answer never touches another garment's picture.
- Named limits, no work here: the original is asked for whatever the crop or type, because the garment's data does not name the type; it can be 20 MB and the server hashes it in full on each read (`backend/app/api/v1/evidence.py`, `get_evidence_file`); a browser that ignores a photo's orientation mark cannot be told apart from one that honours it when the turn is 180° or the photo is square.

**Not in this slice:** the gallery, the section and panel around this component, the add page, the editor, the top bar, any backend file, any new stored size.

## Old tests

**Expected changes, only in `frontend/src/routes/sg416-wardrobe-viewer.sg416.test.tsx`:**
- **T7:** `data-aspect` is read on the inner box, whose width and height percentages replace the old `aspectRatio` assertion; the outer box's `aspectRatio` is `1` and keeps the `480px` assertion; the `img` geometry, the seven `dt`, the `dd` texts, five *You entered* and the two links stay asserted.
- **T8 and T9:** the button's name is *Show original photo*; T8's whole-photo assertions follow G5: one `<img>` in all, `Whole photo: Rain coat` as the box's name while pressed, the crop's geometry back afterwards.

T10, T11 and every other old test pass unchanged, `sg432` and `sg422` included. A garment's first `<img>` in the DOM stays the visible one, and an off-screen `Image` is never put in the DOM. **If another old test fails, quote its first assertion, say which rule here causes it, and do not edit it.**

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-434-scratch/docker-config output/SG-434-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-434-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-434/docker.sock"
export TMPDIR="$PWD/output/SG-434-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-434/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** Every file you write outside tracked paths goes under `output/SG-434-scratch/`. **Never `/tmp`, for anything.** Commands run from the repository root, **with one exception: vitest and eslint run from `frontend/`** (its config sets jsdom) — as `(cd frontend && npx vitest run <files>)`. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-434-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` and say so.

## G9 — Tests first (FAIL), then the change (PASS)

Write the new tests first and run them (FAIL: assertion failures, not a missing import: the tests of `canReplace` import it with `await import(...)` inside the test and may fail on that import; say so), then change the code and run them twice (PASS). Failure list and summary only, in `docs/worklogs/SG-434_fail.log` and `SG-434_pass.log`.

**New `frontend/src/routes/sg434-garment-page.sg434.test.tsx`.** Fixtures and mocks as `sg416` (household `h1`, garments A with a crop, B with a photo and no crop, C with no photo). The off-screen loader is a stub class put in place with `vi.stubGlobal("Image", …)` that records each instance and lets the test set `naturalWidth`/`naturalHeight` and fire `onload` or `onerror`; the visible `<img>` is a real element, its copy loaded as `sg416` T7 does (384 × 512).
- **V1** DOM order for A: way out, photo box, heading, *Edit*, *Show original photo*, `dl`; with `panel`, the same order, *Close* and an `<h2>`.
- **V2** the outer box is square before and after load; the inner box carries the crop's aspect and is centred: for A (0.5 × 0.5 of 384 × 512, aspect 0.75) width `75%`, height `100%`; for a crop `{0, 0.25, 1, 0.5}` (384 × 256, aspect 1.5) width `100%`, height `66.6667%` (compare as numbers to four decimals).
- **V3** the name: 32 px, 600; the not-there page's heading keeps its class and gets no inline size.
- **V4** *Edit* has the filled classes and the query in its address; the toggle is outlined; both have min height 44 px; B and C have no toggle.
- **V5** the toggle: pressed, one `<img>` in all, geometry of the whole picture (`100%`, `100%`, `0%`, `0%`), the box's name `Whole photo: Rain coat`; pressed again, the crop's geometry and the caption.
- **V6** the facts: seven rows, each with a top border and two `minmax(0, …)` tracks; a source line inside its row's `dd`.
- **V7** no text link has horizontal padding, in the garment, not-there and not-found branches; the colour square's border names `--ink-muted`.
- **V8** `canReplace`: the five worked cases.
- **V9** the swap: no off-screen request before the copy loads; then exactly one, to `/v1/evidence/evA/file?household_id=h1`; after `onload` at 3024 × 4032 (the copy is 384 × 512) the visible `src` is the original and the picture's four style values and the inner box are unchanged, also after the visible `<img>` fires `load` again with the new size.
- **V10** the copy stays: `onerror`; a size of 4032 × 3024; a size of 384 × 512. No alert in any.
- **V11** a visible-image error after the swap returns to the copy; the part name is not shown.
- **V12** garment A replaced by B (through the `garmentId` prop) while A's original is pending: A's late `onload` changes nothing; B's own request goes out after B's copy loads. Unmounting with a request pending throws nothing and sets no state.
- **V13** control, passes before and after: C shows the part name, no `<img>`, no off-screen request.

## G10 — The full gate, never skipped

`eslint` on every changed and new frontend file, `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg434`, `sg432`, `sg430`, `sg426`, `sg422`, `sg416`, `sg414` **twice**. Logs `docs/worklogs/SG-434_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **108 files / 821 tests before this slice** (SG-432's gate 818, plus SG-433's three tests), plus yours, **0 failed**. No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G8 and each line of § The sharp photo, **one line each with its exact file and line**: built, or not, with the reason.
- **A3** — FAIL log: V1–V12 fail before the change (parts that cannot fail before the change, expected: V3's not-there heading, V4's *B and C have no toggle*, V6's source inside its `dd`, V10's *no alert*, V12's unmount; name any other; V13 passes before and after: it is the control); all PASS after, twice.
- **A4** — Gate exact counts, 0 failed; lint clean on changed files; build OK.
- **A5** — Old tests changed: only T7, T8, T9 of `sg416`, each changed assertion listed old → new; or a further failing one quoted as § Old tests orders.
- **A6** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-434-scratch`) before the report, the removal shown; `git status --short` clean.
- **A7** — `PB-3` vacuity: a failure would look like a crop cut off or stretched in the square, a sideways original swapped in, the picture jumping on the swap, the old garment's original shown on the new one, a second request from the toggle, an alert for a photo type the browser cannot show, a lost source line, the way out missing on the page or in the panel. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.** Say plainly that jsdom does no layout and loads no picture: sizes, wrapping and real sharpness are measured by the Architect in a browser.
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeViewerPage.tsx`; `frontend/src/components/wardrobe/sharpPhoto.ts` (new); `frontend/src/routes/sg416-wardrobe-viewer.sg416.test.tsx` (T7, T8, T9 only); the new test file; `docs/worklogs/SG-434*`; `output/SG-434-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** the props `garmentId`, `panel`, `search`, `headingRef` and what each does; the query carried on every way out; focus on the heading; the palette probe, both retry pages, both not-found pages and their words; names of people; `cropView` and `GarmentTile` untouched.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files and `eslint` (both spellings), the build into scratch, `rm -rf output/SG-434-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git show`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈300 s (`UNVERIFIED — my estimate`: SG-432, a larger change, took 273 s by its stamps). Order: G0, G9 tests (FAIL), G2, G5, G8, G1, G3, G4, G6, G7, PASS, G10.

## Report

Destination: `docs/worklogs/SG-434_report.md`, **under 120 lines, one fact per line, no paragraph over three lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈300 s and every phase's seconds; each change with its exact file and line; the gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-434`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-434 | Report: docs/worklogs/SG-434_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
