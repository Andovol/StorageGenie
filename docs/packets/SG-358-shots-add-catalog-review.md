# SG-358 — Screenshots of polish A and C (add page, catalog, review card) at 375 and 1440 on a scratch app, proven from the DOM

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named; **no test suite runs here** — the gate is green (`docs/worklogs/SG-357_report.md`). **`lang/frontend.md` binds** (`PG-SC-16`): 375 and 1440 CSS px, overflow and clipping checked at both; this repo has no `DESIGN.md` — values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-358*` and `docs/worklogs/SG-358_shots/`.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — throwaway SQLite files under scratch. No live database read or write.
**Restart: none.**
**Provider: none.** No key, no `.env`, no spend; no network call to any provider.

**Contract:** recorded `0.69.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-11-27: *"Both approved."* (D48, D49 — finish stage C first); the owner: *"design, look and feel are very important, so hold every screen to that, and open every screenshot yourself."*

## Why this exists

Polish A (SG-347/348, live), polish C (SG-356/357) are gated but never seen. Expected (`UNVERIFIED` — establish each from the code, `PB-1`): add page with *Add several from photos* under the heading, *Kind of item* with the catalog's kinds, a *Use by* field for a kind with dates (SG-347); grid cards with no kind line, names on up to two lines, title *N things* counting cards, List *N packs* counting rows (SG-356 G1–G3); review page with one heading, no *Kind of item* / *Status* rows, no *Confidence* lines, square corners, 13 px floor, 44 px controls (SG-356 G4–G5). The states the builder named: `docs/worklogs/SG-356_report.md` s9–s14.

**Binding from SG-321 / SG-326 / SG-333 / SG-340:** fill every input with the native value setter plus `input` and `change` events so React commits it; set the theme and items per row the way SG-333 did.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-358-scratch/docker-config output/SG-358-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-358-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-358/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-358-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-358-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-358/
docker version
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

`docker version` shows a **Server** section; otherwise **STOP as BLOCKED with the verbatim error** (`PB-2`). Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside `docs/worklogs` goes under `output/SG-358-scratch/`** — logs, the seed script, the Node script, Chrome's `--user-data-dir`, npm's cache, every `tee`, `curl -o`, redirect and probe. **Never `/tmp`, for anything.** `output/` itself and `output/dispatch` are never touched. **Run every command from the repository root.**

## G1 — The scratch app, servers in the background

A fresh SQLite under `output/SG-358-scratch/` by the project's migrations (`alembic upgrade head`). **Data made through the API as SG-340 did** (`docs/worklogs/SG-340_report.md` §How; 256 × 256 drawn-shape PNGs, no import path for catalog items), **dates computed from the run's own `date`**:

- ***Olive Oil* × 3 packs** (past, in 5 days, in 6 months; one photo), ***Milk* × 2 packs**, ***Chopped Tomatoes in Rich Basil Sauce*** (a long name), and at least 8 single items in **two kinds** (*Food & beverages* and one other), one with no date, one *Gone* — so 13+ packs make fewer cards.
- **Two review candidates, no provider spend**, by a scratch-only Python script running the same steps as `backend/tests/test_sg304_duplicate_pack.py`'s `_setup` (`ScriptedPhase2Provider`) against the scratch database — SG-326's method (`docs/packets/SG-326-polish-shots.md`): one **new item** (not a duplicate), one **duplicate** of the first *Olive Oil*. If the script can also leave one candidate **blocked** by an open review task, do; otherwise say the blocked state was not reached. Nothing in `backend/` is changed.

Backend started with `SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY=` and `cwd=backend`, so the root `.env` is not read. Never port 8003, the live container or the stored files.

Ports and the build, literally:

```
export SG358_API=http://127.0.0.1:18358
VITE_API_BASE="$SG358_API" npm --prefix frontend run build -- --outDir "$PWD/output/SG-358-scratch/build"
grep -o '127\.0\.0\.1:18358' output/SG-358-scratch/build/assets/index-*.js | wc -l   # must be > 0
grep -o '8003' output/SG-358-scratch/build/assets/index-*.js | wc -l                 # must be 0, else STOP
```

**Start every server in the background**, backend on `127.0.0.1:18358`, frontend on `127.0.0.1:14358`:

```
nohup <server command> > output/SG-358-scratch/logs/<name>.log 2>&1 &
echo $! > output/SG-358-scratch/<name>.pid
for i in $(seq 1 30); do curl -s -o /dev/null -w '%{http_code}' <url> | grep -q 200 && break; sleep 2; done
```

**Immediately before the first shot, probe both servers again for 200**; a server not answering is restarted once the same way, and the restart is stated.

## G2 — The shots

Headless Chrome driven by a Node script in scratch speaking the DevTools Protocol (built-in `WebSocket`, no install). Full-page screenshots into `docs/worklogs/SG-358_shots/`, in this order:

| Shot | Screen | Theme | Width | State |
|---|---|---|---|---|
| 01 | Catalog grid | light | 1440 | default |
| 02 | Catalog grid | dark | 375 | 3 per row |
| 03 | Catalog List | light | 1440 | all live rows |
| 04 | Catalog List | light | 375 | all live rows |
| 05 | Add page | light | 1440 | name *Honey*, kind *Food & beverages*, a *Use by* date filled, not submitted |
| 06 | Add page | dark | 375 | empty |
| 07 | Review, new-item candidate | light | 1440 | pending |
| 08 | Review, new-item candidate | light | 375 | pending |
| 09 | Review, duplicate candidate | light | 375 | the three choices in view |
| 10 | Review, blocked candidate | light | 375 | if reached; else skip and say so |
| 11 | Review, committed candidate | dark | 375 | after *Accept* on 07's candidate — the one write, scratch only; read the API back |

**Proof per shot, read from the DOM through the same DevTools session, into `docs/worklogs/SG-358_shots/INDEX.md`:**

- sha256 (12) and size; the on-screen text that proves the state.
- Computed `background-color` of `body` and the main wrapper (name the selector); computed `font-family` of the heading, one body text node, one button.
- **Every visible button and link: label, computed `background-color` and `color`, contrast ratio as a number** on its effective background; every visible date line: text, colour, ratio. Missing or "n/a" fails the shot.
- **Smallest computed `font-size`** among visible text nodes; every node under 13 px quoted.
- **Corners:** `border-radius` of one card or panel and one button (expected `0px`).
- **Every visible button's and input's height** (expected ≥ 44 px on every 375 shot).
- **`document.documentElement.scrollWidth` vs `clientWidth`** on every shot (expected equal; the List's own scroll region named separately if it scrolls).
- On 01–04: the title count text; the number of cards (01, 02) or rows (03, 04); the number of *Olive Oil* and *Milk* cards (expected 1 each on 01, 02); **any kind text inside a card** (expected none on 01, 02); the long name's rendered line count (`getBoundingClientRect().height` ÷ line height) and whether it ends in an ellipsis.
- On 07–11: every heading on the page (expected exactly one); every field label in *What we read* (expected no *Kind of item*, no *Status*); any *Confidence* text (expected none); on 11 the API read-back.
- **Layout claims:** any statement that something wraps, crowds or clips quotes that element's `getBoundingClientRect()` **and** says what the image shows there. **A claim the image does not show is a defect.**
- On every shot: **none** of `[object Object]`, `display_name`, `expiry_date`, `Candidate`, `Untitled`, `noname`, `AWAITING_REVIEW`, `ACTIVE`, `ARCHIVED`, `unknown`, `Review workspace`, `Import Asset`, `deterministic`, `extraction`, and **no ISO stamp** (`\d{4}-\d{2}-\d{2}`) in `document.body.innerText` (quote the check; list each hit).
- **No two shots share a hash** — check it and quote the check.

A shot failing its proof is retaken once, then reported failed — **never described as showing what it does not.**

**Design notes, not fixes:** for each shot, two or three lines for an owner who cares about design. **Check each by name, every shot:** clipping, crowding or overflow; mismatched surfaces; text under 13 px; weak contrast; developer wording; date wording; corners. **Open each PNG before writing its notes, then re-read each note against the image: every defect visible in the image is named** (SG-333, SG-340 and SG-345 each missed a gap plain in their own images). Report it; change nothing.

Stop the servers by the PIDs in the `.pid` files, never `pkill -f`; **remove `output/SG-358-scratch/` by that exact path before writing the report.**

## Acceptance criteria

- **A1** — Preflight proven; health 200 start and end; phase seconds from stamps.
- **A2** — Scratch app on 18358/14358, background starts with PID and 200 quoted, the pre-shot re-probe quoted; bundle check quoted; how the candidates were made and the evidence of no provider network call; the run date.
- **A3** — Every shot with hash, size, proving text and every DOM read listed in G2; distinct-hash check; 11's read-back; 10 taken or named unreached.
- **A4** — Design notes per shot, each defect visible in the image named.
- **A5** — Zero product, test, backend, migration, Dockerfile, compose, lockfile, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like a kind line in a card, a count of packs above cards, a one-line cut name, two headings on review, *Kind of item* / *Status* / *Confidence* on review, a rounded corner, a control under 44 px at 375, a text node under 13 px, sideways scroll, an ISO date, two shots with one hash, a bundle pointing at 8003. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-358*`, `docs/worklogs/SG-358_shots/` only. **Any product or test file change is a STOP.**
- **Authorised runtimes:** the preflight; the project's migrations on a scratch file; one scratch seeding script and one scratch candidate script; the frontend build into scratch; the scratch servers on `127.0.0.1:18358` and `:14358`, in the background; headless Chrome; a Node DevTools script in scratch. No install, no other port, no image build.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend build **300 s**; scratch server start **60 s** each (the call itself returns at once); one screenshot **60 s**; ordinary commands **120 s**. No interactive command, no foreground server.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, stop the servers, remove scratch, commit, write the report, publish — whatever is left.** **No optional goal.** Expected ≈950 s (`UNVERIFIED — my estimate`: SG-340, nine shots). Take the shots in table order; a stop leaves the rest `REMAINING`, named per shot.

## Report

Destination: `docs/worklogs/SG-358_report.md`. The first line states the slice ID, model and effort read from the process arguments (if not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; how the servers were started, the photos and candidates made; the shot table with every proof; the design notes; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-358`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-358 | Report: docs/worklogs/SG-358_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
