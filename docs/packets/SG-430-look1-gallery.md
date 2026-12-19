# SG-430 — Look 1: the Wardrobe gallery in the approved look — wide page, heading with count, filled *Add garment*, joined wearer buttons, counted part buttons, the *Colour* button, cards grouped by part, every garment shown whole

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite is this slice's gate, named here explicitly (`CO-30`). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (one set follows all six look slices); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D57 (the approved mockup), D82 (owner, 2026-12-19: *"D82 - as recommended."*: all four screens to the approved look; the colour filter kept behind one button); reviews WLOOK-A/B, SG430-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The built gallery misses the approved mockup on every point measured (`docs/worklogs/SG-424_report.md`, M1–M7): a 520 px column at 1440, no count, a text link to add, a drop-down, uncounted filters with 17 colour buttons always open, no grouping, no cards, and tall garments cut at top and bottom (I118: `cropFrame` scales the crop to **cover** the square). Today the page asks the server again for every filter (`WardrobeGalleryPage.tsx`, the `fetchGarments` effect), so it never knows the totals the mockup shows.

## The approved look, part by part — build every row; a row you cannot build is reported, never dropped (I117)

| ID | Approved | Build |
|---|---|---|
| **L1** | A wide page | new `PageContainer` variant `wide`: max width **1440**, otherwise as `page`; this page uses it in every state |
| **L2** | Heading *Wardrobe*, 44 px, line height 1.05, weight 700, letter spacing −0.02em; under it, 6 px below, *N of M garments shown* in the muted colour | `<h1>` with those values; on a screen under 600 px wide 32 px (44 px would crowd the button; judgement). The count line is `role="status"` |
| **L3** | *Add garment*: a filled button at the right of the heading, on its baseline, 44 px tall, 20 px side padding, weight 600, a plus sign before the words | a `Link` to `/wardrobe/add`, `--primary` ground, `--primary-foreground` text, the `lucide-react` `Plus` icon at 16 px (the package is already used by `App.tsx`), `aria-hidden`; it wraps under the heading when there is no room |
| **L4** | Whose clothes: one bordered row of joined buttons — *Everyone*, each person, *Unassigned* — 44 px tall, 16 px side padding, the chosen one filled; beside it at 13 px, muted: *Remembered on this device. Everyone can see every garment.* | `ChoiceGroup` with new optional props (below). **Above four people** the drop-down of today stays in its place (a long joined row is unreadable on a phone) |
| **L5** | Part buttons, each with its count: *All parts 11*, *Tops 3*, *Jackets*, *Bottoms*, *One-pieces*, *Shoes*, *Accessories*; 8 px apart, 14 px side padding, 44 px tall, the chosen one filled, the count in the muted colour (on a filled button, the foreground at 75 % opacity) | `ChoiceGroup`, plural labels in `parts.ts` |
| **L6** | (not in the mockup; the owner's decision D82) the colour filter behind one button | a button *Colour*, 44 px, `aria-expanded`, `aria-controls`; closed on load, always, even with a colour in the address. With a colour chosen it is filled and reads *Colour: Navy* with its swatch. Open: the `ChoiceGroup` *Colour* below it, *All colours* first, then only colours **that some garment has** (main or second), in palette order, each with swatch and count. Choosing does not close it (arrow keys choose as they move). No button when no garment has a colour |
| **L7** | Garments grouped by part: each group a heading 20 px, weight 600, with its count in normal weight, muted; 32 px above each group, 12 px under its heading | `<section>` with `<h2>` per part in `PARTS` order, empty groups left out; a part outside `PARTS` gets its own group at the end, named by its slug. Inside a group the server's order (newest first) |
| **L8** | Cards: tiles at least 150 px wide, 16 px apart, `--card` ground, a 1 px `--line` border; square picture; name at weight 600 with padding 10 px 12 px 2 px; then, 13 px, muted, padding 0 12 px 12 px: a 12 px colour square and *Navy · Sam* | in `GarmentTile`; the square filled by `paletteFill`, its border 1 px `--ink-muted` so navy stays visible on the dark page (I120). The wearer's part reads *Unassigned* when nobody is set; left out, with its dot, when a wearer is set but people failed to load or do not include that id. No colour → no square, only the wearer. A long name wraps, never overflows |
| **L9** | The picture shows the **whole** framed garment (I118) | inside the square `--tile` box, a centred inner box of the crop's own shape — `cropView`'s `aspect` ≥ 1: width 100 %, height 100/aspect %; < 1: height 100 %, width 100·aspect % — `overflow: hidden`, the image placed in it by `cropView`. Nothing outside the crop is visible. Hidden until loaded and the part label as fallback, as today |
| **L10** | No match: a dashed-border paragraph, 24 px padding | today's sentence *No clothes match these filters.* and *Clear filters* inside a 1 px dashed `--line` box |

Text is 13 px or more; controls 44 px tall; `.focus-ring` on everything focusable; nothing scrolls sideways at 375 px (a row that does not fit wraps).

## Goals

| ID | Change |
|---|---|
| **G1** | **One request, filters in the page.** `fetchGarments(effective)` with no filters, once per household (and per *Try again*). A new pure, exported module `frontend/src/components/wardrobe/garmentFilters.ts`: `matches(garment, {part, colour, wearer})` with exactly the server's rule (`backend/app/services/wardrobe.py:494-517`: colour matches main **or** second; `unassigned` = no wearer), and the counts. **Each group's counts use the other two filters, never its own**: part counts = garments matching colour and wearer; colour counts = matching part and wearer; a colour whose count is 0 is left out unless it is the chosen one. *N of M*: N = matching all three, M = all. |
| **G2** | **The address and the memory keep their meaning:** `?part=`, `?colour=`, `?wearer=` still drive the page, changed with `replace`; the wearer is remembered under `sg.wardrobe.wearer`; a wearer in the address wins over the remembered one; a remembered person who is no longer in the household is dropped, and the key removed, once people loaded well; kept when people failed. **While a remembered person waits for the people list, the garments area shows *Loading clothes…*, never a wrong list or the no-match box.** I111: no ref is read during render any more — fold `initialRef`, `userChoseWearerRef` and `dismissedRef` into state. An unknown part or colour in the address filters as the server did (nothing matches), and *Clear filters* leads out. |
| **G3** | **A wearer in force that has no button** (not in the list, or people failed) gets one extra option so the row never shows *Everyone* falsely: *Someone not in this household's list* once people loaded, *Current person* while loading or failed. |
| **G4** | **`ChoiceGroup`, additions only, defaults unchanged** so the add page and the editor render byte-for-byte as today: an option's `count?: number`; `tone?: "ring" \| "filled"` (filled = `--primary` ground and border, `--primary-foreground` text, no ring); `joined?: boolean` (no gaps, one outer border, inner dividers); `hideLabel?: boolean` (the group keeps its `aria-label`). The accessible name of a counted option is *Tops, 3*. |
| **G5** | **States:** household error, no household, loading, not found, error, as today in behaviour and words, under the heading *Wardrobe* instead of *Your clothes*. **The not-found page stays wordless** (no word of the hidden section). An empty wardrobe: heading, *0 of 0 garments shown* left out, *Add garment*, *Nothing here yet.*, and no filter rows. While the list loads or failed: heading and *Add garment*, no filter rows, no count. |
| **G6** | **`cropFrame.ts` goes** with its test file `cropFrame.sg414.test.ts`, once nothing imports it (`cropView.ts` has its own type). |

**Details settled here; where a row above is silent, these decide:**

- **D-a, names for tests and screen readers.** The groups are named *Part*, *Colour* and *Who wears it* (the drop-down keeps its label *Who wears it*); all three use `hideLabel` except the drop-down. A counted option shows *Tops 3* and is named *Tops, 3*. A card's link keeps today's name, the garment's caption alone; its colour-and-wearer line is tied to it by `aria-describedby`.
- **D-b, zero counts.** A part button always shows, with 0 when nothing matches. A garment in a part outside `PARTS` counts in *All parts* only. *All colours* counts the garments matching part and wearer, each once, colourless ones included.
- **D-c, the *Colour* button** depends on the whole list, not on the other filters: it shows when any garment has a colour or a colour is in the address. Its panel is always in the page and carries `hidden` when closed, so `aria-controls` points at something.
- **D-d, an unknown part or colour in the address** gets one extra chosen option at the end of its row, named by its slug, so *All parts* or *All colours* is never shown chosen while something filters.
- **D-e, while a remembered person waits for the people list** (garments already here): the wearer row shows, with *Current person* chosen, and can be used; the part and colour rows and the count line do not show yet; the garments area reads *Loading clothes…*. When the people request fails, the remembered person filters.
- **D-f, the drop-down** (above four people) carries the same extra option as G3 and the same remembered sentence.
- **D-g, the joined row when it wraps:** each button keeps its own 1 px border and overlaps its neighbour by 1 px (`margin: 0 -1px -1px 0`), so a second line stays joined to the first; the focus ring is never hidden under a neighbour.
- **D-i, which colours are listed:** G1 decides over L6. A colour is listed when its count (garments matching part and wearer) is above 0, or when it is the chosen one. With *Tops* chosen on the seven garments below: *All colours 2, Black 1, White 1*, no *Navy*.
- **D-j, no loop between the address and the memory.** What was in the address and in storage **when the page opened** is captured once (a lazy `useState`), and one state value records that the person chose or the stale id was dropped. The effect that copies the remembered wearer into the address, and the one that drops a stale id, test that captured value and that state, never the live address alone: otherwise each undoes the other.
- **D-k, the card's name** is 15 px (the mockup's written points give no size; judgement).
- **D-h, an empty wardrobe with a filter in the address** reads *Nothing here yet.*, not the no-match box.

**Not in this slice:** the side panel (look 2: a card still opens `/wardrobe/:id`), the garment page, the add page and the editor; the top bar's *Add item* at the screen edge.

## Old tests — the only ones you may edit, and only for these removals

| File | May change because |
|---|---|
| `sg414-wardrobe-gallery.sg414.test.tsx` | heading, *Add clothing* → *Add garment*, one list → one per part, `cropFrame` → the inner box, wearer text |
| `sg420-wardrobe-filters.sg420.test.tsx` | a filter change no longer sends a request: assert the cards shown, the address and the storage instead; drop-down → buttons; counts in names; the closed *Colour* button. **Every behaviour T1–T10 protects must still be asserted**: list each test with what it asserts now. Fixtures may change where the page now filters for itself: T3's garment must match its three filters, T8 needs one garment that does not match (an empty list reads *Nothing here yet.*, D-h), T7b now sees the garments request at once and asserts *Loading clothes…*, no card and no no-match box instead |
| `cropFrame.sg414.test.ts` | deleted with its subject |
| `sg422-wardrobe-editor.sg422.test.tsx` | only the heading in T13 (`:464`, `:470`) |
| `PageContainer.test.tsx` | additions only |

Any other old test that fails is reported with its first assertion and not edited.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-430-scratch/docker-config output/SG-430-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-430-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-430/docker.sock"
export TMPDIR="$PWD/output/SG-430-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-430/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** Every file you write outside tracked paths goes under `output/SG-430-scratch/`. **Never `/tmp`, for anything.** Commands run from the repository root, **with one exception: vitest and eslint run from `frontend/`** (its config sets jsdom) — as `(cd frontend && npx vitest run <files>)`. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-430-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` and say so.

## G7 — Tests first (FAIL), then the change (PASS)

Write the new tests first and run them (FAIL), then change the code and run them twice (PASS). Failure list and summary only, in `docs/worklogs/SG-430_fail.log` and `SG-430_pass.log`.

**New `frontend/src/components/wardrobe/garmentFilters.sg430.test.ts`** — **F1** `matches` for every filter alone and together, second colour, *unassigned*, a garment without colour; **F2** the three counts on the list below with a part, a colour and a wearer set, worked out by hand in the test's comments; a zero-count colour left out, the chosen one kept.

**New `frontend/src/routes/sg430-gallery-look.sg430.test.tsx`** (mocks as `sg420-…:1-160`). Seven garments, newest first: *Rain coat* jacket navy/white Sam with a tall photo (`crop` null, 384×512) · *Tee* top white nobody, photo with a wide crop · *Shirt* top black Alice · *Jeans* bottom navy Sam · *Dress* one-piece black Alice · *Boots* shoes black Sam · *Old thing* part `cape`, no colour, wearer `u9`.
- **U1** heading *Wardrobe*, *7 of 7 garments shown*, *Add garment* → `/wardrobe/add`; the container is `wide` with max width 1440 px.
- **U2** groups in order with headings and counts — *Tops 2, Jackets 1, Bottoms 1, One-pieces 1, Shoes 1, cape 1*, no *Accessories* — and the right cards in each.
- **U3** exactly **one** garments request, with no filter in it, after clicking a part, a colour and a wearer.
- **U4** *Tops*: cards *Tee*, *Shirt* only; *2 of 7 garments shown*; part counts unchanged; colour counts narrowed; address `?part=top`, navigation `REPLACE`.
- **U5** the *Colour* button: closed on load and with `?colour=navy` (reads *Colour: Navy*, cards *Rain coat*, *Jeans*); opens with `aria-expanded`; lists *All colours* and only owned colours in palette order; `?colour=white` shows *Rain coat* (by its second colour) and *Tee*, no other.
- **U6** wearer buttons *Everyone, Alice, Sam, Unassigned* in one group, the chosen one `aria-checked`; choosing stores and sets the address; the remembered sentence present; with five people a drop-down with the same choices in its place.
- **U7** remembered `u9`: people pending → *Loading clothes…*, no cards, no no-match box; people loaded → all cards, key removed; people failed → filtered to `u9` with *Current person* chosen, key kept. `?wearer=u9` with people loaded → *Someone not in this household's list* chosen.
- **U8** the card: name weight 600; *Navy · Sam* with the square's fill; *White · Unassigned*; *Old thing* shows no square and no wearer text.
- **U9** after load, the tall photo's inner box has height 100 % and width 75 %, the wide crop's width 100 % and the height worked out; the image's style equals `cropView`'s.
- **U10** empty wardrobe, list error with *Try again*, no match with *Clear filters* (clears all three and the memory), as G5 and L10.
- **U11** `ChoiceGroup` with no new prop renders the same markup as before for the add page's *Part* group: compare `outerHTML` with a string taken from the code **before** your change.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file, `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg430`, `sg426`, `sg422`, `sg420`, `sg418`, `sg416`, `sg414`, `sg411`, `sg409` and `PageContainer` **twice**. Logs `docs/worklogs/SG-430_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **106 files / 779 tests before this slice** (SG-426's measured gate; nothing in `frontend/` changed since), less `cropFrame`'s file, plus yours, **0 failed**. No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G6 done with their **exact** file and line; **L1–L10 one line each: built, with file and line, or not, with the reason**.
- **A3** — FAIL log: F1–F2 and U1–U10 fail before the change (U11 passes before and after: it is the control); all PASS after, twice.
- **A4** — Gate exact counts, 0 failed; lint clean on changed files; build OK.
- **A5** — The table of edited old tests: file, test, what it asserted, what it asserts now. Nothing it protected is lost.
- **A6** — `git diff --stat origin/automation..HEAD` quoted **before the push**: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-430-scratch`) before the report, the removal shown; `git status --short` clean.
- **A7** — `PB-3` vacuity: a failure would look like a second request on a filter, a count that uses its own filter, a colour nobody owns in the list, a wrong list flashing before people load, a remembered person dropped when people failed, *Everyone* shown chosen while a wearer filters, a part missing from the groups, a tall garment cut, a bit of photo outside the crop visible, the add page's buttons changed, the hidden section named while the switch is off. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.** Say plainly that jsdom does no layout: sizes on screen wait for the pictures.
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeGalleryPage.tsx`; `frontend/src/components/wardrobe/ChoiceGroup.tsx` (G4), `parts.ts` (plural labels, additions only), `garmentFilters.ts` (new), an optional new `GarmentTile.tsx` there; `cropFrame.ts` and its test (deleted); `frontend/src/components/shell/PageContainer.tsx` (the variant); `frontend/src/theme/tokens.css` (the gallery grid rule and additions; say what and why); the old tests named above; the two new test files; `docs/worklogs/SG-430*`; `output/SG-430-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every other route; the add page, the garment page and the editor; `fetchGarments`' signature; `cropView`.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files and `eslint` (both spellings), the build into scratch, `rm -rf output/SG-430-scratch` (exactly that path), `git add <exact paths>`, `git rm` on the two `cropFrame` files, `git commit`, `git diff`, `git show`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈700 s (`UNVERIFIED — my estimate`: SG-422, a whole new page with 17 test groups, took 308 s by the wrapper; this one also realigns two old test files). Order: G0, G7 tests (FAIL), G1, G4, G2, G3, L1–L10, G5, G6, old tests, PASS, G8.

## Report

Destination: `docs/worklogs/SG-430_report.md`, **under 120 lines, one fact per line, no paragraph over three lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last code commit, before the report's own); then engine elapsed against ≈700 s and every phase's seconds; each change with its exact file and line; the L1–L10 lines; the gate counts; the old-test table; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-430`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-430 | Report: docs/worklogs/SG-430_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
