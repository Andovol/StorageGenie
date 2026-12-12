# SG-420 — W-d3b: filters on the hidden gallery — part, colour, wearer sent to the server, kept in the URL, the last wearer remembered on this device; a filtered-empty state distinct from an empty wardrobe

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe`, its filter row and list states); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (W-e); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.76.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Slices: W-d, *"filters, per-device wearer memory"*), D76, D77; plan `docs/plans/2026-12-11-w-d-slicing.md` (W-d3 row, amended 2026-12-12: W-d3b); reviews SG418-A (blind, covered W-d3b's design) and SG420-B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The hidden gallery `frontend/src/routes/WardrobeGalleryPage.tsx` lists every garment of the household (`fetchGarments(householdId)`, `frontend/src/api/client.ts`, which sends only `household_id`). The server already filters (premises — confirm each):
- `GET /v1/wardrobe/garments?household_id=&part=&colour=&wearer=` (`backend/app/api/v1/wardrobe.py:75-87`); `_matches_filters` (`backend/app/services/wardrobe.py:496-516`): `part` equals the garment's part; `colour` matches the main **or** the second colour; `wearer=unassigned` matches garments with no wearer, any other value matches that wearer id (an unknown id matches nothing).
- The gallery probe `fetchWardrobePalette()` returns the palette `items` (`client.ts:212-222`), which the gallery today discards (`WardrobeGalleryPage.tsx`, its probe effect).
- W-d3a (SG-418) built `frontend/src/components/wardrobe/ChoiceGroup.tsx` — `label`, `options: {value: string | null; label; swatch?}`, `value`, `onChange`, optional `style`; roving tabIndex and arrow keys.
- The route-by-URL mocks in `frontend/src/routes/sg414-wardrobe-gallery.sg414.test.tsx` match garments by `u.includes("/v1/wardrobe/garments")` (`:143`, `:156`, `:177`) — a request with extra query keys still matches; with no filter chosen the request must stay exactly `household_id` only.

## Goals

| ID | Change |
|---|---|
| **G1** | **`client.ts`, additions only:** `fetchGarments(householdId, filters?: { part?: string; colour?: string; wearer?: string })` — each filter present and non-empty is added as its query key; with no filters the URL is unchanged from today. Every existing caller unchanged. |
| **G2** | **Filter row on the gallery** (shown once the probe is OK, above the list, in every list state — loading, error, empty, items): `ChoiceGroup` *Part* — `{value: null, label: "All parts"}` then `PARTS` from `parts.ts`; `ChoiceGroup` *Colour* — `{value: null, label: "All colours"}` then the probe's palette items with `swatch` = slug, label `paletteLabel`; a labelled `<select>` *Who wears it* (`<label htmlFor>`) — `""` *Everyone*, `"unassigned"` *Unassigned*, then each person by `display_name` (value = id). Text 13 px+, controls 44 px tall, square corners, `tokens.css` roles, `.focus-ring`. |
| **G3** | **Filters in the URL, sent to the server.** The filters are read from the query (`useSearchParams`, keys `part`, `colour`, `wearer`); choosing a filter writes the query with `{ replace: true }` (no history entry per click — judgement); *All parts* / *All colours* / *Everyone* remove their key. The garments request carries the current filters (G1) and re-runs when they change. **One request on load:** the effective filters are computed during render (URL, else the remembered wearer — G4), so the first garments request already carries them; writing the remembered wearer into the URL must not cause a second request (the effective value does not change) — **the garments effect depends on the three primitive filter strings, never on the `searchParams` object** (SG420-B). |
| **G4** | **The last wearer, remembered on this device:** one `localStorage` key `sg.wardrobe.wearer`. Choosing a person or *Unassigned* stores it; choosing *Everyone* removes the key. On load, **when the URL has no `wearer`**, a stored value is the effective wearer and is written into the URL (`replace`). **Reconcile only against a loaded people list (SG418-A):** when `fetchHouseholdUsers` **succeeds** and the effective wearer **came from storage** and is neither `unassigned` nor a listed id, remove the key and drop to *Everyone* (one new request without `wearer`). When the people request fails, keep the stored wearer. A `wearer` named **in the URL** is never dropped — an unknown one simply shows the filtered-empty state. **No flash, no clobber (SG420-B):** when the effective wearer came from storage and is a person id (not `unassigned`), the **first garments request waits until the people request has settled** (success or failure), so a stale id never shows *No clothes match these filters.* first and the load still makes one garments request; and the reconcile acts **only while the wearer is still the one taken from storage** — once the user chooses any wearer, a late people answer changes nothing (keep a flag, e.g. a ref, cleared on the user's first wearer choice). |
| **G5** | **Two empty states:** no filter active and no garments → today's *Nothing here yet.* (unchanged); **at least one filter active and no garments** → *No clothes match these filters.* and a button *Clear filters* that removes all three query keys and the `localStorage` key (one new request with no filters). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-420-scratch/docker-config output/SG-420-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-420-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-420/docker.sock"
export TMPDIR="$PWD/output/SG-420-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-420/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-420-scratch/`. Never `/tmp`, for anything.** Every command from the repository root. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-420-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** Where `npx` is absent, run the same tool from `frontend/node_modules/.bin/` (SG-418 had to) and say so.

## G7 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-420_fail.log` and `SG-420_pass.log`. **Each new test file covers code that exists before the change where it can** — the gallery exists, so these tests import `WardrobeGalleryPage` and must fail on their **assertions**, not on an import.

New `frontend/src/routes/sg420-wardrobe-filters.sg420.test.tsx` — reuse the household mock, the `useAssets` mock, `okJson` and the route-by-URL `fetch` mock of `sg414-wardrobe-gallery.sg414.test.tsx` (read it first; household `h1`); palette `{"items": ["black","navy","white"]}`; users `[{id:"u1",…},{id:"u2",display_name:"Sam",…}]`. Render inside `<MemoryRouter initialEntries={[<path>]}>` with `<Routes><Route path="/wardrobe" …/></Routes>` and a tiny location probe (a component rendering `useLocation().search` and `useNavigationType()` into `data-testid`s) to read the URL and prove `replace` (a filter click leaves the navigation type `REPLACE`, never `PUSH`; `MemoryRouter` keeps no `window.history`, so this is the check — SG420-B). **Wait for the people options to appear in the select before counting garments requests "after load"** (no race in the assertion). **`localStorage.clear()` in `beforeEach`.** Count garments requests by URL and parse their query with `new URL(u, "http://x").searchParams`.
- **T1** the filter row: radiogroup *Part* with *All parts* + 6 parts; radiogroup *Colour* with *All colours* + 3 colours; a select labelled *Who wears it* with *Everyone*, *Unassigned*, the two people.
- **T2** at `/wardrobe`: the first garments request has no `part`/`colour`/`wearer`; click *Jacket* → a new request with `part=jacket`; the URL search contains `part=jacket`; click *All parts* → request without `part`, URL without it.
- **T3** at `/wardrobe?part=shoes&colour=white&wearer=u2`: **exactly one** garments request after load (wait for the list), carrying all three; *Shoes*, *White* checked; the select shows *Sam*.
- **T4** choose *Sam* → `localStorage` `sg.wardrobe.wearer` = `u2`, request `wearer=u2`; choose *Unassigned* → stored `unassigned`; choose *Everyone* → key removed, request without `wearer`.
- **T5** stored `u2`, at `/wardrobe` → the first garments request carries `wearer=u2`, **one** request total after people load, URL gains `wearer=u2`.
- **T6** stored `u9` (not a person), users OK → after people load, a request without `wearer`, the key removed, URL without `wearer`.
- **T7** stored `u9`, users 500 → the key kept, the request with `wearer=u9` stands, no request without `wearer`.
- **T7b** (no flash) stored `u9`, the users answer held back by a deferred promise in the mock: no garments request is made while it is pending and *No clothes match these filters.* is absent; resolve it OK → exactly one garments request, without `wearer`.
- **T7c** (no clobber) stored `u2`, users deferred; the user picks *Unassigned* in the select while users are pending; resolve users with a list **without** `u2` → the latest garments request carries `wearer=unassigned` and the key is `unassigned` (the late reconcile changed nothing).
- **T2** also asserts the navigation type is `REPLACE` after the click.
- **T8** at `/wardrobe?wearer=u9`, users OK, garments `[]` → *No clothes match these filters.* (not *Nothing here yet.*), the URL keeps `wearer=u9`; click *Clear filters* → a request with no filters, URL search empty, key absent.
- **T9** at `/wardrobe`, garments `[]` → *Nothing here yet.*, no *No clothes match these filters.*, no *Clear filters*.
- **T10** keyboard: the *Colour* group has exactly one `tabIndex` 0; `ArrowRight` from it → *Black* checked and a request with `colour=black`.

**SG-409's, SG-411's, SG-416's and SG-418's tests stay unchanged and pass** (with no filter the garments request is unchanged — SG-414's mocks match by `includes`). **One permitted edit to an old test, and only this one (SG420-B):** `sg414-wardrobe-gallery.sg414.test.tsx:189-192` (T5) reads text order from `document.body.textContent` and finds *Bob* with `screen.getByText` — the filter row above the list adds *Jacket*, *Shoes* (part options) and *Bob* (a wearer `<option>`) earlier in the page, so T5 would fail by construction, not by a defect. Change those four lines to read from the gallery list only: take the list (`screen.getByRole("list")` or the `ul` T5 already queries — say which) and use its `textContent` for the two `indexOf` lines and `within(<list>).getByText("Bob")`; **every assertion keeps its meaning** (API order of the captions, the wearer's name under `B`). Any other old-test edit is a STOP. Quote the before/after of those lines in the report. Commits `SG-420 G7: tests`, `SG-420 G1-G5: …`. PASS twice.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file (only the known `App.household-nav.test.tsx` error is allowed in a whole-tree run), `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then vitest on the named files matching `sg420`, `sg418`, `sg416`, `sg414`, `sg411`, `sg409` (enumerate them with `rg --files frontend/src | rg 'sg4(09|1[1468]|20)'` and list them) **twice**. Logs `docs/worklogs/SG-420_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **101 files / 718 tests before this slice** (SG-418's measured gate; SG-419 changed no code) **+ 1 new file and its tests, 0 failed**. **For every old test that now fails: file, test name, first assertion, one line why.** No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, exact integers**.
- **A2** — G1–G5 done with their **exact** file and line; every premise in § Why confirmed or falsified (named).
- **A3** — FAIL log: T1–T8, T7b, T7c and T10 fail on their assertions before the change (name each; T7b may fail only on its request-count or filter assertion — say which); **T9 passes before** (today's empty state — a regression guard; say so); all PASS after, twice.
- **A4** — Gate exact counts; zero old failures, or each fixed in product code and named; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited except SG-414 T5's four lines (before/after quoted); no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-420-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like a filter not sent, a filter sent without being chosen, two garments requests on load, a URL that loses a filter on reload, a history entry per click (say how `replace` is checked, or name it unproven), a remembered wearer not applied, a remembered wearer dropped while the people list failed, a URL wearer dropped, a stale remembered wearer kept after the people list loaded, the wrong empty state, *Clear filters* leaving a key behind, an old gallery test edited or failing. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD); the publish block below quoted in the report as run. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/WardrobeGalleryPage.tsx` (G2–G5); `frontend/src/api/client.ts` (G1 — additions only: the optional `filters` parameter); `frontend/src/components/wardrobe/ChoiceGroup.tsx` (only if a prop is genuinely needed — additions only, existing behaviour and SG-418's tests unchanged; say what and why); `frontend/src/theme/tokens.css` (additions only, if needed — say what and why); the one new test file; `frontend/src/routes/sg414-wardrobe-gallery.sg414.test.tsx` **lines 189-192 only**, as § G7 permits; `docs/worklogs/SG-420*`; `output/SG-420-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every existing route, the nav, every `client.ts` function's behaviour and messages, every W-c, W-d1, W-d2 and W-d3a state, sentence, request and save body; the gallery's tiles, captions, crop frames and list states exactly as SG-414 tests them.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written (its `mkdir`, `export`, `echo`, `ls`, `curl`, `git`) and the end health `curl`, `date`, `rg`, the `make` frontend gate, vitest on named files (`npx vitest` or `frontend/node_modules/.bin/vitest`), `eslint` (same two spellings), the build into scratch, `rm -rf output/SG-420-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈550 s (`UNVERIFIED — my estimate`: SG-418, one component, one page edit and 8 tests, took 477 s by the wrapper; this is one page with more state, a client addition and 10 tests). Order: G0, G7 tests (FAIL), G1, G2–G5, PASS, G8.

## Report

Destination: `docs/worklogs/SG-420_report.md`, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD; then engine elapsed against ≈550 s and every phase's seconds; each change with its exact file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-420`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-420 | Report: docs/worklogs/SG-420_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
