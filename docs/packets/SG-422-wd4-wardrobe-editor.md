# SG-422 — W-d4: the hidden garment editor `/wardrobe/:id/edit` — every field, *Change photo*, *Edit crop*; `PATCH` sends only what changed, guarded by the version the page loaded

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite is this slice's gate, named here explicitly (`CO-30`). **No behaviour is removed, so no old test is expected to fail.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe/:id/edit`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (W-e photographs every Wardrobe screen at 375 and 1440); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Slices: W-d), D76, D77; plan `docs/plans/2026-12-11-w-d-slicing.md` (W-d4 row); reviews SG422-A (blind) and SG422-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The viewer (`frontend/src/routes/WardrobeViewerPage.tsx:481`) links *Edit* to `/wardrobe/:id/edit`, which no route serves (`frontend/src/App.tsx:193-198`). Premises — confirm each, name any that is false:
- `PATCH /v1/wardrobe/garments/{id}?household_id=` (`backend/app/api/v1/wardrobe.py:102-132`): `If-Match: <version>` → 409 when stale, **no check at all when the header is absent**; an empty body → 422; an absent key leaves the field, `null` clears `colour2`, `size`, `wearer_id`, `crop`, `display_name`; `null` is refused for `part`, `colour`, `evidence_id`. 200 answers the whole garment.
- A new `evidence_id` without `crop` clears the old crop on the server (`backend/app/services/wardrobe.py`, `_write_patch_photo_facts`); a `crop` without any photo → 422.
- `fetchGarment` answers `{notFound, detail}` or `{garment}` with `version` (`frontend/src/api/client.ts:291-345`); the viewer re-fetches on mount, so it shows saved values after a navigation.
- `CropBox` (`frontend/src/components/wardrobe/CropBox.tsx`) shows the whole picture; a press on the picture starts a new crop (`startCreate`), and it keeps its own `loaded` flag across a `src` change. Its buttons *Use whole photo* (→ `null`) and *Add crop* (→ `{x:0.1,y:0.1,w:0.8,h:0.8}`) need no picture load, so tests can drive the crop without pointer events.
- `App` uses `<Routes>` with no data router: there is no navigation blocker, and this slice adds none.

## Goals

| ID | Change |
|---|---|
| **G1** | **`client.ts`, additions only:** type `GarmentPatchBody` (every key optional; `part`, `colour`, `evidence_id` string; `colour2`, `size`, `wearer_id`, `display_name` string or `null`; `crop` object or `null`) and `patchGarment(householdId, garmentId, version: number, body): Promise<WardrobeGarment>` — `PATCH`, JSON body, header `If-Match: String(version)` always sent; a failure throws `WardrobeSaveError` with status and detail exactly as `createGarment` does. |
| **G2** | **Share the save sentences:** move `saveSentence` out of `WardrobeAddPage.tsx:20-37` to new `frontend/src/components/wardrobe/saveSentence.ts`, body unchanged; the add page imports it. Nothing else in the add page changes. |
| **G3** | **New `frontend/src/routes/WardrobeEditPage.tsx`**, route `/wardrobe/:id/edit` in `App.tsx` beside the viewer's, no menu or nav link. Household, probe, loading, error and the two not-found pages behave and read **exactly as the viewer's** (wordless *Page not found* when the probe is 404 or the garment's 404 detail is `Not Found`; otherwise *This item is not in your clothes.* + *Back to clothes*). The one difference: where the viewer's household error and no-household states say *Your clothes*, and above the form, the heading is *Edit clothing*. A garment whose `version` is not a number is treated as a load error (*Could not load this item.*): the page never saves without a version. **The form is an inner component whose state starts from the loaded garment, remounted on every (re)load by a `key` that includes a load counter** (the version alone would not change if the server's did not) — so *Reload* resets every field without copying effects. |
| **G4** | **Fields**, same controls, labels and order as the add page: *Part*, *Main colour*, *Second colour* (with *None*) as `ChoiceGroup`; *Label size* (max 12), *Wearer* select, *Name*. A stored colour that is missing or not in the palette leaves its group unselected and is not sent unless the person picks one. **Wearer:** when the stored `wearer_id` is not among the loaded people — still loading, failed, or gone — the select carries one extra option with that id, so it never falls silently to *Unassigned*: its label is *Current person* while loading or failed, *Someone not in this household's list* once people loaded. People failed: *Could not load people. The wearer stays the same unless you choose Unassigned.* |
| **G5** | **Photo.** The stored photo is shown cropped, with the viewer's `cropView` geometry in a box up to 240 px wide, hidden until loaded. *Edit crop* (present whenever there is a photo whose picture has not failed to load; it does not wait for the load) swaps it for `CropBox` with the current crop; *Done* swaps back, keeping the crop. `CropBox` is never mounted before *Edit crop* or a new upload — scrolling past a picture must not draw a crop. It is keyed by evidence id. **File input** labelled *Change photo* (*Add a photo* when there is none), `accept="image/*"`, **no `capture` attribute** (a person correcting an item may want a stored picture). Upload through `uploadEvidence`, the add page's three upload sentences; **on failure the current photo and crop stay**. On success the new evidence id replaces the photo, the crop becomes `null` and `CropBox` opens. While the chosen photo differs from a stored one, a button *Keep the old photo* restores the stored photo **and** its stored crop. A **stored** photo that will not load shows *This photo could not be shown.* and does not block saving; a **new** one shows *This photo could not be shown. Choose another.* and blocks saving until another is chosen or the old one kept. |
| **G6** | **What changed — one pure exported function** `garmentChanges(initial, form): GarmentPatchBody` in new `frontend/src/components/wardrobe/garmentChanges.ts`. Name and size: compare trimmed values, stored `null` = `""`; changed → the trimmed value, or `null` when empty. Second colour and wearer: changed → value or `null`. Part and main colour: sent only when changed and non-null. Photo: `evidence_id` only when it differs from the stored one. Crop, photo unchanged: sent when one is `null` and the other not, or any of `x,y,w,h` differs by more than 1e-9 — the object, or `null`. Crop with a **new** photo: sent only when set (absent clears it on the server). No photo at all: never a crop. |
| **G7** | **Save.** *Save* is enabled only when `garmentChanges` is non-empty, and no save or upload is in flight, and no new photo is unshowable, and no conflict is showing. Nothing changed: *Nothing changed yet.* beside it. In flight: *Saving…*, one request however often it is pressed. **200** → navigate to `/wardrobe/:id` with `{ replace: true }`, unless the page was left meanwhile (a save that ends after leaving must not pull the person back; keep a live flag set in an effect and cleared in its cleanup). **409** → an alert, *This item changed elsewhere. Reload to see the latest.*, then *Reloading replaces what you typed here.*, and a button *Reload* that fetches the garment again and resets the form to it. **404** → the two not-found pages as in G3, by detail. Anything else → `saveSentence`; the typed values stay and *Save* works again. A link *Cancel* to `/wardrobe/:id`, always available, saves nothing. |

**Look:** text 13 px+, controls 44 px tall, square corners, `tokens.css` roles, `.focus-ring`, `sg-paper-control` — as the add and viewer pages. Errors are `role="alert"`, progress `role="status"`.

**A lost connection after the server saved** needs no code: the generic sentence shows, the retry carries the old version and gets the 409 path. Say so; do not build more.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-422-scratch/docker-config output/SG-422-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-422-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-422/docker.sock"
export TMPDIR="$PWD/output/SG-422-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-422/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** Every file you write outside tracked paths goes under `output/SG-422-scratch/`. **Never `/tmp`, for anything.** Commands run from the repository root, **with one exception: vitest and eslint run from `frontend/`** (its config sets jsdom; a root run fails every test on `window is not defined`, SG-420) — as `(cd frontend && npx vitest run <files>)`. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-422-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` and say so.

## G8 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-422_fail.log` and `SG-422_pass.log`.

**New `frontend/src/routes/sg422-wardrobe-editor.sg422.test.tsx`** renders **`<App />`** at `/wardrobe/A/edit` (so the route is proved too, and the tests fail before the change on their assertions, not on an import), with the household mock, the `useAssets` mock, `okJson`/`errJson`, the users (`u1` Alice, `u2` Bob) and the `App` wrapper of `sg416-wardrobe-viewer.sg416.test.tsx` (`:24-73`, `:424-432`). Inside the same `MemoryRouter`, beside `<App />`, a tiny probe writes `useLocation().pathname` and `useNavigationType()` into `data-testid`s. Route the `fetch` mock by URL **and method**: the palette; `/users`; `GET` and `PATCH` of `/v1/wardrobe/garments/A` (one URL, two methods); the **list** `GET /v1/wardrobe/garments?…` (no slash after `garments`; the gallery asks for it in T13); `POST /v1/evidence`; and `{items: [], next_cursor: null, total: 0}` for every other URL `App` calls. Palette `["black","navy","white"]`. Garment `A`: name *Rain coat*, `jacket`, `navy`, second `white`, size `M`, wearer `u2`, photo `evA` with crop `{x:0.25,y:0.25,w:0.5,h:0.5}`, **version 3**. "The PATCH" below = the captured request's parsed body and headers; compare bodies with `toEqual` on the **whole** object, so an extra key fails.

- **T1** every field shows the stored value (checked radios, size, *Bob*, name); *Save* disabled; *Nothing changed yet.*; no `CropBox` (`sg409-cropbox` absent); the file input has no `capture`.
- **T2** name → `Parka` → Save: exactly one PATCH, body `{display_name:"Parka"}`, `If-Match` `3`, `household_id=h1`; the viewer then shows (its heading from the mock's next GET, name *Parka*), the path is `/wardrobe/A` and the navigation type `REPLACE`.
- **T3** clear name and size, *None*, *Unassigned* → body `{display_name:null,size:null,colour2:null,wearer_id:null}`.
- **T4** name `"  Rain coat  "` → still *Nothing changed yet.*, *Save* disabled.
- **T5** *Edit crop* → *Use whole photo* → *Done* → Save: body `{crop:null}`. A second case: *Use whole photo*, *Add crop* → `{crop:{x:0.1,y:0.1,w:0.8,h:0.8}}`.
- **T6** upload (`ev-9`) → `CropBox` shows `ev-9`; Save → `{evidence_id:"ev-9"}` and no `crop` key. Second case: *Add crop* first → both keys. Third: upload, then *Keep the old photo* → *Nothing changed yet.* and *Save* disabled.
- **T7** upload 413 → the add page's sentence; the old photo still shown; a name change still saves with no `evidence_id`.
- **T8** name changed, then an upload held by a deferred promise → *Save* disabled while pending; enabled after.
- **T9** 409 → the two sentences and *Reload*, *Save* disabled; the mock now answers version 4, name *Coat two*; *Reload* → the name field reads *Coat two*; change it, Save → `If-Match` `4`.
- **T10** 422 `unknown wearer` → that sentence, the typed name still in its field, *Save* enabled. 404 `Not Found` on the PATCH → the wordless page (none of SG-416 T4's six words in the page text outside the app's navigation bar); 404 `Garment not found` → *This item is not in your clothes.*
- **T11** stored wearer `u9`, people loaded → the select's value is `u9` with *Someone not in this household's list*; a name-only save sends no `wearer_id`. People 500 → *Current person* and the sentence; same save, no `wearer_id`.
- **T12** palette 404 → *Page not found*, no garment request. No household → SG-416's sentence.
- **T13** a PATCH held by a deferred promise: two clicks → one PATCH; click *Cancel* (viewer shows), then *Back to clothes* (gallery), resolve → the gallery stays.
- **T14** stored photo `error` event → *This photo could not be shown.*, no *Edit crop*, a name change saves. New photo `error` → the *Choose another* sentence and *Save* disabled.
- **T15** garment with `photo: null`, `colour: null` → *Add a photo*, no radio checked in *Main colour*; a name change sends only `display_name`. A garment with colour `teal` (not in the palette) → the same: none checked, nothing sent for it.
- **T16** garment GET 500, and separately a garment without `version` → *Could not load this item.*; *Try again* asks again and, answered well, shows the form. PATCH 500 → *Could not save. Try again.*, the typed name kept, *Save* enabled.
- **T17** the stored picture is hidden until its `load` event (define `naturalWidth` 400, `naturalHeight` 300 first, as SG-416 does), then shows with `cropView`'s width `200%` and left `-50%`.

**New `frontend/src/components/wardrobe/garmentChanges.sg422.test.ts`** — G6 as a table: each field unchanged, changed and cleared; crop equal within 1e-9 and different by 0.0001; new photo with and without crop; no photo with a crop in the form. It fails before on its import; say so (this file only).

**No old test is edited**; one that fails is fixed in product code, or is a STOP for that item. Commits `SG-422 G8: tests`, `SG-422 G1-G7: …`. PASS twice.

## G9 — The full gate, never skipped

`eslint` on every changed and new frontend file, `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg422`, `sg420`, `sg418`, `sg416`, `sg414`, `sg411`, `sg409` (enumerate with `rg --files frontend/src | rg 'sg4(09|1[1468]|2[02])'` and list them) **twice**. Logs `docs/worklogs/SG-422_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **102 files / 730 tests before this slice** (SG-420's measured gate; SG-421 changed no code) **+ 2 new files and their tests, 0 failed**. **For every old test that fails: file, test name, first assertion, one line why.** No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G7 done with their **exact** file and line; every premise in § Why confirmed or falsified (named).
- **A3** — FAIL log: T1–T17 fail on assertions before the change (T10's and T12's absence checks may pass in part — name each such line); all PASS after, twice.
- **A4** — Gate exact counts; zero old failures; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-422-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like an unchanged key sent, a cleared field not sent as `null`, a missing or stale `If-Match`, an old crop kept on a new photo, a crop drawn by scrolling, a wearer silently unassigned, typed values lost on a 422, a *Reload* that keeps old values or the old version, a double PATCH, a late save pulling the person back, a failed upload losing the old photo, the hidden section named while the switch is off. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeEditPage.tsx` (new); `frontend/src/components/wardrobe/garmentChanges.ts` and `saveSentence.ts` (new); `frontend/src/routes/WardrobeAddPage.tsx` (G2: the function out, the import in, imports left unused by the move removed); `frontend/src/api/client.ts` (G1, additions only); `frontend/src/App.tsx` (the import and one route); `frontend/src/theme/tokens.css` (additions only, if needed — say what and why); the two new test files; `docs/worklogs/SG-422*`; `output/SG-422-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every existing route, the nav, every `client.ts` function, every state, sentence, request and body of the add page, gallery and viewer. **The viewer, gallery, `CropBox` and `ChoiceGroup` are not edited.** Repeating the viewer's small page shell in the new file is accepted here.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files and `eslint` (both spellings), the build into scratch, `rm -rf output/SG-422-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈950 s (`UNVERIFIED — my estimate`: SG-420, one page's state, a client addition and 12 tests, took 835 s by the wrapper; this is a new page built from existing parts with 17 + 1 test groups). Order: G0, G8 tests (FAIL), G1, G2, G6, G3, G4, G7, G5, PASS, G9.

## Report

Destination: `docs/worklogs/SG-422_report.md`, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈950 s and every phase's seconds; each change with its exact file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-422`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-422 | Report: docs/worklogs/SG-422_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
