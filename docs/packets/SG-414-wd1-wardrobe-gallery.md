# SG-414 — W-d1: hidden gallery `/wardrobe` — tiles showing each garment's crop without distortion; *See your clothes* on the add page

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (W-e photographs every Wardrobe screen); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.75.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Slices: W-d), D76, D77; plan `docs/plans/2026-12-11-w-d-slicing.md` (W-d1 row, amended after SG414-A); reviews SG414-A/B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

W-c built the hidden add page (`frontend/src/routes/WardrobeAddPage.tsx`). W-d1 adds the place to see what was added: a hidden gallery `/wardrobe` listing the household's garments (`GET /v1/wardrobe/garments?household_id=<h>`, newest first, `backend/app/services/wardrobe.py:520-537`; each item as `:186-198` returns, with `photo: {evidence_id, crop}` or `null`). The viewer (`/wardrobe/:id`) is W-d2; filters and the shared choice groups are W-d3.

**The crop frame (SG414-A):** a crop is fractions of the server's upright 512 thumbnail (SG-409). Percentage `background-size` stretches any crop whose pixel shape is not square, so the tile places an `<img>` of the thumbnail inside a clipped square, sized and offset from the picture's **natural** size once it loads — the crop region scaled to **cover** the square and centred on the crop's centre, never distorted.

`cropFrame(crop, W, H)` — `W`, `H` the natural size; `crop` `null` means `{x:0, y:0, w:1, h:1}`; the square's side is 1:
- crop size in pixels `cw = w·W`, `ch = h·H`; scale `s = 1 / min(cw, ch)`;
- picture size in squares: `iw = W·s`, `ih = H·s` → `width: iw·100%`, `height: ih·100%`;
- crop centre in squares: `cx = (x + w/2)·W·s`, `cy = (y + h/2)·H·s`;
- offset `ox = clamp(cx − 0.5, 0, iw − 1)`, `oy = clamp(cy − 0.5, 0, ih − 1)` → `left: −ox·100%`, `top: −oy·100%`.

Worked numbers (the tests use them):
- `W=384, H=512`, crop `{0.25, 0.25, 0.5, 0.5}`: `cw=192`, `ch=256`, `s=1/192`; `iw=2`, `ih=2.6667` → width `200%`, height `266.6667%`; `cx=1`, `cy=1.3333`; `ox=0.5`, `oy=0.8333` → left `−50%`, top `−83.3333%`.
- `W=512, H=512`, crop `{0.95, 0, 0.05, 1}`: `cw=25.6`, `ch=512`, `s=1/25.6`; `iw=ih=20` → `2000%`, `2000%`; `cx=19.5` → `ox = clamp(19, 0, 19) = 19`; `cy=10` → `oy=9.5` → left `−1900%`, top `−950%`.
- `W=384, H=512`, crop `null`: `s=1/384`; `iw=1`, `ih=1.3333` → `100%`, `133.3333%`; `ox=0`, `oy=0.1667` → left `0%`, top `−16.6667%`.

Values rounded to 4 decimals. Until the picture loads, the square shows the neutral fill (G3) and the `<img>` is invisible; a load error shows the no-photo fallback.

## Goals

| ID | Change |
|---|---|
| **G1** | **`cropFrame`** — new module `frontend/src/components/wardrobe/cropFrame.ts` with two exports: `cropFrameRaw(crop, W, H)` returning the unrounded numbers `{s, iw, ih, ox, oy}` of the formula above, and `cropFrame(crop, W, H)` returning `{width, height, left, top}` as CSS percentage strings rounded to 4 decimals from `cropFrameRaw` (SG414-B: properties are tested on the raw numbers, rounding only in the strings). |
| **G2** | **Gallery page** `frontend/src/routes/WardrobeGalleryPage.tsx`, route `/wardrobe` in `frontend/src/App.tsx` `<Routes>` only — **no menu, nav or link outside the Wardrobe pages points to it** (`NAV_DESTINATIONS` unchanged). Household exactly as `WardrobeAddPage.tsx` does (its household block, read it). **States:** households error → `role="alert"` as the add page; no household → the add page's text; probe `fetchWardrobePalette()` (`frontend/src/api/client.ts`, read its line) → loading *Loading…*; 404 → the same *Page not found* view as the add page (heading, *Back to catalog* link to `/`; **none of *Wardrobe/garment/photo/crop/clothing/clothes* in the DOM**; no garments request); other failure → `role="alert"` *Could not load this page.* + *Try again* (re-probes). Probe OK → heading *Your clothes*, a link *Add clothing* to `/wardrobe/add`, then the list from `GET /v1/wardrobe/garments?household_id=<h>` (new `fetchGarments(householdId)` in `client.ts`, additions only) and people from `fetchHouseholdUsers` (SG-411) for wearer names. List loading → *Loading clothes…*; list error → `role="alert"` *Could not load your clothes.* + *Try again* (re-requests); **empty** → *Nothing here yet.* and the *Add clothing* link; people failing → tiles show no wearer name, no alert. |
| **G3** | **Tiles** — a `<ul>`, one `<li>` per garment in API order, in a CSS grid: 2 columns at 375 px wide, `repeat(auto-fill, minmax(160px, 1fr))` from 600 px up (judgement; one rule). Each tile is **one link** to `/wardrobe/<id>` whose accessible name is the tile's caption (until W-d2 that route is undefined — say what the app shows there). Inside: a square box (`aspect-ratio: 1; position: relative; overflow: hidden`, neutral fill from a `tokens.css` role) with `role="img"` and `aria-label` = the caption; in it an `<img alt="" draggable={false}>` of `GET /v1/evidence/<evidence_id>/thumb/512?household_id=<h>` (`buildUrl`), `position: absolute`, hidden until `load`; on `load` its style is `cropFrame(photo.crop, naturalWidth, naturalHeight)`; on `error`, or when `photo` is `null`, no `<img>` is shown (and for `null`, none is rendered — no request) and the box shows the part's label in 13 px+ text. Under the box the **caption** — the name if set, else *<Part label> · <Main colour label>* (part labels from the add page's list, colour labels from `paletteLabel`, `frontend/src/components/wardrobe/palette.ts`) — and, when set and known, the wearer's display name. Text 13 px+, square corners, colours from `tokens.css` roles, focus visible with `.focus-ring`, the whole tile at least 44×44. Export the part list from one place (move `PARTS` out of `WardrobeAddPage.tsx` into `frontend/src/components/wardrobe/parts.ts` and import it in both pages — the add page's behaviour unchanged). |
| **G4** | **The add page's *Saved* state** gains a link *See your clothes* to `/wardrobe`, after *Add another*; focus stays on *Add another* (SG-411 T6). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-414-scratch/docker-config output/SG-414-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-414-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-414/docker.sock"
export TMPDIR="$PWD/output/SG-414-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-414/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-414-scratch/`. Never `/tmp`, for anything.** Every command from the repository root. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-414-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.**

## G7 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-414_fail.log` and `SG-414_pass.log`.

**`fetch` mock: route by URL and answer every URL the page calls** (palette, garments, users) — SG-411 had to patch six old mocks because a new request broke call-order assertions. Reuse the household and mock pattern of `frontend/src/routes/sg411-wardrobe-add-fields.sg411.test.tsx` (read it first). Feed the shapes the API really sends: palette `{"items": [...]}`; garments `{"items": [<as services/wardrobe.py:187-198>]}`; users a JSON array of `UserOut`; 404 `{"detail": "Not Found"}`. jsdom does not load images: fire `load` on the `<img>` after defining `naturalWidth` / `naturalHeight` on it (`Object.defineProperty`), and `error` for the fallback.

New `frontend/src/components/wardrobe/cropFrame.sg414.test.ts`:
- **T1** the three worked cases above, each field equal to 4 decimals.
- **T2** properties on `cropFrameRaw` (unrounded) over a grid of cases (crops at every corner and edge, `w`/`h` from 0.05 to 1, `W`,`H` in {384, 512}): the crop region always covers the square (`w·W·s ≥ 1 − 1e-9` and `h·H·s ≥ 1 − 1e-9`), the picture never leaves a gap (`0 ≤ ox ≤ iw − 1 + 1e-9`, `0 ≤ oy ≤ ih − 1 + 1e-9`), and the picture keeps its shape (`iw / ih = W / H` within 1e-9) — **no distortion**.

New `frontend/src/routes/sg414-wardrobe-gallery.sg414.test.tsx`:
- **T3** probe 404 → *Page not found*, link to `/`; none of the six words (case-insensitive) in `document.body.textContent`; garments fetch calls = 0.
- **T4** probe 500 → alert + *Try again* → palette calls = 2 → *Your clothes*.
- **T5** three garments — `A` named *Rain coat* with crop `{0.25,0.25,0.5,0.5}`; `B` unnamed `jacket`/`light-blue`, wearer the second user, crop `null`; `C` `shoes`/`white`, `photo: null` → three `li` in API order; captions *Rain coat*, *Jacket · Light blue*, *Shoes · White*; the wearer's name under `B`; each tile one link to `/wardrobe/<id>` named by its caption; `A`'s and `B`'s `img` `src` end `/v1/evidence/<ev>/thumb/512?household_id=<h>` (`<h>` = the mocked household's id — `sg411`'s mock uses `h1`); each box has `role="img"` with `aria-label` equal to its caption and `overflow: hidden` in its style; **before `load` each `img` is hidden** (assert the hiding attribute or style you chose); after `load` with natural 384×512, `A`'s style equals `cropFrame({0.25,0.25,0.5,0.5}, 384, 512)` and `B`'s equals `cropFrame(null, 384, 512)`; `C` renders no `img` and shows *Shoes*.
- **T6** an `img` `error` → that tile shows its part label and no visible `img`.
- **T7** empty list → *Nothing here yet.* and a link *Add clothing* to `/wardrobe/add`.
- **T8** garments 500 → *Could not load your clothes.* + *Try again* → garments calls = 2; users 500 → tiles render, no wearer name, no `role="alert"`.
- **T9** no link to `/wardrobe` anywhere in the rendered `App` at `/` (render `App`, query every `a[href]`), as SG-409 T3 does.
- **T10** add page *Saved* → a link *See your clothes* to `/wardrobe`; `document.activeElement` is still *Add another*.

**jsdom has no layout (SG414-B):** the grid columns at 375/600 px, `aspect-ratio`, the 44×44 tile and `:focus-visible` cannot be measured here — assert only that the grid rule and the box style are present (class or inline style named), and say in the report that W-e's shots prove them.

**SG-409's and SG-411's tests stay unchanged and pass.** Commits `SG-414 G7: tests`, `SG-414 G1-G4: …`. PASS twice.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file (only the known `App.household-nav.test.tsx` error is allowed in a whole-tree run), `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), `*sg414*`, `*sg411*`, `*sg409*` **twice**. Logs `docs/worklogs/SG-414_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **95 files / 684 tests before this slice** (SG-411's measured gate; SG-413 changed no code) **+ the 2 new files and their tests, 0 failed**. **For every old test that now fails: file, test name, first assertion, one line why.** No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps**.
- **A2** — Each G1–G4 done with its **exact** file and line (not `~`); every premise in this packet confirmed or falsified (named) — in particular the garment shape, the three worked cases, the household block and probe lines you reused.
- **A3** — FAIL log: T1–T8 and T10 fail before the change (**T9 is a guard that passes before — no link to `/wardrobe` exists yet; say so**), each failure's kind named (an import error of a not-yet-existing module counts as FAIL only where the module does not exist yet — say which); all PASS after, twice.
- **A4** — Gate exact counts; zero old failures, or each fixed in product code and named; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-414-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like a stretched crop, a gap at a tile edge, a garments request while the switch is off, a Wardrobe word on the 404 page, a menu link to `/wardrobe`, an image request for a garment without a photo, a broken image left showing, lost focus on *Add another*, a changed add-page behaviour. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** new `frontend/src/components/wardrobe/cropFrame.ts`, `frontend/src/components/wardrobe/parts.ts`, `frontend/src/routes/WardrobeGalleryPage.tsx`; `frontend/src/routes/WardrobeAddPage.tsx` (import `PARTS` from `parts.ts`; G4 only); `frontend/src/App.tsx` (one import, one `<Route>`); `frontend/src/api/client.ts` (`fetchGarments` and its type — additions only); `frontend/src/theme/tokens.css` (additions only, if the grid needs a class — say what and why); the two new test files; `docs/worklogs/SG-414*`; `output/SG-414-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every existing route, the nav, every existing `client.ts` function's behaviour and messages, every W-c state, sentence and save body.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written (its `mkdir`, `export`, `echo`, `ls`, `curl`, `git`) and the end health `curl`, `date`, `rg`, the `make` frontend gate, `npx vitest` on named files, `eslint`, the build into scratch, `rm -rf output/SG-414-scratch` (exactly that path), git by exact path, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈650 s (`UNVERIFIED — my estimate`: SG-411 did one page form, a client addition, a component fix and 25 tests in 545 s; this is one new page, two small modules and ≈10 tests). Order: G0, G7 tests (FAIL), G1, G2–G4, PASS, G8.

## Report

Destination: `docs/worklogs/SG-414_report.md`, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD; then engine elapsed against ≈650 s and every phase's seconds; each change with its exact file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-414`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-414 | Report: docs/worklogs/SG-414_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
