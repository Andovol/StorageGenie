# SG-432 — Look 2: on a wide screen a chosen garment opens in a panel beside the gallery; filters and scroll place are kept, and its address stays `/wardrobe/:id`

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite is this slice's gate, named here explicitly (`CO-30`). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; routes `/wardrobe`, `/wardrobe/:id`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (one set follows all the look slices); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D57 (the approved mockup, M2), D82 (owner, 2026-12-19: *"D82 - as recommended."*: all four screens to the approved look); reviews WLOOK-A/B, SG432-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The approved mockup shows, on a wide screen, the garments on the left and the chosen garment in a panel 380–460 px wide on the right (M2). Today a card opens another page: the gallery goes away, and with it the scroll place and the filters in the address (`GarmentTile.tsx` links to `/wardrobe/<id>` alone; *Back to clothes* links to `/wardrobe` alone).

## Goals

| ID | Change |
|---|---|
| **G1** | **One section that stays mounted.** A new `frontend/src/routes/WardrobeSection.tsx`, used in `App.tsx` as a layout route: path `/wardrobe`, with an index child and a `:id` child whose elements are empty. `/wardrobe/add` and `/wardrobe/:id/edit` stay separate routes, as today. The section reads the chosen id with `useMatch("/wardrobe/:id")` and shows the gallery and the garment as below. `WardrobeGalleryPage` and `WardrobeViewerPage` still render alone, with no props, exactly as today: the old tests mount them that way. |
| **G2** | **Wide, from 1024 px:** gallery and panel side by side. The width is read with `window.matchMedia("(min-width: 1024px)")`, followed when it changes; where `matchMedia` is missing the screen counts as narrow. |
| **G3** | **Narrow:** one at a time, as today: `/wardrobe` is the gallery, `/wardrobe/:id` the garment's own page. Once the gallery has been shown it stays mounted inside a wrapper carrying `hidden` while a garment shows, so coming back needs no new request. Opened directly at `/wardrobe/:id` on a narrow screen, the gallery is not mounted and sends nothing until it is first shown. Crossing 1024 px never remounts a mounted gallery; the garment may mount again and ask for itself again, because it moves from the page into the panel. |
| **G4** | **The filters travel.** A card links to `/wardrobe/<id>` with the current query; *Back to clothes*, the panel's *Close*, *Edit*, the editor's *Cancel*, its *Back to clothes* and its return after a save carry the query they were opened with. With an empty query every address is what it is today. |
| **G5** | **The scroll place.** On a wide screen choosing or closing a garment never scrolls the page. On a narrow screen the section remembers `window.scrollY` when a card is opened, shows the garment from the top, and restores the remembered place when the gallery shows again, by link or by the browser's Back. |
| **G6** | **Focus.** Opening a garment from a card moves focus to the garment's heading (`tabIndex={-1}`, `preventScroll`) once it has loaded; choosing another card while the panel is open does the same for the new garment, and a garment that is not there gets focus on the panel's own heading. Closing or coming back moves focus to the card of the garment that was shown (`preventScroll`; found by its id, so it also works after the editor), or to the gallery's heading (`tabIndex={-1}`) when that card is not shown; it runs after `hidden` is gone. Loading `/wardrobe/:id` directly moves no focus. |

## The panel — wide screens only

- **Layout:** inside the gallery's `wide` container, under the heading row and the filter rows: a grid `minmax(0, 1fr) clamp(380px, 32vw, 460px)`, column gap 32 px, the garments left, the panel right. The heading row and the filter rows keep the full width.
- **The panel's column is there whenever garments are listed**, chosen or not, so the cards do not jump when one is chosen. With nothing chosen it holds one muted line, 13 px, in a 1 px dashed `--line` box, 24 px padding: *Choose a garment to see it here.* While the list loads, has failed or is empty there is no panel column, even when the address names a garment (D-d). When the filters match nothing but garments exist, the column stays and the no-match box takes the cards' place.
- **The panel:** `<aside aria-label="Chosen garment">`, `--card` ground, 1 px `--line` border, 24 px padding, `position: sticky; top: 16px` (the top bar does not stick), `max-height: calc(100vh - 32px)`, `overflow-y: auto`.
- **Its content is today's garment page, not restyled** (look 3 does that): `WardrobeViewerPage` gains optional props — the garment id, `panel` (no `PageContainer`, so no second padding; headings are `<h2>`, because the gallery holds the page's `<h1>`; *Back to clothes* reads *Close*), the query to carry, and a callback or ref for the heading. In `panel` **every** heading it can draw is an `<h2>`, the not-there and error branches included. `WardrobeGalleryPage` gains optional props too: the chosen id, the panel's content (a node it places in the column above, only when the list is there), and a callback when a card is opened; `GarmentTile` gains the query, the chosen mark, `replace` and that callback. Every default is today's behaviour.
- **The chosen card** carries `aria-current="true"` and a 2 px `--link` border drawn inside its box (`box-shadow: inset`), so nothing moves.
- **History:** choosing a garment when none is chosen pushes; choosing another one on a wide screen replaces, so one Back closes the panel.

**Details settled here; where a row above is silent, these decide:**

- **D-a, a chosen garment the filters hide** stays open in the panel; no card is marked; the counts are the gallery's own.
- **D-b, a garment that is not there** (404 *Garment not found*): the panel says today's *This item is not in your clothes.* with *Close*; the gallery beside it keeps working.
- **D-c, the switch is off** (the palette answers 404): one plain *Page not found* page and nothing else: no gallery words, no panel, no second heading. The section stays wordless. On a wide screen the gallery's answer decides; do not draw the panel before the gallery knows the section is on.
- **D-d, other gallery states** (household error, no household, loading, error): the gallery alone, no panel.
- **D-e, the remembered wearer** may still be written into the address by the gallery's own effect; that keeps the path and changes only the query. Prove it at `/wardrobe/<id>` on a wide screen: the path stays.
- **D-j, the hidden gallery on a narrow screen** may still write or drop the remembered wearer in the address; only the query changes, with `replace`, and the garment stays.
- **D-f, after *Edit* and a save** the section mounts again and shows the new values; the scroll place is not kept across the editor (named limit).
- **D-g, the panel's own requests** (palette, garment, people) stay as the viewer makes them today; choosing another garment asks for that garment again, never for the list.
- **D-h, a new garment chosen** scrolls the panel itself back to its top.
- **D-i, every grid track that holds text is `minmax(0, …)`** or a fixed width, never a bare `1fr` (I127).

**Not in this slice:** the look of the garment page and its photo (look 3), the add page, the editor's look; the top bar.

## Old tests

**Expected changes: none.** The old tests mount the pages alone or through `App` without `matchMedia` set to match, which is the narrow screen. In narrow mode a hidden gallery may stay in the page: an old test that reads text without roles may then find it twice — if one fails, quote its first assertion, say which rule here causes it, and do not edit it. `sg416` T13 and `sg414`'s test of `/` prove no link to the hidden section appears: they must pass unchanged.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-432-scratch/docker-config output/SG-432-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-432-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-432/docker.sock"
export TMPDIR="$PWD/output/SG-432-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-432/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** Every file you write outside tracked paths goes under `output/SG-432-scratch/`. **Never `/tmp`, for anything.** Commands run from the repository root, **with one exception: vitest and eslint run from `frontend/`** (its config sets jsdom) — as `(cd frontend && npx vitest run <files>)`. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-432-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` and say so.

## G7 — Tests first (FAIL), then the change (PASS)

Write the new tests first and run them (FAIL: assertion failures, not a missing import: mount `App`, as `sg422-wardrobe-editor.sg422.test.tsx:139-153` does), then change the code and run them twice (PASS). Failure list and summary only, in `docs/worklogs/SG-432_fail.log` and `SG-432_pass.log`.

**New `frontend/src/routes/sg432-side-panel.sg432.test.tsx`**, mounted through `App`, with `matchMedia` mocked by a helper that can be switched wide or narrow and fire its `change` listeners; three garments — *Rain coat* jacket navy Sam, *Tee* top white nobody, *Jeans* bottom navy Sam; people Alice (`u1`) and Sam (`u2`).
- **P1** wide, `/wardrobe`: the hint line, no `aside` content of a garment, three cards.
- **P2** wide, *Rain coat* clicked: path `/wardrobe/<id>`, the gallery's `<h1>` *Wardrobe* still there, the panel named *Chosen garment* with an `<h2>` *Rain coat*, exactly one `<h1>` in the page, the card `aria-current`, focus on the `<h2>`, navigation `PUSH`, still exactly one list request.
- **P3** wide, then *Jeans*: navigation `REPLACE`, the panel shows *Jeans*, no new list request; *Close*: path `/wardrobe`, the hint line, focus on the *Jeans* card.
- **P4** wide, `?part=jacket&colour=navy`: the query is in the address after choosing, in *Edit*'s and *Close*'s addresses, and after closing; then *Tops* chosen with *Rain coat* open: the panel still shows it, no card is marked, the path stays.
- **P5** wide, opened directly at `/wardrobe/<id>`: gallery and panel, no focus moved; with a remembered wearer `u2`: the path stays and the query gains `wearer=u2`.
- **P6** wide, unknown id: *This item is not in your clothes.* in the panel, three cards beside it.
- **P7** wide and narrow, palette 404 at `/wardrobe` and at `/wardrobe/<id>`: exactly one heading, *Page not found*, and none of the words the old test of the hidden section lists (`sg416` T4). The narrow halves and the gallery's own address pass before the change too; say which.
- **P8** narrow: a card opens the garment page with an `<h1>`, *Back to clothes*, no panel and no accessible gallery (`hidden`); back: three cards, still exactly one list request; `window.scrollTo` (mocked) got 0 on opening and the remembered place on return; focus on the card. The same return through the browser's Back.
- **P9** narrow, opened directly at `/wardrobe/<id>`: no list request until *Back to clothes* is used.
- **P10** wide to narrow and back with a garment open: no new list request; the garment stays.
- **P11** the editor: *Edit* from `?part=jacket`, then *Cancel*, and again with a save: both return to `/wardrobe/<id>?part=jacket`.
- **P12** control, passes before and after: `WardrobeGalleryPage` and `WardrobeViewerPage` mounted alone with no props give the same headings, links and addresses as today.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file, `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg432`, `sg430`, `sg426`, `sg422`, `sg420`, `sg418`, `sg416`, `sg414`, `sg411`, `sg409` **twice**. Logs `docs/worklogs/SG-432_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **107 files / 803 tests before this slice** (SG-430's gate 802, plus SG-431's one test), plus yours, **0 failed**. No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G6, each panel line and D-a to D-i, **one line each with its exact file and line**: built, or not, with the reason.
- **A3** — FAIL log: P1–P11 fail before the change (a part of one that cannot fail is named; P12 passes before and after: it is the control); all PASS after, twice.
- **A4** — Gate exact counts, 0 failed; lint clean on changed files; build OK.
- **A5** — Old tests changed: none, or the failing one quoted as § Old tests orders.
- **A6** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-432-scratch`) before the report, the removal shown; `git status --short` clean.
- **A7** — `PB-3` vacuity: a failure would look like a second list request, filters lost on the way to a garment or back, two `<h1>`, focus lost to the page's body, the page scrolled on a wide screen, the gallery readable behind a garment on a narrow one, the panel drawn while the switch is off, the hidden section named, a garment dropped when a filter hides its card, the editor returning without the filters, the old pages changed when mounted alone. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.** Say plainly that jsdom does no layout: the panel's width, its sticking and real scrolling are measured by the Architect in a browser.
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeSection.tsx` (new); `frontend/src/App.tsx` (the two routes and the import only); `frontend/src/routes/WardrobeGalleryPage.tsx`, `WardrobeViewerPage.tsx` (the props named above); `frontend/src/routes/WardrobeEditPage.tsx` (G4: the query on its three ways out, nothing else); `frontend/src/components/wardrobe/GarmentTile.tsx`; `frontend/src/theme/tokens.css` (additions; say what and why); the new test file; `docs/worklogs/SG-432*`; `output/SG-432-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every other route; the add page; the editor's fields and save; `fetchGarments` and `fetchGarment`; no menu, nav or link outside the Wardrobe pages names the section.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files and `eslint` (both spellings), the build into scratch, `rm -rf output/SG-432-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git show`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈600 s (`UNVERIFIED — my estimate`: SG-430, a larger change with five old test files to realign, took 491 s by the wrapper). Order: G0, G7 tests (FAIL), G1, G2, G3, the panel, G4, G5, G6, PASS, G8.

## Report

Destination: `docs/worklogs/SG-432_report.md`, **under 120 lines, one fact per line, no paragraph over three lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈600 s and every phase's seconds; each change with its exact file and line; the gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-432`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-432 | Report: docs/worklogs/SG-432_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
