# SG-380 — Screenshots of D50 (SG-371 s21–s25) at 375 and 1440 on a scratch app, proven from the DOM, plus a browser check of I59

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named; **no test suite runs here** — the gates are green (`docs/worklogs/SG-372_report.md`, `SG-377_report.md`). **`lang/frontend.md` binds** (`PG-SC-16`): 375 and 1440 CSS px, overflow and clipping checked at both; this repo has no `DESIGN.md` — values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-380*` and `docs/worklogs/SG-380_shots/`. It needs SG-377 (I59) on the base: `git log --oneline -1 --grep='SG-377 G1' origin/automation` prints a commit, else STOP in G0.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — throwaway SQLite files under scratch. No live database read or write.
**Restart: none.**
**Provider: none.** No key, no `.env`, no spend; no network call to any provider.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-12-05: *"shots at 375 and 1440 of the tail (SG-364 s15–s20) and D50 (SG-371 s21–s25) on a scratch app"*; the owner: *"design, look and feel are very important, so hold every screen to that, and open every screenshot yourself."*

## Why this exists

D50 (SG-369–SG-373) is live as `release-sg373` but never seen; I59 (SG-377) fixed the side panel's reset when the kind list lands late. The states the D50 builder named, with how a browser reaches each, are in `docs/worklogs/SG-371_report.md` (lines ~90-94, s21–s25). Expected (`UNVERIFIED` — establish each from the code, `PB-1`): the catalog's kind tabs count by the item's effective kind (a hand-added food item counts under *Food & beverages*); the Gone view's tab counts equal the rows it lists; an old saved search keyed on `asset_type` reopens as one removable chip *Older kind: <label>* with the tabs on *All*; the item page's *Kind of item* reads the effective kind, never *Uncategorized* beside a food shelf life; the side panel's *Kind of item* is a choice from the Pantry kinds, *Choose a kind* where only older free text exists, and choosing *Non-perishable* on an item with an active date asks *This will clear the active date; the old value stays in the audit.* — a native `window.confirm` (`frontend/src/components/shell/ItemInspectorDrawer.tsx:~304`), so it is captured from DevTools, not from an image.

**Binding from SG-321 / SG-326 / SG-333 / SG-340 / SG-358 / SG-359:** fill every input with the native value setter plus `input` and `change` events so React commits it; set the theme and items per row the way SG-333 did; start the backend with `CORS_ORIGINS` naming the scratch frontend origin (SG-358 had to restart for it).

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-380-scratch/docker-config output/SG-380-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-380-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-380/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-380-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-380-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-380/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside `docs/worklogs` goes under `output/SG-380-scratch/`** — logs, the seed script, the Node script, Chrome's `--user-data-dir`, npm's cache, every `tee`, `curl -o`, redirect and probe. **Never `/tmp`, for anything.** `output/` itself and `output/dispatch` are never touched. **Run every command from the repository root.**

## G1 — The scratch app, servers in the background

A fresh SQLite under `output/SG-380-scratch/` by the project's migrations (`alembic upgrade head`). Scripts that import the app set `DATABASE_URL` and `STORAGE_ROOT` to scratch paths **before** importing it. **Data made through the API as SG-358 did** (`docs/worklogs/SG-358_report.md` §A2; 256 × 256 drawn-shape PNGs), **dates computed from the run's own `date`**:

- ***Olive Oil*** — 2 live packs (in 5 days, in 6 months; one photo), classified *Food & beverages*.
- ***Rice*** — one pack, **never classified** (`asset_type` `unknown`), so it lands in *Uncategorized* and matches the old saved search.
- ***Bread*** and ***Cheese*** — classified *Food & beverages*, then marked gone (*Used up*) through the scratch API, so the Gone view lists 2.
- ***Drill*** — one item whose only kind is older free text: set by a scratch API `PATCH /v1/assets/{id}` with `asset_type: "Hardware & Tools"` (the server schema still accepts it, `backend/app/schemas/asset.py:~20`); quote the call.
- ***Yogurt*** — classified *Food & beverages* with an **active date** (in 10 days), for the date-clear question.
- **One old saved search** by a scratch API `POST /v1/saved-searches?household_id=<id>` with `query: {"asset_type": "unknown"}`, named *Old uncategorized*; quote the call and its 201.
- ***Milk*** is added **in the browser** before shot 01, through `/capture` with *Kind* *Food & beverages* (s21's route) — the one browser write before the shots.

Backend started with `SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY= SG_CONSENT=false CORS_ORIGINS=http://127.0.0.1:14380` and `cwd=backend`, so the root `.env` is not read. Never port 8003, the live container or the stored files.

Ports and the build, literally:

```
export SG380_API=http://127.0.0.1:18380
VITE_API_BASE="$SG380_API" npm --prefix frontend run build -- --outDir "$PWD/output/SG-380-scratch/build"
grep -o '127\.0\.0\.1:18380' output/SG-380-scratch/build/assets/index-*.js | wc -l   # must be > 0
grep -o '8003' output/SG-380-scratch/build/assets/index-*.js | wc -l                 # must be 0, else STOP
```

**Start every server in the background**, backend on `127.0.0.1:18380`, frontend on `127.0.0.1:14380`:

```
nohup <server command> > output/SG-380-scratch/logs/<name>.log 2>&1 &
echo $! > output/SG-380-scratch/<name>.pid
for i in $(seq 1 30); do curl -s -o /dev/null -w '%{http_code}' <url> | grep -q 200 && break; sleep 2; done
```

**Immediately before the first shot, probe both servers again for 200**; a server not answering is restarted once the same way, and the restart is stated.

## G2 — The shots

Headless Chrome driven by a Node script in scratch speaking the DevTools Protocol (built-in `WebSocket`, no install). Full-page screenshots into `docs/worklogs/SG-380_shots/`, in this order:

| Shot | State | Screen | Theme | Width |
|---|---|---|---|---|
| 01 | s21 | catalog, *Food & beverages* tab selected | light | 1440 |
| 02 | s21 | same | dark | 375 |
| 03 | s22 | catalog *Gone* view, tabs with counts | light | 1440 |
| 04 | s22 | same | light | 375 |
| 05 | s23 | *Old uncategorized* reopened — chip in view, tabs on *All* | light | 1440 |
| 06 | s23 | same | light | 375 |
| 07 | s24 | item page *Milk*, *Kind of item* in view | light | 375 |
| 08 | s24 | same | dark | 1440 |
| 09 | s25 | side panel on *Yogurt*, *Kind of item* choice in view | light | 1440 |
| 10 | s25 | side panel on *Drill* — older text with *Choose a kind* | light | 375 |
| 11 | I59 | side panel on *Olive Oil* after the held taxonomy lands (below) | light | 375 |

**The s25 question (after shot 09, no image):** in the *Yogurt* panel choose *Non-perishable* and save. Enable `Page.javascriptDialogOpening`; quote the dialog's `message` verbatim; answer it with `Page.handleJavaScriptDialog` `accept: false` (*Cancel*); with `Network` enabled, quote that **no** classification or PATCH request left after the dismissal (count requests to `/v1/assets/` between the dialog and 3 s later). Then read back *Yogurt*'s date through the scratch API — unchanged.

**The I59 check (shot 11):** with `Fetch.enable` on the pattern `*/v1/taxonomy*`, reload the catalog and open the *Olive Oil* panel; while the taxonomy request is held (`Fetch.requestPaused` received, not yet continued), type *Olive Oil extra* into the name and `3` into the amount with the native setter; then `Fetch.continueRequest`; wait for the kind choice to show *Food & beverages*; read both field values and the kind choice from the DOM, then take shot 11. Expected: the typed values stay. **Save nothing.** If the panel cannot open while the taxonomy is held, say so and how far it got — that is a finding, not a STOP.

**Writes in this slice:** the seed, the Milk add (s21), and nothing else — the s25 *Cancel* and the I59 check save nothing. Scratch database only.

**Proof per shot, read from the DOM through the same DevTools session, into `docs/worklogs/SG-380_shots/INDEX.md`:**

- sha256 (12) and size; the on-screen text that proves the state.
- Computed `background-color` of `body` and the main wrapper (name the selector); computed `font-family` of the heading, one body text node, one button.
- **Every visible button and link: label, computed `background-color` and `color`, contrast ratio as a number** on its effective background; every visible date line: text, colour, ratio. Missing or "n/a" fails the shot.
- **Smallest computed `font-size`** among visible text nodes; every node under 13 px quoted.
- **Corners:** `border-radius` of one card or panel, one button and one input (expected `0px`).
- **Every visible button's and input's height** (expected ≥ 44 px on every 375 shot).
- **`document.documentElement.scrollWidth` vs `clientWidth`** on every shot (expected equal; the List's own scroll region named separately with its `scrollWidth`/`clientWidth` and `scrollLeft`).
- On 01–02: every tab's label and count; the rows listed under the selected tab (names), and that their number equals the tab's count.
- On 03–04: every tab's label and count in the Gone view; the rows listed (expected *Bread*, *Cheese*); the facets request URL read from `Network` (expected `status=ARCHIVED`).
- On 05–06: the chip's text and its remove control's height; which tab is selected; the rows listed (expected *Rice*); the list request URL (expected `asset_type=unknown`, no `kind=`). Then remove the chip and quote the next list request (no `asset_type`).
- On 07–08: the *Kind of item* line's text; any *Uncategorized* on the page (expected none); whether a *Shelf life* line repeats the kind (expected hidden).
- On 09–10: the kind control's type (`select` or other), its options' labels in order, the selected one; on 10 the older text shown and the *Choose a kind* text.
- On 11: the held-request evidence (`requestPaused` id, continue stamp); the name and amount values after the taxonomy landed; the kind choice.
- **Layout claims:** any statement that something wraps, crowds or clips quotes that element's `getBoundingClientRect()` **and** says what the image shows there. **A claim the image does not show is a defect.**
- On every shot: **none** of `[object Object]`, `display_name`, `expiry_date`, `Candidate`, `Untitled`, `noname`, `AWAITING_REVIEW`, `ACTIVE`, `ARCHIVED`, `unknown`, `Manual expiry entry`, `Import Asset`, `deterministic`, `extraction`, `asset_type`, and **no ISO stamp** (`\d{4}-\d{2}-\d{2}`) in `document.body.innerText` (quote the check; list each hit).
- **No two shots share a hash** — check it and quote the check.

A shot failing its proof is retaken once, then reported failed — **never described as showing what it does not.**

**Design notes, not fixes:** for each shot, two or three lines for an owner who cares about design. **Check each by name, every shot:** clipping, crowding or overflow; mismatched surfaces; text under 13 px; weak contrast; developer wording; date wording; corners. **Open each PNG before writing its notes, then re-read each note against the image: every defect visible in the image is named** (SG-333, SG-340 and SG-345 each missed a gap plain in their own images). Report it; change nothing.

Stop the servers by the PIDs in the `.pid` files, never `pkill -f`; **remove `output/SG-380-scratch/` by that exact path before writing the report.**

## Acceptance criteria

- **A1** — Preflight proven; health 200 start and end; phase seconds from stamps.
- **A2** — Scratch app on 18380/14380, background starts with PID and 200 quoted, the pre-shot re-probe quoted; bundle check quoted; every seed API call quoted (status only, no ids beyond scratch); the SG-377 base check; the run date.
- **A3** — Every shot with hash, size, proving text and every DOM read listed in G2; the s25 dialog message, the no-request count and the date read-back; the I59 held-request evidence and field values; distinct-hash check.
- **A4** — Design notes per shot, each defect visible in the image named.
- **A5** — Zero product, test, backend, migration, Dockerfile, compose, lockfile, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like a tab count that differs from its rows, a Gone count from the live scope, an old search returning other items or showing no chip, *Uncategorized* beside a food item, a free-text kind box in the side panel, no question before a date clear, a request after *Cancel*, a typed field reset when the taxonomy landed, a control under 44 px at 375, a text node under 13 px, sideways scroll, an ISO date, two shots with one hash, a bundle pointing at 8003. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-380*`, `docs/worklogs/SG-380_shots/` only. **Any product or test file change is a STOP.**
- **Authorised runtimes:** the preflight; the project's migrations on a scratch file; one scratch seeding script; the frontend build into scratch; the scratch servers on `127.0.0.1:18380` and `:14380`, in the background; headless Chrome; a Node DevTools script in scratch. No install, no other port, no image build.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend build **300 s**; scratch server start **60 s** each (the call itself returns at once); one screenshot **60 s**; ordinary commands **120 s**. No interactive command, no foreground server.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, stop the servers, remove scratch, commit, write the report, publish — whatever is left.** **No optional goal.** Expected ≈1000 s (`UNVERIFIED — my estimate`: SG-358 eleven shots, SG-359 ten; plus the dialog and held-request checks). Take the shots in table order; a stop leaves the rest `REMAINING`, named per shot.

## Report

Destination: `docs/worklogs/SG-380_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; how the servers were started and the data made; the shot table with every proof; the design notes; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-380`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-380 | Report: docs/worklogs/SG-380_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
