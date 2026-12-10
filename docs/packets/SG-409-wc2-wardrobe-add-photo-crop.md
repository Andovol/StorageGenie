# SG-409 — W-c2: hidden page `/wardrobe/add` — photo pick, upload, hand-built crop box

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (W-e photographs every Wardrobe screen); component tests only, plus one backend test.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.75.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design `docs/plans/2026-12-05-p2-wardrobe-design.md` § Fields: photo = original + crop rectangle as numbers), D72; plan `docs/plans/2026-12-10-w-c-slicing.md` (W-c2 row, "Crop frame"); reviews SG409-A/B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The Wardrobe add flow starts here: a page nobody can reach from the menu, `/wardrobe/add`. It first asks `GET /v1/wardrobe/palette` (`backend/app/api/v1/wardrobe.py:50`); that route answers **404 while the switch `sg_wardrobe_enabled` is off** (`:20-22`), and then the page shows a plain *not found* page with no hint of a Wardrobe. With the switch on, the user picks or takes one photo, it uploads through the existing `uploadEvidence` (`frontend/src/api/client.ts:181-196`, `POST /v1/evidence`: stores the file, no job, no provider), and the user marks a crop rectangle on the whole photo. The page ends holding `{evidence_id, crop}` — `crop` is `{x, y, w, h}`, fractions 0–1 of the **upright** photo, or `null` for the whole photo. **No save in this slice** (W-c3 adds the fields and the save).

**The crop frame, settled by construction (SG409-A):** the page shows the server's **512 thumbnail** (`GET /v1/evidence/{id}/thumb/512?household_id=<h>`, `backend/app/api/v1/evidence.py:167-179`), never the picked file. The server makes every thumbnail from the EXIF-transposed image and saves it as JPEG with the EXIF block emptied (`backend/app/services/evidence_service.py:122`, `:138-158`, `exif=b""`), so the picture on screen is already upright and carries no orientation tag — fractions of the displayed picture are fractions of the upright image, in any browser; HEIC uploads also display (a browser cannot draw HEIC; the thumbnail is JPEG). **Do not display a local object URL of the file.** A thumbnail that fails to load (thumbnails are best-effort) shows the photo-error state below.

**Status codes are not reachable today (SG409-A):** `apiGet` and `uploadEvidence` throw a plain `Error(message)`, so 404 vs other errors, and 413 vs 422, cannot be told apart. Add what is needed in `client.ts` **without changing any existing caller's behaviour or message**: a new `fetchWardrobePalette()` that returns a not-found result on 404 and throws on any other failure; and `uploadEvidence` throws an `Error` subclass carrying `status` (same message as today).

## Goals

| ID | Change |
|---|---|
| **G1** | **Route.** `/wardrobe/add` in `frontend/src/App.tsx` `<Routes>` only — **no menu, nav or link anywhere points to it** (`NAV_DESTINATIONS` unchanged). Page `frontend/src/routes/WardrobeAddPage.tsx`, inside the existing `PageContainer` (form width), household from `useHouseholdContext` exactly as `frontend/src/routes/CapturePage.tsx:10-44` does (households error → `role="alert"`; none → the same no-household text). |
| **G2** | **Probe states.** Loading: a neutral *Loading…* line, nothing else. 404: heading *Page not found* and a link *Back to catalog* to `/`; **the words *Wardrobe*, *garment*, *photo* and *crop* appear nowhere in the DOM in this state**, and no upload control exists. Other failure (5xx, network): `role="alert"` *Could not load this page.* and a *Try again* button that re-asks. Probe OK: heading *Add clothing* and the photo picker. |
| **G3** | **Photo pick and upload.** A real `<input type="file" accept="image/*" capture="environment">` with a visible label *Take or choose a photo* (keyboard-focusable; reuse the existing file-pick styling in `tokens.css` if one fits — name it). Picking a file uploads it at once with `uploadEvidence(householdId, file)`; while uploading the picker is disabled and a `role="status"` line reads *Uploading…*. Errors (`role="alert"`, picker enabled again): **413** → *This photo is too large to upload. Choose a smaller one.*; **422** → *This file could not be read as a photo. Choose another.*; anything else → *Upload failed. Try again.* (no server text shown for these three). Success → the photo with the crop box (G4), crop `null`, and a *Choose another photo* control that re-picks; a new photo resets the crop to `null`. The thumbnail's `onError` → `role="alert"` *This photo could not be shown. Choose another.* |
| **G4** | **The crop box** — new `frontend/src/components/wardrobe/CropBox.tsx`, props `src`, `value: Crop \| null`, `onChange(next: Crop \| null)`; `Crop = {x, y, w, h}` exported from it. Built by hand with pointer events, **no new dependency**: the picture shown whole (`max-width: 100%`, height auto); the photo area has `touch-action: none`; `setPointerCapture` on pointer down; `pointerup` and `pointercancel` both end a drag. Pointer down on the picture outside the rectangle starts a new rectangle from that point; drag inside it moves it; four corner handles resize. Every coordinate is converted with the picture's **live** `getBoundingClientRect()` at each move (never cached; never `naturalWidth`), so a window resize changes nothing stored. **Rules (judgement, easy to change):** clamp to the picture; `x ≥ 0`, `y ≥ 0`, `x + w ≤ 1`, `y + h ≤ 1`; minimum `w` and `h` 0.05; `x`/`y` rounded to nearest at 4 decimals, then `w`/`h` rounded **down** at 4 decimals and capped at `1 − x` / `1 − y` (so a rectangle at the edge has `x + w` equal to 1 within 1e-9 and never above it). Interaction is disabled until the picture's `load` fires. The `<img>` sets `draggable={false}` and the photo area prevents `dragstart`, so the browser's native image drag never takes the pointer (SG409-B). **Keyboard (real controls):** *Add crop* button (shown when `value` is null) → `{x:0.1, y:0.1, w:0.8, h:0.8}`; the rectangle is focusable (`tabIndex=0`, `aria-label="Crop area"`), arrows move it by 0.01, Shift+arrows by 0.1; each corner handle is a native `<button>` with an `aria-label` naming its corner, arrows on a focused handle move that corner by 0.01 (Shift 0.1); *Use whole photo* button (shown when `value` is set) → `null`. Handles and buttons: at least 24×24 CSS px hit area, 44×44 on touch layouts if it fits (`lang/frontend.md` § Targets); focus visible (`.focus-ring` or the existing focus style — name it). Colours only from `tokens.css` roles; square corners; a dimmed scrim outside the rectangle is allowed (one focal interaction, `lang/frontend.md` § Craft). |
| **G5** | **The page holds the result.** `WardrobeAddPage` keeps `{evidence_id, crop}` in state for W-c3; it shows no numbers. Nothing is saved, no garment request is made. |
| **G6** | **Server frame proof (backend test only, no product change).** New `backend/tests/test_sg409_exif_thumbnail.py`: upload a 640×480 JPEG whose EXIF orientation is 6 (build it as `jpeg_bytes(with_gps=True)` in `backend/tests/test_evidence_upload.py:76-88` does, orientation alone is enough) through `POST /v1/evidence`; the 512 thumbnail's decoded size is **384×512** (portrait — the transposed frame; derivation: 480×640 scaled to fit 512 → 384×512) and its EXIF has no orientation tag (`0x0112` absent). **Pixels, not only size (SG409-B):** make the source asymmetric — left half (x < 320) red, right half blue — so orientation 6 (display = rotate 90° clockwise) puts red on **top**: assert the thumbnail's pixel at (192, 64) is red-dominant and at (192, 448) blue-dominant (JPEG: compare channels, not exact values). Reuse that file's fixture pattern (`get_db` override, scratch storage). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-409-scratch/docker-config output/SG-409-scratch/logs output/SG-409-scratch/pytest output/SG-409-scratch/db
export DOCKER_CONFIG="$PWD/output/SG-409-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-409/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-409-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-409-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-409-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-409-scratch/storage"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-409/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-409-scratch/`. Never `/tmp`, for anything.** **Working directory:** every command from the repository root — **the one exception: the backend pytest command starts `cd backend &&`**, with the scratch variables above exported as absolute paths. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-409-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.**

## G7 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-409_fail.log` and `SG-409_pass.log`.

New `frontend/src/routes/sg409-wardrobe-add.sg409.test.tsx` (page) and `frontend/src/components/wardrobe/CropBox.sg409.test.tsx` (component). jsdom has no layout: mock the picture's `getBoundingClientRect` (e.g. left 10, top 20, width 400, height 300) and fire `load` on it. If jsdom lacks `PointerEvent` or `setPointerCapture`, add the smallest stub **inside the test file** (say which) — never in `test-setup.ts`. Feed `fetch` the shapes the API really sends: palette `{"items": [...]}` (`backend/app/api/v1/wardrobe.py:52`), 404 body `{"detail": "Not Found"}`, upload body as `backend/app/api/v1/evidence.py:105-112` returns, 413/422 bodies with a `detail` string.

- **T1** probe 404 → *Page not found*, link to `/`; none of *Wardrobe/garment/photo/crop* in `document.body.textContent` (case-insensitive); no `input[type=file]`.
- **T2** probe 500 → alert + *Try again*; clicking it re-requests the palette (fetch call count 2), and on OK shows *Add clothing*.
- **T3** probe OK → *Add clothing*, the file input has `accept="image/*"` and `capture="environment"`; **no link to `/wardrobe/add` exists in the rendered `App`** (render `App` at `/` and query every `a[href]`).
- **T4** upload: choose a file → exactly one `POST` to `/v1/evidence?household_id=<h>` with `FormData` field `file`; *Uploading…* and a disabled input while pending; on success an `img` whose `src` ends `/v1/evidence/<id>/thumb/512?household_id=<h>`; **no `blob:` URL anywhere**.
- **T5** upload 413, 422, 500 → each its exact sentence from G3; the input enabled again; no `img`.
- **T6** thumbnail `error` event → *This photo could not be shown. Choose another.*
- **T7** CropBox drawing: with the mocked rect, pointer down at (110, 95), move to (310, 245), up → `onChange({x:0.25, y:0.25, w:0.5, h:0.5})` (derivation: (110−10)/400, (95−20)/300, 200/400, 150/300).
- **T8** clamping: a drag past the right/bottom edge ends at `x+w` and `y+h` equal to 1 within 1e-9 — run it once from (110, 95) and once from a start whose fraction does not terminate (rect height 300, start y at top + 100 → `y` 0.3333); a tiny drag gives `w = h = 0.05`; no value ever `< 0` or sum `> 1` (assert on every `onChange` call recorded).
- **T9** move and resize: drag inside an existing `{0.25,0.25,0.5,0.5}` by (+40, +30) px → `{x:0.35, y:0.35, w:0.5, h:0.5}`; drag the bottom-right handle by (+40, +30) → `{x:0.25, y:0.25, w:0.6, h:0.6}`.
- **T10** live rect: (a) pointer down at (110, 95) with the 400×300 rect, **then** change the mocked rect to 800×600 (left/top unchanged) before the move, move to (610, 470), up. The start is converted with the rect live at pointer down, the end with the rect live at the move: start (110−10)/400 = 0.25, (95−20)/300 = 0.25; end (610−10)/800 = 0.75, (470−20)/600 = 0.75 → `{x:0.25, y:0.25, w:0.5, h:0.5}`; a rect cached at pointer down would give end 1.5 → clamped `w = h = 0.75`, so the assertion catches caching. (b) With the 800×600 rect from the start, pointer down at (210, 170), move to (610, 470), up → the same `{x:0.25, y:0.25, w:0.5, h:0.5}` (derivation: T7's offsets from the rect's corner, ×2).
- **T11** keyboard: *Add crop* → `{0.1,0.1,0.8,0.8}`; ArrowRight on the area → `x` 0.11; Shift+ArrowDown → `y` 0.2; ArrowLeft on the top-left handle changes `x` and `w` together (right edge fixed); *Use whole photo* → `null`; every handle is a `button` with an accessible name.
- **T12** before `load`, a pointer drag produces no `onChange`.
- **T13** `pointercancel` mid-drag ends the drag (a later move produces no `onChange`).
- **T14** a new photo after a crop resets the page's crop to `null` (the box shows *Add crop*).
- **T15** existing callers: `uploadEvidence`'s thrown message for a 413 is the same string as before this slice (today's message is built at `frontend/src/api/client.ts:192-193`: `parseRfc9457(b, \`Upload failed: ${r.status}\`)` — with a `detail` in the body the message is that detail), and the error carries `status === 413`.
- **G6's backend test** (`cd backend && python -m pytest -q tests/test_sg409_exif_thumbnail.py`): passes before and after — it proves an existing behaviour, so a FAIL before is a finding (report it, do not change product code for it).

Commits `SG-409 G7: tests`, `SG-409 G1-G5: …`. PASS twice.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file (only the known `App.household-nav.test.tsx` error is allowed in a whole-tree run), `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), `*sg409*` **twice**, `cd backend && python -m pytest -q tests/test_sg409_exif_thumbnail.py tests/test_evidence_upload.py`, `ruff check backend/tests/test_sg409_exif_thumbnail.py`. Logs `docs/worklogs/SG-409_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **91 files / 639 tests before this slice + the new ones, 0 failed** (`UNVERIFIED — SG-381's count; later slices may have added tests — report the measured base`). **For every old test that now fails: file, test name, first assertion, one line why.** This packet removes no behaviour, so an old failure is a defect of this slice: fix the product code, not the test. No full backend suite (no backend product byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — Each G1–G6 done with file and line; every premise in this packet confirmed or falsified (named).
- **A3** — FAIL log: T1–T15 fail before the change, each failure's kind named (an import error of a not-yet-existing module counts as FAIL only for files that do not exist yet — say which); all PASS after, twice.
- **A4** — Gate exact counts; zero old failures, or each fixed in product code and named; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted: only files in the ceiling. No dependency, lockfile, backend product, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-409-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like a menu link to the page, a Wardrobe word on the 404 page, an upload control on the 404 page, a local `blob:` picture, a crop outside the picture, a sum over 1, a crop under 0.05, a fraction computed from a stale rect, a drag before load, a stuck drag after cancel, a crop kept across a new photo, a changed message for an old caller, a thumbnail not upright. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/App.tsx` (one import, one `<Route>`); `frontend/src/api/client.ts` (`fetchWardrobePalette`, the `status`-carrying error for `uploadEvidence` only); new `frontend/src/routes/WardrobeAddPage.tsx`; new `frontend/src/components/wardrobe/CropBox.tsx`; the two new frontend test files; new `backend/tests/test_sg409_exif_thumbnail.py`; `docs/worklogs/SG-409*`; `output/SG-409-scratch/`. A CSS addition only in `frontend/src/theme/tokens.css` if the crop box needs one (say what and why). Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every existing route, the nav, every existing `client.ts` function's behaviour and messages, the capture page, the import dialog.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight, `date`, `rg`, the `make` frontend gate, `npx vitest` on named files, `eslint`, the build into scratch, the named backend pytest command, `ruff`, `rm -rf output/SG-409-scratch` (exactly that path), git by exact path, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker build, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; backend test command **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈800 s (`UNVERIFIED — my estimate`: SG-381 took 270 s for three edited files and 5 tests; this is two new files, two edits, 15 component tests and one backend test). Order: G0, G7 tests (FAIL), G1–G6, PASS, G8.

## Report

Destination: `docs/worklogs/SG-409_report.md`, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD; then engine elapsed against ≈800 s and every phase's seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-409`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-409 | Report: docs/worklogs/SG-409_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
