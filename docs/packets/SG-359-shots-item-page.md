# SG-359 — Screenshots of polish B (the item page) at 375 and 1440 on a scratch app, proven from the DOM

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named; **no test suite runs here** — the gate is green (`docs/worklogs/SG-357_report.md`). **`lang/frontend.md` binds** (`PG-SC-16`): 375 and 1440 CSS px, overflow and clipping checked at both; this repo has no `DESIGN.md` — values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-359*` and `docs/worklogs/SG-359_shots/`.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — throwaway SQLite files under scratch. No live database read or write.
**Restart: none.**
**Provider: none.** No key, no `.env`, no spend; no network call to any provider.

**Contract:** recorded `0.69.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27: *"Both approved."* (D48, D49 — finish stage C first); the owner: *"design, look and feel are very important, so hold every screen to that, and open every screenshot yourself."*

## Why this exists

Polish B (SG-351–SG-353) is live as `release-sg354` but never seen. Expected (`UNVERIFIED` — establish each from the code, `PB-1`): a pack's *Edit* opens quiet rows — date with the app-words date beside it, *Date type*, amount, one *Save*, *Clear date*, *Thrown away* / *Given away*; an item with no kind asks *Kind* first with the date disabled (*Choose a kind first*); a proposed date reads *Proposed date* and Save reads *Accept date*; a failed part of a Save shows a red line naming it; *More about this item* has *Choose files* → names → *Attach*, Details as statements, no *Enrich*; *Undo* is a button; every control ≥ 44 px on a phone. The states the builders named: `docs/worklogs/SG-351_report.md` s1–s4, `SG-352_report.md` s5–s8.

**Binding from SG-321 / SG-326 / SG-333 / SG-340:** fill every input with the native value setter plus `input` and `change` events so React commits it; set the theme and items per row the way SG-333 did.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-359-scratch/docker-config output/SG-359-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-359-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-359/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-359-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-359-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-359/
docker version
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

`docker version` shows a **Server** section; otherwise **STOP as BLOCKED with the verbatim error** (`PB-2`). Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside `docs/worklogs` goes under `output/SG-359-scratch/`** — logs, the seed script, the Node script, Chrome's `--user-data-dir`, npm's cache, every `tee`, `curl -o`, redirect and probe. **Never `/tmp`, for anything.** `output/` itself and `output/dispatch` are never touched. **Run every command from the repository root.**

## G1 — The scratch app, servers in the background

A fresh SQLite under `output/SG-359-scratch/` by the project's migrations (`alembic upgrade head`). **Data made through the API as SG-340 did** (`docs/worklogs/SG-340_report.md` §How; 256 × 256 drawn-shape PNGs, no import path for catalog items), **dates computed from the run's own `date`**:

- ***Olive Oil* × 3 packs** (past, in 5 days, in 6 months; one photo; counted unit, e.g. *bottle*, amount 2 on one pack), classified *Food & beverages*.
- ***Honey*** — one pack, **no kind** (never classified).
- ***Rice*** — one pack whose date is **proposed**: made with no provider spend by a scratch-only Python script that writes the date the way an AI import does (`backend/app/plugins/expiry_tracker.py:~538`, `_write_assertion(..., "extraction", "proposed", ...)`, as `SG-352_report.md` G0b names), against the scratch database; nothing in `backend/` is changed. If no script path reaches it without a backend change, say so and skip shot 05.
- ***Olive Oil*** evidence: one photo attached and at least three details (amount, unit, date) so *Details* has statements.

Backend started with `SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY=` and `cwd=backend`, so the root `.env` is not read. Never port 8003, the live container or the stored files.

Ports and the build, literally:

```
export SG359_API=http://127.0.0.1:18359
VITE_API_BASE="$SG359_API" npm --prefix frontend run build -- --outDir "$PWD/output/SG-359-scratch/build"
grep -o '127\.0\.0\.1:18359' output/SG-359-scratch/build/assets/index-*.js | wc -l   # must be > 0
grep -o '8003' output/SG-359-scratch/build/assets/index-*.js | wc -l                 # must be 0, else STOP
```

**Start every server in the background**, backend on `127.0.0.1:18359`, frontend on `127.0.0.1:14359`:

```
nohup <server command> > output/SG-359-scratch/logs/<name>.log 2>&1 &
echo $! > output/SG-359-scratch/<name>.pid
for i in $(seq 1 30); do curl -s -o /dev/null -w '%{http_code}' <url> | grep -q 200 && break; sleep 2; done
```

**Immediately before the first shot, probe both servers again for 200**; a server not answering is restarted once the same way, and the restart is stated.

## G2 — The shots

Headless Chrome driven by a Node script in scratch speaking the DevTools Protocol (built-in `WebSocket`, no install). Full-page screenshots into `docs/worklogs/SG-359_shots/`, in this order:

| Shot | Screen | Theme | Width | State |
|---|---|---|---|---|
| 01 | Item page, *Olive Oil* | light | 1440 | as loaded |
| 02 | Same | dark | 375 | as loaded |
| 03 | Same | light | 375 | the counted pack's *Edit* open (s1, s3) |
| 04 | *Honey* | light | 375 | *Edit* open — *Kind* first, date disabled (s2) |
| 05 | *Rice* | light | 1440 | *Edit* open — *Proposed date*, *Accept date* |
| 06 | *Olive Oil* | light | 375 | a Save where the date saved and the amount did not (s4): open the editor, change date and quantity, then **through the scratch API** bump that pack's version (a PATCH of an unchanged field), then press Save — the PATCH answers 409; quote both API calls. Scratch database only |
| 07 | *Olive Oil* | light | 375 | after *Used up* on the later pack — notice with *Undo* in view (s7); then click *Undo* and read back that the pack is live again |
| 08 | *Olive Oil* | light | 1440 | *More about this item* open (s5) |
| 09 | Same | dark | 375 | *More* open, two files chosen, not attached (s6) |
| 10 | Item page | light | 375 | the carried "did not save" notice (s8), reached the way `SG-352_report.md` s8 says; if only a test harness reaches it, skip and say so |

Shots 06 and 07 are the only writes, scratch database only.

**Proof per shot, read from the DOM through the same DevTools session, into `docs/worklogs/SG-359_shots/INDEX.md`:**

- sha256 (12) and size; the on-screen text that proves the state.
- Computed `background-color` of `body` and the main wrapper (name the selector); computed `font-family` of the heading, one body text node, one button.
- **Every visible button and link: label, computed `background-color` and `color`, contrast ratio as a number** on its effective background; every visible date line: text, colour, ratio. Missing or "n/a" fails the shot.
- **Smallest computed `font-size`** among visible text nodes; every node under 13 px quoted.
- **Corners:** `border-radius` of one card or panel and one button (expected `0px`).
- **Every visible button's and input's height** (expected ≥ 44 px on every 375 shot).
- **`document.documentElement.scrollWidth` vs `clientWidth`** on every shot (expected equal; the List's own scroll region named separately if it scrolls).
- On every shot: the heading; every pack row's date line and muted line, in order; whether *History* and *More about this item* are folded or open.
- On 03–06: every editor control's label and height; the app-words date text beside the date input; the *Save* label; on 04 whether the date input is disabled and the *Choose a kind first* text; on 06 the warning's text and its computed colour and ratio, and the amount field's value after the failure (expected the draft kept).
- On 07: the notice's full text; *Undo*'s height and padding; rows before and after; the Undo read-back.
- On 08–09: every section heading inside *More*; any *Enrich* or *costs up to* text (expected none); any `table` element inside *More* (expected none); any `—` in *Details* (expected none); the chosen file names on 09.
- **Layout claims:** any statement that something wraps, crowds or clips quotes that element's `getBoundingClientRect()` **and** says what the image shows there. **A claim the image does not show is a defect.**
- On every shot: **none** of `[object Object]`, `display_name`, `expiry_date`, `Candidate`, `Untitled`, `noname`, `AWAITING_REVIEW`, `ACTIVE`, `ARCHIVED`, `unknown`, `Manual expiry entry`, `Import Asset`, `deterministic`, `extraction`, and **no ISO stamp** (`\d{4}-\d{2}-\d{2}`) in `document.body.innerText` (quote the check; list each hit).
- **No two shots share a hash** — check it and quote the check.

A shot failing its proof is retaken once, then reported failed — **never described as showing what it does not.**

**Design notes, not fixes:** for each shot, two or three lines for an owner who cares about design. **Check each by name, every shot:** clipping, crowding or overflow; mismatched surfaces; text under 13 px; weak contrast; developer wording; date wording; corners. **Open each PNG before writing its notes, then re-read each note against the image: every defect visible in the image is named** (SG-333, SG-340 and SG-345 each missed a gap plain in their own images). Report it; change nothing.

Stop the servers by the PIDs in the `.pid` files, never `pkill -f`; **remove `output/SG-359-scratch/` by that exact path before writing the report.**

## Acceptance criteria

- **A1** — Preflight proven; health 200 start and end; phase seconds from stamps.
- **A2** — Scratch app on 18359/14359, background starts with PID and 200 quoted, the pre-shot re-probe quoted; bundle check quoted; how the proposed date was made and the evidence of no provider network call; the run date.
- **A3** — Every shot with hash, size, proving text and every DOM read listed in G2; distinct-hash check; 06's two API calls; 07's read-back; 05 and 10 taken or named unreached.
- **A4** — Design notes per shot, each defect visible in the image named.
- **A5** — Zero product, test, backend, migration, Dockerfile, compose, lockfile, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like the old *Manual expiry entry* card, two Saves, a date enabled with no kind, *Save* on a proposed date, a green failure line, a lost draft after a failure, an *Undo* that did not restore, an *Enrich* button, a table in *Details*, a rounded corner, a control under 44 px at 375, a text node under 13 px, sideways scroll, an ISO date, two shots with one hash, a bundle pointing at 8003. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-359*`, `docs/worklogs/SG-359_shots/` only. **Any product or test file change is a STOP.**
- **Authorised runtimes:** the preflight; the project's migrations on a scratch file; one scratch seeding script and one scratch proposed-date script; the frontend build into scratch; the scratch servers on `127.0.0.1:18359` and `:14359`, in the background; headless Chrome; a Node DevTools script in scratch. No install, no other port, no image build.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend build **300 s**; scratch server start **60 s** each (the call itself returns at once); one screenshot **60 s**; ordinary commands **120 s**. No interactive command, no foreground server.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, stop the servers, remove scratch, commit, write the report, publish — whatever is left.** **No optional goal.** Expected ≈900 s (`UNVERIFIED — my estimate`: SG-340, nine shots). Take the shots in table order; a stop leaves the rest `REMAINING`, named per shot.

## Report

Destination: `docs/worklogs/SG-359_report.md`. The first line states the slice ID, model and effort read from the process arguments (if not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; how the servers were started, the photos and the proposed date made; the shot table with every proof; the design notes; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-359`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-359 | Report: docs/worklogs/SG-359_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
