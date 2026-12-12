# SG-416 — W-d2: hidden viewer `/wardrobe/:id` — the crop large and undistorted, *Show whole photo*, every field with its source, *Edit*, *Back to clothes*; any 404 → *Page not found*

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe/:id`, states listed in G2); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (W-e photographs every Wardrobe screen); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.76.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Slices: W-d), D76, D77; plan `docs/plans/2026-12-11-w-d-slicing.md` (W-d2 row); reviews SG416-A/B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

W-d1 (SG-414) built the hidden gallery `frontend/src/routes/WardrobeGalleryPage.tsx`; each tile links to `/wardrobe/<id>`, which today matches no route in `frontend/src/App.tsx` (expected `:192-195` holds only `/wardrobe/add` and `/wardrobe`). W-d2 is the page behind that link. The editor is W-d4; filters and the shared choice groups are W-d3.

**Premises (hypotheses — confirm or falsify each, by file and line):**
- `GET /v1/wardrobe/garments/{id}?household_id=<h>` (`backend/app/api/v1/wardrobe.py:90-99`) returns one garment as `_garment_to_dict` builds it (`backend/app/services/wardrobe.py:160-198`): `id, display_name, part, colour, colour2, size, wearer_id, photo: {evidence_id, crop} | null, sources, version`. `sources` holds a key only for a value that has one: `colour`, `colour2`, `size`, `wearer_id`, `photo`, `crop` (`:171-184`); its values are assertion source types — `user` for everything W-c writes (`:238`). `display_name` and `part` carry no source key.
- 404 bodies (`detail`): `Not Found` when the switch is off (`wardrobe.py:20-22`); `Garment not found` for an unknown id, another household's id, or a non-clothing item (`wardrobe.py:98`, `services/wardrobe.py:540-551`); `Household not found` (`services/wardrobe.py:543`).
- `apiGet` throws a plain `Error` with no status (`frontend/src/api/client.ts:46-50`), so it cannot tell a 404 from a 500 — the viewer needs a status-carrying fetch (G2).
- The gallery's caption rule (`garmentCaption`, `WardrobeGalleryPage.tsx:25-30`) is private to that file; `partLabel` exists (`frontend/src/components/wardrobe/parts.ts:16`); colour labels and fills from `paletteLabel` / `paletteFill` (`frontend/src/components/wardrobe/palette.ts:29,34`); the square tile frame is `cropFrame` (`frontend/src/components/wardrobe/cropFrame.ts`).
- **I110 (found by the Architect reading SG-414's code):** the gallery's households-error and no-household states are headed *Add clothing* (`WardrobeGalleryPage.tsx:199` and `:208`, blocks `:196-212`; the *Add clothing* link at `:258` is right and stays) — copied from the add page; they should read *Your clothes*.

**The large photo (judgement, review-checked):** the tile's `cropFrame` covers a square, which cuts the sides off any non-square crop. The viewer shows the **whole crop, exactly**, in a box shaped like the crop. `cropView(crop, W, H)` — `W`, `H` the picture's natural size; `crop` `null` means `{x:0, y:0, w:1, h:1}`:
- `aspect = (w·W) / (h·H)` — the box's `aspect-ratio`;
- the picture inside the box, `position: absolute`: `width = 100/w %`, `height = 100/h %`, `left = −100·x/w %`, `top = −100·y/h %`.
Because the box has the crop's pixel shape, the picture keeps its own shape (`(width·boxW)/(height·boxH) = W/H`) and the crop fills the box edge to edge — no distortion, no gap.
Worked numbers (the tests use them; 4 decimals):
- `W=384, H=512`, crop `{0.25,0.25,0.5,0.5}`: `aspect = 192/256 = 0.75`; width `200%`, height `200%`, left `−50%`, top `−50%`.
- `W=512, H=512`, crop `{0.95,0,0.05,1}`: `aspect = 25.6/512 = 0.05`; width `2000%`, height `100%`, left `−1900%`, top `0%`.
- `W=384, H=512`, crop `null`: `aspect = 0.75`; width `100%`, height `100%`, left `0%`, top `0%`.
**Degenerate input (SG416-A/B):** a crop with `w ≤ 0` or `h ≤ 0`, `x < 0` or `y < 0`, `x + w > 1 + 1e-9` or `y + h > 1 + 1e-9`, or `W ≤ 0` / `H ≤ 0`, would divide by zero or leave a gap — treat the crop as `null` (the whole picture); with `W` or `H ≤ 0` the image stays hidden and the box keeps its square. The crop box never saves below 0.05 (SG-409/411), so this is a guard, not a path the walk reaches.
**Bounds:** the box is `width: 100%` with `max-width: min(480px, calc(70vh * <aspect>))` so neither side passes 480 px wide or 70 vh tall — a thin strip stays a thin strip, smaller, never stretched (judgement, uncalibrated). Until the picture loads the box is a square with the neutral fill and the `<img>` is hidden; a load error shows the part label in the box, as the tile does.

## Goals

| ID | Change |
|---|---|
| **G1** | **`cropView`** — new module `frontend/src/components/wardrobe/cropView.ts`: `cropViewRaw(crop, W, H)` → unrounded `{aspect, width, height, left, top}` (numbers, the last four in percent units), and `cropView(crop, W, H)` → `{aspect: number, width, height, left, top}` with the four as CSS percentage strings rounded to 4 decimals from `cropViewRaw`. **Shared caption:** move `garmentCaption` out of `WardrobeGalleryPage.tsx` into new `frontend/src/components/wardrobe/caption.ts` (export it; same rule, same output) and import it in the gallery — the gallery's behaviour unchanged. |
| **G2** | **Viewer page** `frontend/src/routes/WardrobeViewerPage.tsx`, route `/wardrobe/:id` in `frontend/src/App.tsx` `<Routes>` only (one import, one `<Route>`; **no menu, nav or link outside the Wardrobe pages points to it**; `NAV_DESTINATIONS` unchanged). Household exactly as the gallery does. **States:** households error → `role="alert"` as the gallery, heading *Your clothes*; no household → the gallery's text; probe `fetchWardrobePalette()` → *Loading…*; probe 404 → the same *Page not found* view (heading, *Back to catalog* link to `/`; **none of *Wardrobe/garment/photo/crop/clothing/clothes* in the DOM**; no garment request); probe other failure → `role="alert"` *Could not load this page.* + *Try again* (re-probes). Probe OK → new `fetchGarment(householdId, id)` in `client.ts` (additions only), **status-carrying**: `{notFound: true, detail}` on **any** 404 (`detail` the body's string or `null`), the garment on 200, throws on anything else. Garment loading → *Loading…*; **404 with `detail` `Not Found`** (the switch went off between the probe and this request) → the plain *Page not found* view above (none of the six words); **any other 404** (`Garment not found`, `Household not found` — the switch is on, so naming the section is safe) → heading *Page not found*, text *This item is not in your clothes.*, a link *Back to clothes* to `/wardrobe` (SG416-A); other failure → `role="alert"` *Could not load this item.* + *Try again* (re-requests); people from `fetchHouseholdUsers` (failure → no alert, wearer shown as below). |
| **G3** | **The view.** Heading (`h1`) = `garmentCaption(g)`. **Photo:** `photo` `null` → a square box with the part label, no `<img>`, no request, no *Show whole photo*. Otherwise the crop box of § The large photo with `role="img"` and `aria-label` = the caption, an `<img alt="" draggable={false}>` of `GET /v1/evidence/<evidence_id>/thumb/512?household_id=<h>` (`buildUrl`), hidden until `load`; on `load` the box's `aspect-ratio` and the image's style from `cropView(photo.crop, naturalWidth, naturalHeight)`; on `error` the part label, no visible image. **Show whole photo:** a `<button aria-pressed>` shown only when `photo.crop` is not `null`; pressed → the whole picture (`width: 100%`, `height: auto`, max-width 480 px, no clipping) with `alt` = *Whole photo: <caption>*; its label stays *Show whole photo* and `aria-pressed` carries the state (judgement). **Fields:** a `<dl>`, in this order, each `<dt>` label and `<dd>` value: *Name* (`display_name` or *Not set*), *Part* (`partLabel`), *Main colour*, *Second colour* (label from `paletteLabel` with a 16×16 square of `paletteFill` **beside** the text, `aria-hidden`, a 1 px border from a `tokens.css` role so a white or black fill shows — colour never the only cue, never text on the fill (I109's rule); unset → *Not set*), *Size* (or *Not set*), *Who wears it* (the person's `display_name`; `null` → *Unassigned*; an id not in the people list, or people failed → *Someone not in this household's list* — judgement), *Photo* (*Yes* / *No photo*). **Source:** under each value whose `sources` key exists (`colour`, `colour2`, `size`, `wearer_id`, `photo`), a 13 px line in a muted `tokens.css` role: `user` → *You entered*; any other value → *From: <value>*. No source key → no line. **Actions:** a link *Edit* to `/wardrobe/<id>/edit` (W-d4 builds it; until then that path matches no route — say what the app shows) and a link *Back to clothes* to `/wardrobe`. Text 13 px+, square corners, colours from `tokens.css` roles, focus visible with `.focus-ring`, every link and button at least 44×44. |
| **G4** | **I110:** the gallery's households-error and no-household headings read *Your clothes* (`WardrobeGalleryPage.tsx`, those two `h1` only). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-416-scratch/docker-config output/SG-416-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-416-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-416/docker.sock"
export TMPDIR="$PWD/output/SG-416-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-416/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-416-scratch/`. Never `/tmp`, for anything.** Every command from the repository root. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-416-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.**

## G7 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-416_fail.log` and `SG-416_pass.log`.

**`fetch` mock: route by URL and answer every URL the page calls** (palette, the garment, users, the thumbnail is an `<img>` and is not fetched). Reuse the household mock, the `useAssets` mock and the `okJson` helper of `frontend/src/routes/sg414-wardrobe-gallery.sg414.test.tsx` (read it first; household id `h1`). Render the page inside a `MemoryRouter` at `/wardrobe/<id>` with `<Routes><Route path="/wardrobe/:id" …/></Routes>`. Feed the shapes the API really sends: palette `{"items": [...]}`; garment as `services/wardrobe.py:186-198`; users a JSON array of `UserOut`; 404 `{"detail": "Not Found"}` / `{"detail": "Garment not found"}`. jsdom does not load images: fire `load` on the `<img>` after defining `naturalWidth` / `naturalHeight` (`Object.defineProperty`), and `error` for the fallback.

New `frontend/src/components/wardrobe/cropView.sg416.test.ts`:
- **T1** the three worked cases, each field equal to 4 decimals (aspect as a number to 1e-9); crops `{0.2,0.2,0,0.5}` and `{0.6,0,0.5,1}` (past the right edge) at 384×512 each equal `cropView(null, 384, 512)` (the degenerate guard), every value finite.
- **T2** properties on `cropViewRaw` over a grid (crops at every corner and edge, `w`/`h` from 0.05 to 1, `W`,`H` in {384, 512}): the crop fills the box exactly (`w·width/100 = 1` and `h·height/100 = 1` within 1e-9), no gap (`left ≤ 0`, `top ≤ 0`, `left + width ≥ 100 − 1e-9`, `top + height ≥ 100 − 1e-9`), and the picture keeps its shape (`(width·aspect)/height = W/H` within 1e-9, box height 1, box width `aspect`) — **no distortion**.
- **T3** `garmentCaption` from `caption.ts`: a named garment → its name; unnamed `jacket`/`light-blue` → *Jacket · Light blue*; blank name `"  "` → *Part · Colour* (the gallery's rule, unchanged).

New `frontend/src/routes/sg416-wardrobe-viewer.sg416.test.tsx`:
- **T4** probe 404 → *Page not found*, link to `/`; none of the six words (case-insensitive) in `document.body.textContent`; garment fetch calls = 0.
- **T5** probe OK, garment 404 `Not Found` → *Page not found*, link *Back to catalog* to `/`, none of the six words; garment 404 `Garment not found` → *Page not found*, *This item is not in your clothes.*, link *Back to clothes* to `/wardrobe`, no *Edit* link.
- **T6** probe 500 → alert + *Try again* → palette calls = 2; garment 500 → *Could not load this item.* + *Try again* → garment calls = 2.
- **T7** garment `A`: *Rain coat*, `jacket`, `colour` `navy`, `colour2` `white`, `size` `M`, wearer the second user, crop `{0.25,0.25,0.5,0.5}`, `sources` `{colour: user, colour2: user, size: user, wearer_id: user, photo: user, crop: user}` → `h1` *Rain coat*; the `img` `src` ends `/v1/evidence/<ev>/thumb/512?household_id=h1`; hidden before `load`; after `load` at 384×512 the box's aspect-ratio and the image's width/height/left/top equal `cropView({0.25,0.25,0.5,0.5}, 384, 512)`; the box has `role="img"`, `aria-label` *Rain coat*, `overflow: hidden`; every `dt`/`dd` pair in order with values *Rain coat*, *Jacket*, *Navy*, *White*, *M*, the second user's name, *Yes*; *You entered* under each of the five sourced values and not under *Name* or *Part* (count = 5); *Edit* → `/wardrobe/A/edit`; *Back to clothes* → `/wardrobe`.
- **T8** *Show whole photo*: `aria-pressed="false"`; click → `"true"` and an `img` with `alt` *Whole photo: Rain coat* and no crop style (`left`/`top` unset); click again → `"false"`, the crop view back. Garment `B` with crop `null` → no *Show whole photo* button.
- **T9** garment `C`: unnamed `shoes`/`white`, no `colour2`/`size`/wearer, `photo: null`, `sources` `{colour: user}` → `h1` *Shoes · White*; no `img`; the box shows *Shoes*; *Second colour* and *Size* *Not set*; *Who wears it* *Unassigned*; *Photo* *No photo*; *You entered* count = 1; no *Show whole photo*.
- **T10** wearer id not in the people list → *Someone not in this household's list*; users 500 → the page renders, no `role="alert"`, the same text; a `sources.colour` of `import` → *From: import*.
- **T11** an `img` `error` → the box shows the part label, no visible `img`.
- **T12** the gallery (I110): households error → `h1` *Your clothes*; no household → `h1` *Your clothes*.
- **T13** no link to `/wardrobe/` paths anywhere in the rendered `App` at `/` (render `App`, query every `a[href]`), as SG-414 T9 does — a guard that passes before; say so.

**jsdom has no layout:** the box's measured size at 375/1440 px, the 480 px / 70 vh bounds, the 44×44 targets and `:focus-visible` cannot be measured here — assert only that the values are set, and say in the report that W-e's shots prove them. **jsdom's CSS parser may drop `aspect-ratio` or a nested `min(calc())` from `element.style` (SG416-B; SG-414's tests never asserted it):** also put the numbers on the box as `data-aspect` (the aspect, 4 decimals) and assert that attribute; assert `style.aspectRatio` / `max-width` only if a first run shows jsdom keeps them, and say which you asserted. A test that cannot read the value is not a STOP — name it as unproven in A6.

**SG-409's, SG-411's and SG-414's tests stay unchanged and pass** (SG-414's move of `garmentCaption` must not change one assertion). Commits `SG-416 G7: tests`, `SG-416 G1-G4: …`. PASS twice.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file (only the known `App.household-nav.test.tsx` error is allowed in a whole-tree run), `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then `npx vitest run` from `frontend/` on the named files matching `sg416`, `sg414`, `sg411`, `sg409` (enumerate them with `rg --files frontend/src | rg 'sg41[46]|sg409|sg411'` and list them) **twice**. Logs `docs/worklogs/SG-416_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **97 files / 697 tests before this slice** (SG-414's measured gate; SG-415 changed no code) **+ the 2 new files and their tests, 0 failed**. **For every old test that now fails: file, test name, first assertion, one line why.** No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps and written as seconds** (SG-414 lost 2 points giving stamp offsets).
- **A2** — Each G1–G4 done with its **exact** file and line (not `~`); every premise in § Why confirmed or falsified (named) — in particular the garment shape and `sources` keys, the three 404 `detail`s, `apiGet`'s missing status, the three worked cases, and the I110 lines.
- **A3** — FAIL log: T1–T12 fail before the change (**T13 is a guard that passes before — say so**), each failure's kind named (an import error of a not-yet-existing module counts as FAIL only where the module does not exist yet — say which); all PASS after, twice.
- **A4** — Gate exact counts; zero old failures, or each fixed in product code and named; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-416-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like a stretched or cut crop, a gap at the box edge, a garment request while the switch is off, a Wardrobe word on any not-found page, a 404 shown as an error (or a 500 as not found), a menu link to a Wardrobe page, an image request for a garment without a photo, a broken image left showing, a source line under a field with no source, a missing *Not set* / *Unassigned*, a colour shown only as a fill, a changed gallery caption, the I110 heading still *Add clothing*. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD); **the publish block below quoted in the report as run** (SG-414 lost 2 points saying "below" with no block). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** new `frontend/src/components/wardrobe/cropView.ts`, `frontend/src/components/wardrobe/caption.ts`, `frontend/src/routes/WardrobeViewerPage.tsx`; `frontend/src/routes/WardrobeGalleryPage.tsx` (import `garmentCaption`; G4's two headings only); `frontend/src/App.tsx` (one import, one `<Route>`); `frontend/src/api/client.ts` (`fetchGarment`, its result type, and `sources`/`version` added to `WardrobeGarment` as optional fields — additions only); `frontend/src/theme/tokens.css` (additions only, if needed — say what and why); the two new test files; `docs/worklogs/SG-416*`; `output/SG-416-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every existing route, the nav, every existing `client.ts` function's behaviour and messages, every W-c and W-d1 state, sentence, caption and request.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written (its `mkdir`, `export`, `echo`, `ls`, `curl`, `git`) and the end health `curl`, `date`, `rg`, the `make` frontend gate, `npx vitest` on named files, `eslint`, the build into scratch, `rm -rf output/SG-416-scratch` (exactly that path), git by exact path, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈550 s (`UNVERIFIED — my estimate`: SG-414, one new page, two small modules and 13 tests, took 485 s by the wrapper; this is one page, two small modules, a client addition and ≈13 tests). Order: G0, G7 tests (FAIL), G1, G2–G4, PASS, G8.

## Report

Destination: `docs/worklogs/SG-416_report.md`, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD; then engine elapsed against ≈550 s and every phase's seconds; each change with its exact file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-416`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-416 | Report: docs/worklogs/SG-416_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
