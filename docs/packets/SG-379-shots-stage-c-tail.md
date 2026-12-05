# SG-379 — Screenshots of the stage C tail (SG-364 s15–s20) at 375 and 1440 on a scratch app, proven from the DOM

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named; **no test suite runs here** — the gates are green (`docs/worklogs/SG-365_report.md`, `SG-377_report.md`). **`lang/frontend.md` binds** (`PG-SC-16`): 375 and 1440 CSS px, overflow and clipping checked at both; this repo has no `DESIGN.md` — values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-379*` and `docs/worklogs/SG-379_shots/`.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — throwaway SQLite files under scratch. No live database read or write.
**Restart: none.**
**Provider: none.** No key, no `.env`, no spend; no network call to any provider.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-12-05: *"shots at 375 and 1440 of the tail (SG-364 s15–s20) and D50 (SG-371 s21–s25) on a scratch app"*; the owner: *"design, look and feel are very important, so hold every screen to that, and open every screenshot yourself."*

## Why this exists

The stage C tail (SG-364–SG-366, I44–I51) is live but never seen. The states its builder named, with how a browser reaches each, are in `docs/worklogs/SG-364_report.md` (lines ~48-53, s15–s20). Expected (`UNVERIFIED` — establish each from the code, `PB-1`): a non-catalog page header at 375 keeps *Add item* on one line; the add page has square inputs and a square drop zone, *Add to catalog* and *Add several from photos* at 44 px; a pending review card with a *Use by* date shows the date input beside the app-words date (*20 Jun 2027* style); List at 375 cuts *Category* until scrolled and shows *Swipe for more* until the end; the item page's *More about this item* has no *Use it up* heading and has *Edit name and amount*; *Details* on dark are muted 13 px with no *You entered* on user lines, and *Evidence* links show the file name or *Photo* in the link colour.

**Binding from SG-321 / SG-326 / SG-333 / SG-340 / SG-358 / SG-359:** fill every input with the native value setter plus `input` and `change` events so React commits it; set the theme and items per row the way SG-333 did; start the backend with `CORS_ORIGINS` naming the scratch frontend origin (SG-358 had to restart for it).

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-379-scratch/docker-config output/SG-379-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-379-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-379/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-379-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-379-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-379/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside `docs/worklogs` goes under `output/SG-379-scratch/`** — logs, the seed script, the Node script, Chrome's `--user-data-dir`, npm's cache, every `tee`, `curl -o`, redirect and probe. **Never `/tmp`, for anything.** `output/` itself and `output/dispatch` are never touched. **Run every command from the repository root.**

## G1 — The scratch app, servers in the background

A fresh SQLite under `output/SG-379-scratch/` by the project's migrations (`alembic upgrade head`). Scripts that import the app set `DATABASE_URL` and `STORAGE_ROOT` to scratch paths **before** importing it. **Data made through the API as SG-358 did** (`docs/worklogs/SG-358_report.md` §A2; 256 × 256 drawn-shape PNGs), **dates computed from the run's own `date`**:

- ***Olive Oil* × 3 packs** (past, in 5 days, in 6 months; one photo attached; counted unit *bottle*, amount 2 on one pack; at least three details so *Details* has statements), classified *Food & beverages*.
- **Twelve more items**, mixed kinds, so List at 375 has rows to scroll and the catalog is not empty.
- **One pending review candidate with a *Use by* date, no provider spend,** by a scratch-only Python script running the steps of `backend/tests/test_sg304_duplicate_pack.py`'s `_setup` (`ScriptedPhase2Provider`) against the scratch database — SG-358's method; the scripted answer carries an expiry date about seven months ahead. If that path cannot carry a date, say so and set the date through the card's own date input in the browser before shot 05. Guard the provider's network call with a function that raises, as SG-358 did, and quote that it never fired. Nothing in `backend/` is changed.

Backend started with `SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY= SG_CONSENT=false CORS_ORIGINS=http://127.0.0.1:14379` and `cwd=backend`, so the root `.env` is not read. Never port 8003, the live container or the stored files.

Ports and the build, literally:

```
export SG379_API=http://127.0.0.1:18379
VITE_API_BASE="$SG379_API" npm --prefix frontend run build -- --outDir "$PWD/output/SG-379-scratch/build"
grep -o '127\.0\.0\.1:18379' output/SG-379-scratch/build/assets/index-*.js | wc -l   # must be > 0
grep -o '8003' output/SG-379-scratch/build/assets/index-*.js | wc -l                 # must be 0, else STOP
```

**Start every server in the background**, backend on `127.0.0.1:18379`, frontend on `127.0.0.1:14379`:

```
nohup <server command> > output/SG-379-scratch/logs/<name>.log 2>&1 &
echo $! > output/SG-379-scratch/<name>.pid
for i in $(seq 1 30); do curl -s -o /dev/null -w '%{http_code}' <url> | grep -q 200 && break; sleep 2; done
```

**Immediately before the first shot, probe both servers again for 200**; a server not answering is restarted once the same way, and the restart is stated.

## G2 — The shots

Headless Chrome driven by a Node script in scratch speaking the DevTools Protocol (built-in `WebSocket`, no install). Full-page screenshots into `docs/worklogs/SG-379_shots/`, in this order:

| Shot | State | Screen | Theme | Width |
|---|---|---|---|---|
| 01 | s15 | `/pantry` as loaded | light | 375 |
| 02 | s15 | `/inbox` as loaded | dark | 1440 |
| 03 | s16 | `/capture` as loaded | light | 375 |
| 04 | s16 | `/capture` as loaded | dark | 1440 |
| 05 | s17 | the pending review card with its *Use by* date | light | 375 |
| 06 | s17 | same | light | 1440 |
| 07 | s18 | catalog in List density, scrolled to the start | light | 375 |
| 08 | s18 | same List, scrolled to the end of its own scroll region | light | 375 |
| 09 | s19 | item page *Olive Oil*, *More about this item* open | light | 375 |
| 10 | s19 | same | light | 1440 |
| 11 | s20 | same item page, *More* open, *Details* and *Evidence* in view | dark | 375 |
| 12 | s20 | same | dark | 1440 |

**No write in this slice except the seed** (and 05's date, only if G1 says the script could not carry it). Scratch database only.

**Proof per shot, read from the DOM through the same DevTools session, into `docs/worklogs/SG-379_shots/INDEX.md`:**

- sha256 (12) and size; the on-screen text that proves the state.
- Computed `background-color` of `body` and the main wrapper (name the selector); computed `font-family` of the heading, one body text node, one button.
- **Every visible button and link: label, computed `background-color` and `color`, contrast ratio as a number** on its effective background; every visible date line: text, colour, ratio. Missing or "n/a" fails the shot.
- **Smallest computed `font-size`** among visible text nodes; every node under 13 px quoted.
- **Corners:** `border-radius` of one card or panel, one button and one input (expected `0px`).
- **Every visible button's and input's height** (expected ≥ 44 px on every 375 shot).
- **`document.documentElement.scrollWidth` vs `clientWidth`** on every shot (expected equal; the List's own scroll region named separately with its `scrollWidth`/`clientWidth` and `scrollLeft`).
- On 01–02: the header's *Add item* control — its `getBoundingClientRect()` height and its line count (`Range.getClientRects().length` on its text).
- On 03–04: every input's and the drop zone's `border-radius`; *Add to catalog* and *Add several from photos* heights.
- On 05–06: the date input's value and the app-words date text beside it; the card's buttons and their heights.
- On 07–08: the visible column headers; whether *Category* is visible (07: expected cut; 08: expected visible); the *Swipe for more* cue's text and whether it shows (07: yes; 08: no).
- On 09–10: every section heading inside *More* (expected no *Use it up*); the *Edit name and amount* control.
- On 11–12: each *Details* line's text, `font-size` and `color` with ratio (expected 13 px, muted, no *You entered* on user lines); each *Evidence* link's text and computed `color` (expected the link colour, a file name or *Photo*).
- **Layout claims:** any statement that something wraps, crowds or clips quotes that element's `getBoundingClientRect()` **and** says what the image shows there. **A claim the image does not show is a defect.**
- On every shot: **none** of `[object Object]`, `display_name`, `expiry_date`, `Candidate`, `Untitled`, `noname`, `AWAITING_REVIEW`, `ACTIVE`, `ARCHIVED`, `unknown`, `Manual expiry entry`, `Import Asset`, `deterministic`, `extraction`, `You entered`, and **no ISO stamp** (`\d{4}-\d{2}-\d{2}`) in `document.body.innerText` (quote the check; list each hit).
- **No two shots share a hash** — check it and quote the check.

A shot failing its proof is retaken once, then reported failed — **never described as showing what it does not.**

**Design notes, not fixes:** for each shot, two or three lines for an owner who cares about design. **Check each by name, every shot:** clipping, crowding or overflow; mismatched surfaces; text under 13 px; weak contrast; developer wording; date wording; corners. **Open each PNG before writing its notes, then re-read each note against the image: every defect visible in the image is named** (SG-333, SG-340 and SG-345 each missed a gap plain in their own images). Report it; change nothing.

Stop the servers by the PIDs in the `.pid` files, never `pkill -f`; **remove `output/SG-379-scratch/` by that exact path before writing the report.**

## Acceptance criteria

- **A1** — Preflight proven; health 200 start and end; phase seconds from stamps.
- **A2** — Scratch app on 18379/14379, background starts with PID and 200 quoted, the pre-shot re-probe quoted; bundle check quoted; how the candidate and its date were made and the evidence of no provider network call; the run date.
- **A3** — Every shot with hash, size, proving text and every DOM read listed in G2; distinct-hash check.
- **A4** — Design notes per shot, each defect visible in the image named.
- **A5** — Zero product, test, backend, migration, Dockerfile, compose, lockfile, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like *Add item* on two lines, a rounded input or drop zone, a control under 44 px at 375, a review date with no app-words date, *Category* visible at the start of List at 375 or the cue still shown at the end, a *Use it up* heading, *You entered* on a user line, a Details line under 13 px, an Evidence link not in the link colour, sideways scroll, an ISO date, two shots with one hash, a bundle pointing at 8003. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-379*`, `docs/worklogs/SG-379_shots/` only. **Any product or test file change is a STOP.**
- **Authorised runtimes:** the preflight; the project's migrations on a scratch file; one scratch seeding script and one scratch candidate script; the frontend build into scratch; the scratch servers on `127.0.0.1:18379` and `:14379`, in the background; headless Chrome; a Node DevTools script in scratch. No install, no other port, no image build.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend build **300 s**; scratch server start **60 s** each (the call itself returns at once); one screenshot **60 s**; ordinary commands **120 s**. No interactive command, no foreground server.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, stop the servers, remove scratch, commit, write the report, publish — whatever is left.** **No optional goal.** Expected ≈950 s (`UNVERIFIED — my estimate`: SG-358 eleven shots, SG-359 ten). Take the shots in table order; a stop leaves the rest `REMAINING`, named per shot.

## Report

Destination: `docs/worklogs/SG-379_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; how the servers were started, the photos and the candidate made; the shot table with every proof; the design notes; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-379`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-379 | Report: docs/worklogs/SG-379_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
