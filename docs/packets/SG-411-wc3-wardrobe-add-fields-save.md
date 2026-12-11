# SG-411 — W-c3: hidden page `/wardrobe/add` — fields, save, Saved + Add another; I105 crop minimum at the edges

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (W-e photographs every Wardrobe screen); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.75.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design `docs/plans/2026-12-05-p2-wardrobe-design.md` § Fields), D72, D75 (*"D75 - ok"*); plan `docs/plans/2026-12-10-w-c-slicing.md` (W-c3 row); I105 (`docs/worklogs/SG-409_audit.md`); reviews SG411-A/B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

W-c2 (SG-409) built the hidden page `frontend/src/routes/WardrobeAddPage.tsx`: palette probe (404 → *Page not found*), photo upload, crop box; it holds `{evidence_id, crop}` and saves nothing (`:26-27`, `:121-122`). W-c3 adds the garment's fields and the save, so one photo becomes one saved garment, then *Add another* starts the next. The server side exists and is unchanged: `POST /v1/wardrobe/garments?household_id=<h>` (`backend/app/api/v1/wardrobe.py:56-74`, model `GarmentCreate` `:28-36`) validates first and writes nothing on a 422 (`backend/app/services/wardrobe.py:134-158`).

**The fields (design § Fields):**

| Field | Control | Required | Sent as |
|---|---|---|---|
| Part | six chips: Top, Jacket, Bottom, One-piece, Shoes, Accessory — slugs `top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory` (`backend/app/services/asset_kind.py:19-24`; no parts endpoint exists, so the six are written in the frontend with a comment naming that file) | yes | `part` |
| Main colour | one swatch per palette slug **from the probe's `items`** (`fetchWardrobePalette`, `frontend/src/api/client.ts:212-222`), in the API's order — never a second hard-coded list of slugs | yes | `colour` |
| Second colour | *None* chip (default) + the same swatches | no | `colour2`, only when set |
| Label size | text input, `maxLength={12}` (`MAX_SIZE_CHARS`, `backend/app/services/wardrobe.py:48`) | no | `size`, trimmed, only when non-empty |
| Wearer | `<select>`: *Unassigned* first (default), then the household's people from `GET /v1/households/{h}/users` (`backend/app/api/v1/users.py:12-17`, `UserOut` `backend/app/schemas/user.py:11-17`), shown by `display_name`, in the API's order | yes (default Unassigned) | `wearer_id`, only when not Unassigned |
| Name | text input | no | `display_name`, trimmed, only when non-empty |

Plus `evidence_id` (always — the page saves only with a photo) and `crop` (only when not `null`). **Absent, never `null`, for every optional key** (judgement: an absent key and a `null` are equal on create, `GarmentCreate` defaults; absent keeps the request minimal).

**Swatch colours (judgement, uncalibrated — easy to change, `G-A9`; W-e checks them against the approved mockup):** the palette API returns names only (`wardrobe.py:51-53`), so a new `frontend/src/components/wardrobe/palette.ts` maps slug → fill and slug → label. The fill is **data** (the garment's colour), the one place a colour outside `tokens.css` roles is allowed; say so in the file. Values: black `#111111`, white `#FFFFFF`, grey `#8C8C8C`, navy `#1F2A44`, blue `#2F5DA8`, light-blue `#9CC3E6`, green `#3A7D44`, olive `#6B6B2E`, yellow `#E8C547`, orange `#E07B39`, red `#C0392B`, pink `#E8A0B4`, purple `#6C4A8C`, brown `#6B4226`, beige `#D8C3A0`, cream `#F3EBD3`. Label: the slug with `-` → space and the first letter capitalised (`light-blue` → *Light blue*). **An unknown slug from the API still renders** (neutral fill from a `tokens.css` role, label from the same rule) — never dropped. Every swatch carries a 1 px border in a `tokens.css` border role (white and cream must show on a light page) and **its visible text label** — colour is never the only cue (`lang/frontend.md`).

## Goals

| ID | Change |
|---|---|
| **G1** | **Fields.** Shown on the probe-OK page, below the photo area; never on the 404, error, loading or no-household states (SG-409's T1 must keep passing unchanged). Chip and swatch groups: each a `role="radiogroup"` with a visible group label (*Part*, *Main colour*, *Second colour*); each option a native `<button type="button">` with `role="radio"` and `aria-checked`, accessible name = its label (Testing Library `getByRole("radio", {name})` must find each). Text inputs and the select each have a `<label>`. Hit areas at least 24×24 CSS px, 44×44 where the layout allows (`lang/frontend.md` § Targets); focus visible with the existing `.focus-ring`; square corners; text at least 13 px; colours from `tokens.css` roles except the swatch fills. Reuse `sg-paper-control` (`tokens.css:309`) for chips if it fits — name what you used. |
| **G2** | **People.** Fetch the household's people once per household, after the probe is OK (new `fetchHouseholdUsers(householdId)` in `client.ts`, via `apiGet`). **A body that is not an array counts as a failure** (`Array.isArray`). While loading, the select holds *Unassigned* only. On failure: the select keeps *Unassigned* only, and a muted line (not an alert) reads *Could not load people. The item will be saved as Unassigned.* Save still works. |
| **G3** | **Save.** A *Save* button. **Enabled only when a photo is shown (`evidence_id` set, no thumbnail error), a part and a main colour are chosen, and no save is in flight**; while disabled for missing input, a line under it reads *Choose a photo, a part and a main colour to save.* Click → **exactly one** `POST /v1/wardrobe/garments?household_id=<h>` (new `createGarment(householdId, body)` in `client.ts`) with the body of § The fields; while pending the button is disabled and a `role="status"` line reads *Saving…*; a second click while pending sends nothing. The picker and every field stay as they are until the answer. |
| **G4** | **Save errors** (`role="alert"`, every field keeps its value, the photo and crop stay, *Save* enabled again). `createGarment` throws a new `WardrobeSaveError` carrying `status` and `detail` (the string `detail` if the body has one, else `null` — FastAPI's own validation 422 sends `detail` as a **list**). Sentences, exact: 422 `size too long` → *The label size is too long. Use 12 characters at most.*; 422 `unknown wearer` → *That person is not in this household any more. Choose another or Unassigned.*; 422 `unknown evidence` or `evidence is not an image` → *The photo was not accepted. Choose another photo.*; 422 `invalid crop` → *The crop was not accepted. Use the whole photo or draw it again.*; **any other 422** (other strings, a list) → *Some details were not accepted. Check them and try again.*; **413** → *This item is too large to save.*; **404 whose `detail` is `Not Found`** (the switch's own answer, `backend/app/api/v1/wardrobe.py:20-22`: the switch turned off while the page was open) → **the page goes to its existing *Page not found* state** (the probe-404 view, `WardrobeAddPage.tsx:77-86`), so no Wardrobe word stays on screen (SG411-A); anything else — another 404 (`Household not found`, `backend/app/services/wardrobe.py:248-249`) and a network failure included → *Could not save. Try again.* (SG411-B) No server text is shown. **No existing `client.ts` function changes behaviour or message.** |
| **G5** | **Saved + Add another.** On 201: the form is replaced by a `role="status"` line *Saved.*, a summary line — the trimmed name if given, else *<Part label> · <Main colour label>* (e.g. *Top · Light blue*) — and an *Add another* button, which receives focus. *Add another* resets everything to a fresh page in the probe-OK state: no photo, crop `null`, no part, no colours (second colour back to *None*), empty size and name, wearer *Unassigned*; the people and the palette are not fetched again. **The page never shows the garment's id or the crop numbers.** |
| **G6** | **I105 — the crop minimum at the edges** (`frontend/src/components/wardrobe/CropBox.tsx`). Today `normalizeRect` applies the 0.05 minimum and then caps `w` at `1 − x` (`:47-48`), so a rectangle drawn from x = 0.98 gets `w = 0.02`. Fix: when the minimum would push past the edge, **move the origin back** (`x = 1 − 0.05`, likewise `y`), never shrink below 0.05. **The invariant, on every `onChange` from every path — draw, move, each corner's resize by pointer, the keyboard on the area and on each handle:** `0 ≤ x`, `0 ≤ y`, `w ≥ 0.05 − 1e-9`, `h ≥ 0.05 − 1e-9`, `x + w ≤ 1 + 1e-9`, `y + h ≤ 1 + 1e-9`. Find every path that produces a crop (`:100-140` and the keyboard handlers below them) and name each in the report with its line. Keep SG-409's rounding rules (G4 of `docs/packets/SG-409-wc2-wardrobe-add-photo-crop.md`). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-411-scratch/docker-config output/SG-411-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-411-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-411/docker.sock"
export TMPDIR="$PWD/output/SG-411-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-411/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-411-scratch/`. Never `/tmp`, for anything.** **Working directory:** every command from the repository root. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-411-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.**

## G7 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-411_fail.log` and `SG-411_pass.log`.

**The jsdom pointer stub — copy it, do not rediscover it (SG-409 lost ≈535 s finding it):** jsdom has no `PointerEvent` and no `setPointerCapture`. The working stub is `frontend/src/components/wardrobe/CropBox.sg409.test.tsx:6-23` — `PointerEvent` as a `MouseEvent` subclass carrying `pointerId`, and `setPointerCapture` / `releasePointerCapture` as no-ops on `Element.prototype`. Copy those lines into the new CropBox test file **only** (never `test-setup.ts`, never an import from the SG-409 test file); mock the picture's `getBoundingClientRect` and fire `load` exactly as that file does. The page tests need no pointer stub (`frontend/src/routes/sg409-wardrobe-add.sg409.test.tsx:9`). **Reuse that page test file's household and `fetch` mock pattern** (read it first; route the mock by URL so the palette, users, evidence, thumbnail and garments calls each get their own answer).

Feed `fetch` the shapes the API really sends: palette `{"items": [...]}` (`wardrobe.py:52`); users a JSON **array** of `UserOut` (`users.py:12`); evidence upload as `backend/app/api/v1/evidence.py:105-112`; garment 201 as `backend/app/services/wardrobe.py:187-198` returns; 422 `{"detail": "<string>"}` and FastAPI's list form `{"detail": [{"loc": [...], "msg": "...", "type": "..."}]}`; 404 `{"detail": "Not Found"}`.

New `frontend/src/routes/sg411-wardrobe-add-fields.sg411.test.tsx`:

- **T1** fields from the API: palette fed as **`["black", "light-blue", "cream"]`** → exactly 3 main-colour radios named *Black*, *Light blue*, *Cream* in that order, and 4 second-colour radios (*None* + the 3), *None* checked; six part radios with the six labels in § The fields' order; size input `maxLength` 12; the select's options are *Unassigned* then the fed users' `display_name`s in order (feed two). **An unknown slug** (`"teal"`) fed in the palette renders a radio named *Teal*.
- **T2** Save gating: disabled with the hint before a photo; still disabled with a photo and a part but no colour; enabled with photo + part + colour; disabled again after the thumbnail `error` event.
- **T3** full body: photo uploaded, *Add crop* clicked (crop `{0.1, 0.1, 0.8, 0.8}`), part *Jacket*, colour *Light blue*, second *Cream*, size `"  M  "`, wearer the second user, name `"  Rain coat  "` → one POST to `/v1/wardrobe/garments?household_id=<h>`, `Content-Type: application/json`, body **deep-equal** `{part: "jacket", colour: "light-blue", colour2: "cream", size: "M", wearer_id: "<id2>", display_name: "Rain coat", evidence_id: "<ev>", crop: {x: 0.1, y: 0.1, w: 0.8, h: 0.8}}`.
- **T4** minimal body: photo, part *Top*, colour *Black*, nothing else (size and name typed as spaces only) → body deep-equal `{part: "top", colour: "black", evidence_id: "<ev>"}` — **no other key, not even with `null`**.
- **T5** double submit: the garments response held pending; two clicks on *Save* → exactly one garments POST; *Saving…* shown and *Save* disabled while pending.
- **T6** Saved: 201 → *Saved.*, summary *Jacket · Light blue* (no name) and, in a second run with a name, the trimmed name; *Add another* has focus (`document.activeElement`); no element text contains the garment id or `0.1`. *Add another* → no `img`, every radio back to its default (no part, no main colour, *None*), size and name empty, wearer *Unassigned*, *Save* disabled; **palette and users fetch counts unchanged** by the reset; a second full save sends a second POST with the second photo's `evidence_id`.
- **T7** 422s: each of the five detail strings and the FastAPI list form → its exact G4 sentence in a `role="alert"`; after each, the chosen part and colours still `aria-checked="true"`, size and name inputs keep their text, the `img` is still there, *Save* enabled.
- **T8** 413, 500, 404 `{"detail": "Household not found"}` and a rejected `fetch` (network) on save → each its exact G4 sentence; values kept as in T7. **404 on save** → *Page not found* and the link to `/`; none of *Wardrobe/garment/photo/crop/clothing* in `document.body.textContent` (case-insensitive); no `input[type=file]`.
- **T9** users fail (500): select has *Unassigned* only, the muted line shows, a save sends no `wearer_id`.
- **T10** `WardrobeSaveError`: a 422 with string detail carries `status === 422` and that `detail`; the list form carries `detail === null`.

New `frontend/src/components/wardrobe/CropBox.sg411.test.tsx` (I105; assert the G6 invariant on **every** `onChange` call recorded in each test, with the mocked rect left 10, top 20, width 400, height 300). **`CropBox` is controlled (`value` prop): T13 and T14 render it inside a small stateful wrapper that feeds each `onChange` back as the next `value`, so repeated keys and moves act on the latest crop:**

- **T11** draw at the right edge: pointer down at x = 10 + 0.98 × 400 = 402, y = 95 (fraction 0.25), move by 2 px, up → `x` 0.95, `w` 0.05 (derivation: the tiny drag gives the minimum; `0.98 + 0.05 > 1`, so the origin moves back to `1 − 0.05`). Same at the bottom: down at (110, 20 + 0.98 × 300 = 314), tiny move → `y` 0.95, `h` 0.05.
- **T12** drag past both far edges from (402, 314) to (500, 400) → `x + w` and `y + h` equal 1 within 1e-9, `w` and `h` ≥ 0.05.
- **T13** resize (two separate renders, each starting from `{x: 0.25, y: 0.25, w: 0.5, h: 0.5}`): drag the top-left handle to (500, 400) (past the far corner) → invariant holds, `w` and `h` equal 0.05 within 1e-9, `x + w` 0.75 and `y + h` 0.75 within 1e-9 (the fixed edges win, `CropBox.tsx:126-131`); drag the bottom-right handle to (0, 0) → `w`, `h` 0.05, `x` and `y` unchanged 0.25.
- **T14** keyboard: with `{x: 0.95, y: 0.95, w: 0.05, h: 0.05}`, ArrowRight and Shift+ArrowDown on the area, ArrowLeft and ArrowUp on the top-left handle with Shift held ten times, ArrowLeft on the bottom-right handle ten times → invariant on every call; the area never moves past the edge.

**SG-409's 20 tests keep every assertion and pass.** **The one permitted edit to an old test (SG411-B):** the page now also fetches `/v1/households/<h>/users`, which SG-409's page-test `fetch` mocks do not route (T2 asserts every call after the first is the palette, `frontend/src/routes/sg409-wardrobe-add.sg409.test.tsx:135`; T6 and later return the upload body for any other URL, `:259`). In that file only, add a branch to each affected mock that answers a URL containing `/users` with `okJson([])`, **before** its other branches — no assertion, expected value or other line changes; quote that diff in the report. Commits `SG-411 G7: tests`, `SG-411 G1-G6: …`. PASS twice.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file (only the known `App.household-nav.test.tsx` error is allowed in a whole-tree run), `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), `*sg411*` and `*sg409*` **twice**. Logs `docs/worklogs/SG-411_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **93 files / 659 tests before this slice** (SG-409's measured gate, `docs/worklogs/SG-409_audit.md`) **+ the 2 new files and their tests, 0 failed**. **For every old test that now fails: file, test name, first assertion, one line why.** This packet removes no behaviour, so an old failure is a defect of this slice: fix the product code, not the test. No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — Each G1–G6 done with file and line; every premise in this packet confirmed or falsified (named) — in particular the `GarmentCreate` keys, the five 422 detail strings (`backend/app/services/wardrobe.py`), the users response shape, the stub's line range.
- **A3** — FAIL log: T1–T12 fail before the change (**T13 and T14 are regression guards on paths SG-409 already clamps — they are expected to PASS before; say so, do not force them red**), each failure's kind named (an import error of a not-yet-existing module counts as FAIL only where the module does not exist yet — say which); all PASS after, twice.
- **A4** — Gate exact counts; zero old failures, or each fixed in product code and named; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited except the `/users` mock branches named in G7; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-411-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like a field on the 404 page, a hard-coded colour list ignoring the API, an unknown colour dropped, a swatch with no text, a `null` or empty key in the body, untrimmed text sent, a save without a photo or part or colour, two POSTs from a double click, a lost value after an error, a server string shown, a second fetch of palette or users on *Add another*, focus not on *Add another*, a crop under 0.05 or past an edge from any path. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeAddPage.tsx`; `frontend/src/components/wardrobe/CropBox.tsx` (G6 only); new `frontend/src/components/wardrobe/palette.ts`; `frontend/src/api/client.ts` (`fetchHouseholdUsers`, `createGarment`, `WardrobeSaveError` — additions only); `frontend/src/theme/tokens.css` (additions only, if chips or swatches need a class — say what and why); the two new test files; `frontend/src/routes/sg409-wardrobe-add.sg409.test.tsx` (the `/users` mock branches named in G7 only); `docs/worklogs/SG-411*`; `output/SG-411-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every existing route, the nav (still no link to `/wardrobe/add`), every existing `client.ts` function's behaviour and messages, every W-c2 state and sentence (SG-409's tests unchanged), the capture page, the import dialog.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight, `date`, `rg`, the `make` frontend gate, `npx vitest` on named files, `eslint`, the build into scratch, `rm -rf output/SG-411-scratch` (exactly that path), git by exact path, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈900 s (`UNVERIFIED — my estimate`: SG-409 built a new page, a component and 20 tests in 1447 s, ≈535 s of it the stub this packet now hands over; this is one page edited, one small new file, a three-line component fix and 14 tests). Order: G0, G7 tests (FAIL), G6, G1–G5, PASS, G8.

## Report

Destination: `docs/worklogs/SG-411_report.md`, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD; then engine elapsed against ≈900 s and every phase's seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-411`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-411 | Report: docs/worklogs/SG-411_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
