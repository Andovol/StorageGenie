# SG-424 — W-e1: shots of the hidden Wardrobe gallery and viewer on mock clothes, 375 and 1440, light and dark, measured against the approved mockup

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named; **no test suite runs here** — the gates are green (`docs/worklogs/SG-422_report.md`). **`lang/frontend.md` binds** (`PG-SC-16`): 375 and 1440 CSS px, overflow and clipping checked at both; this repo has no `DESIGN.md` — values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-424*` and `docs/worklogs/SG-424_shots/`. It needs SG-422 on the base: `git log --oneline -1 --grep='SG-422 G1' origin/automation` prints a commit, else STOP in G0.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: a temporary database only** — one throwaway SQLite file under scratch. No live database or stored file is read or written. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key, no `.env`, no spend; no network call to any provider.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54, D57 (the approved mockup; *screen packets and the W-e shots follow it*), D76, D77, D80; design `docs/plans/2026-12-05-p2-wardrobe-design.md` (W-e); review SG424-B. The add page and the editor are the next slice, not this one.

## Why this exists

The Wardrobe pages were built without being looked at: each build slice was proved by component tests only. The owner holds every screen to its design and approved one look (D57). This slice takes the pictures and **measures where the built pages differ from that mockup**; it fixes nothing and judges nothing. The mockup is private, so what it shows is written out here:

| ID | The approved mockup shows | Expected in the build (`UNVERIFIED`, from the code — confirm or correct) |
|---|---|---|
| **M1** | Heading *Wardrobe*, 44 px, and under it *N of 11 garments shown* | *Your clothes*, no count (`WardrobeGalleryPage.tsx`, `<h1>`) |
| **M2** | At 1440 a wide page (content up to 1440 px): the garments left, the chosen garment in a panel (380–460 px) at the right | one 520 px column (`PageContainer variant="form"`, `FORM_MAX_WIDTH`) |
| **M3** | *Add garment* a filled button at the right of the heading, 44 px tall | a text link *Add clothing* under the heading |
| **M4** | Whose clothes: a row of joined buttons (*Everyone*, each person, *Unassigned*) | a select *Who wears it* |
| **M5** | Part filter buttons each carrying a count (*Tops 3*); no colour filter | part buttons without counts; a *Colour* group of 17 buttons as well |
| **M6** | Garments grouped by part, each group with a heading and its count | one ungrouped grid, newest first |
| **M7** | Tiles at least 150 px, 16 px apart, bordered cards: square photo, name at weight 600, then a small colour square with *colour · wearer* at 13 px | 2 columns at both widths (at 1440 the column's 472 px of content holds only two tiles of at least 160 px), 8 px apart, no border; caption and wearer at 13 px, no colour square |
| **M8** | The garment: square photo, name at 32 px, the facts as a two-column table with a line above each row and its source under each value | photo shaped like its crop up to 480 px; name as page heading; facts in a list |
| **M9** | *Edit* a filled button, *Show original photo* an outlined one, side by side | *Edit* a text link at the bottom; *Show whole photo* a button under the photo |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-424-scratch/docker-config output/SG-424-scratch/logs output/SG-424-scratch/storage
export DOCKER_CONFIG="$PWD/output/SG-424-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-424/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-424-scratch"
export S="$PWD/output/SG-424-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-424/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every step, quoted.** **Every file you write outside `docs/worklogs` goes under `output/SG-424-scratch/`** — logs, the seed script, the Node script, Chrome's `--user-data-dir`, npm's cache, every redirect and probe. **Never `/tmp`, for anything.** `output/` itself and `output/dispatch` are never touched. Commands run from the repository root, with two exceptions: `alembic` and the backend server run with working directory `backend/`, and `vite preview` runs from `frontend/`. **From those folders every scratch path is the absolute `$S/…`** (set above; set it again in a new shell) — a relative `output/…` there would write inside `backend/` or `frontend/`.

## G1 — The scratch app, servers in the background

A fresh SQLite under `output/SG-424-scratch/` by the project's migrations (`alembic upgrade head`). Anything that imports the app sets `DATABASE_URL` and `STORAGE_ROOT` to **absolute** scratch paths **before** importing it.

Backend on `127.0.0.1:18424`, started with `cwd=backend` and `SG_WARDROBE_ENABLED=true SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY= SG_CONSENT=false CORS_ORIGINS=http://127.0.0.1:14424`. **The switch is on in this scratch process only.** `backend/.env` is expected absent (check with `test -e`, never open it); present → STOP. Build and frontend on `127.0.0.1:14424`, literally:

```
export SG424_API=http://127.0.0.1:18424
VITE_API_BASE="$SG424_API" npm --prefix frontend run build -- --outDir "$PWD/output/SG-424-scratch/build"
grep -o '127\.0\.0\.1:18424' output/SG-424-scratch/build/assets/index-*.js | wc -l   # must be > 0
grep -o '8003' output/SG-424-scratch/build/assets/index-*.js | wc -l                 # must be 0, else STOP
```

**Start every server in the background** (frontend: `vite preview --host 127.0.0.1 --port 14424 --strictPort --outDir "$S/build"` run from `frontend/`, as SG-383 did):

```
nohup <server command> > "$S/logs/<name>.log" 2>&1 &
echo $! > "$S/<name>.pid"
for i in $(seq 1 30); do curl -s -o /dev/null -w '%{http_code}' <url> | grep -q 200 && break; sleep 2; done
```

**The clothes, through the scratch API only** (status codes quoted): one household (`POST /v1/households`, as SG-383 did); people *Ana* and *Mihai* (`POST /v1/households/{id}/users`); then these garments (`POST /v1/wardrobe/garments?household_id=`), **created from the last row to the first** so the first row is the newest:

| Name | Part | Colour | Second | Size | Wearer | Photo |
|---|---|---|---|---|---|---|
| Oxford shirt | top | light-blue | white | M | Ana | landscape, crop |
| Breton tee | top | white | navy | S | Ana | portrait, crop |
| Merino crew | top | red | — | M | Mihai | landscape, whole |
| Navy cardigan | jacket | navy | beige | L | Mihai | landscape, crop |
| Rain shell | jacket | olive | — | M | none | portrait, whole |
| Straight jeans | bottom | blue | — | 32/32 | Mihai | portrait, crop |
| *(no name)* | bottom | beige | — | 30 | Ana | landscape, whole |
| Wrap dress | one-piece | green | black | 38 | Ana | portrait, crop |
| White sneakers | shoes | white | grey | 42 | Mihai | landscape, whole |
| Chelsea boots | shoes | brown | black | 39 | Ana | **no photo** (no `evidence_id`) |
| Canvas tote | accessory | beige | brown | — | none | portrait, crop |

Photos: ten PNGs drawn with Pillow, 800 × 600 (landscape) or 600 × 800 (portrait): a plain table-coloured background and one simple garment shape filled with its colour, **off centre, with no text on it**; each crop (`{x,y,w,h}` as fractions) frames the shape with a small margin. Ten different files — the server returns the same photo id for identical bytes. Uploaded by `POST /v1/evidence`.

**Immediately before the first shot, probe both servers again for 200**; a server not answering is restarted once the same way, and the restart is stated.

## G2 — The shots

Headless Chrome (`/usr/bin/google-chrome` served SG-345; otherwise find it and say where) on `--remote-debugging-port=19424`, driven by a Node script in scratch speaking the DevTools Protocol (built-in `WebSocket`, no install). **Chrome and the driver run in the background (I69):** `nohup node <script> > output/SG-424-scratch/logs/driver.log 2>&1 &`, PID to a `.pid` file, progress read from the log with short `tail -n 20` calls. One driver at a time; a rerun stops the previous one by its PID and writes a new log file.

Theme by `localStorage["sg-theme"]` (`light` or `dark`) and `localStorage["household_id"]`, then a reload. Width by `Emulation.setDeviceMetricsOverride` (`deviceScaleFactor` 1; height 812 at 375, 900 at 1440). **Wait for every `<img>` to be complete with a natural width above 0, and for `document.fonts.ready`, before each shot.** Full-page PNGs into `docs/worklogs/SG-424_shots/`, in this order:

| Shot | Screen | Theme | Width |
|---|---|---|---|
| 01 | gallery, all garments | light | 1440 |
| 02 | gallery, all garments | dark | 1440 |
| 03 | gallery, all garments | light | 375 |
| 04 | gallery, all garments | dark | 375 |
| 05 | viewer, *Navy cardigan* (cropped) | light | 1440 |
| 06 | viewer, *Navy cardigan* | dark | 1440 |
| 07 | viewer, *Navy cardigan* | light | 375 |
| 08 | viewer, *Navy cardigan* | dark | 375 |
| 09 | gallery, *Shoes* and *Green* chosen: *No clothes match these filters.* | light | 375 |
| 10 | the same empty state | light | 1440 |

09 and 10 are reached by pressing the two filter buttons, not by typing the address. Clear `localStorage["sg.wardrobe.wearer"]` **before** navigating to the gallery (the page reads it once, when it opens). **Navigate first, then act, then shoot.**

**Read from the DOM for every shot, written by the driver itself** to `docs/worklogs/SG-424_shots/proofs.json` and, from that JSON, `INDEX.md` (one section per shot, **under 40 lines each**):

- sha256 (12) and size; the on-screen text that proves the state; `location.pathname` and query.
- `documentElement.scrollWidth` and `clientWidth` (expected equal).
- Computed background of `body`; font family of the heading, one text node and one button; whether `document.fonts.check('16px "Instrument Sans Variable"')` is true.
- **Smallest computed `font-size`** among visible text nodes; every text under 13 px quoted.
- Every distinct text and background colour pair among visible text with its contrast ratio as a number and one example text; every pair under 4.5 named.
- Every button, link, select and input inside the page container: label, width and height; every one under 44 px tall at 375 named. The app's own top bar is reported apart.
- `border-radius` of one tile or photo box, one button and the select where present (expected `0px`).
- The page container's `getBoundingClientRect()`; on the gallery: number of columns, tile width, gap, and the distance from the page top to the first tile; on the viewer: the photo box and the facts list.
- None of `[object Object]`, `undefined`, `null`, `NaN`, `evidence`, `assertion`, `plugin:`, `one-piece` (lower case), `light-blue` in `document.body.innerText`, and no ISO date: quote each hit.

**The mockup table:** for M1–M9, one row each: what the mockup shows, what the build shows with its measured number and shot, *same* / *different*. For M1–M7 use 01 and 03, for M8–M9 05 and 07.

**A crop check on shot 05:** quote the `<img>`'s computed `width`, `height`, `left`, `top` beside the crop you posted; the whole garment shape is visible in the box, read from the image.

**Design notes, not fixes:** open each PNG, then two to four lines for an owner who cares about design. **Check by name, every shot:** clipping, crowding or overflow; uneven spacing; empty space that looks unintended; how far down the first garment sits; mismatched surfaces; weak contrast; developer wording; anything at 1440 that looks like a phone page stretched or stranded. Then re-read each note against its image: **every defect visible in the image is named, and a claim the image does not show is a defect of the report** (SG-333, SG-340, SG-345 and SG-383 each missed one plain in their own images).

**No two shots share a hash** — quote the check. A shot failing its proof is retaken once, then reported failed, never described as showing what it does not.

Stop Chrome, the driver and both servers by the PIDs in the `.pid` files, never `pkill`; **remove `output/SG-424-scratch/` by that exact path before writing the report.**

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; every phase's seconds computed from the stamps, exact integers.
- **A2** — Scratch app on 18424/14424 with the switch on there only; bundle check quoted; every seed call's status quoted; eleven garments listed by the scratch API; the pre-shot re-probe quoted; `backend/.env` absent.
- **A3** — Ten shots, each with every read listed in G2, in `proofs.json` and `INDEX.md`; distinct hashes.
- **A4** — The mockup table M1–M9, each row with a measured number and a shot; every wrong expectation of mine named.
- **A5** — Design notes per shot, every defect visible in the image named.
- **A6** — `git diff --stat origin/automation..HEAD` quoted before the push: only `docs/worklogs/SG-424*`. Zero product, test, backend, migration, lockfile, `.env`, live database, stored file, host, container or deploy bytes; `frontend/dist` untouched; no `/tmp`; scratch removed, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a picture taken before its photos loaded, a *Page not found* shot described as the gallery, two shots with one hash, a theme that did not change, a bundle pointing at 8003, sideways scroll, a mockup row marked *same* without a number, a defect in the image left out of the notes. Say how each was checked.
- **A8** — The last line is `Verification: PASS`, `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-424*` and `docs/worklogs/SG-424_shots/` only; `output/SG-424-scratch/`. **Any product or test file change is a STOP.**
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight; the migrations on the scratch file; one seeding script; the frontend build into scratch; the two scratch servers and headless Chrome on the ports named, in the background; the Node driver; `curl` to `127.0.0.1`; `kill <pid>` from the `.pid` files; plain read and text tools (`date`, `ls`, `test`, `grep`, `rg`, `wc`, `tail`, `sha256sum`) and your file tools on the paths above; `rm -rf output/SG-424-scratch` (exactly that path); git as in § Report. No install, no other port, no image build, no Docker command.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend build **300 s**; a server start **60 s** (the call itself returns at once); one shot **60 s**; ordinary commands **120 s**. No interactive command, no foreground server.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop taking shots, stop the servers, remove scratch, commit, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈700 s (`UNVERIFIED — my estimate`: SG-383 took seven shots and two browser checks in 1068 s on a slower model). Take the shots in table order; a stop leaves the rest `REMAINING`, named per shot.

## Report

Destination: `docs/worklogs/SG-424_report.md`, **under 150 lines**. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last commit before the report's own). Then elapsed and phase seconds; how the servers were started and the clothes made; the shot table; the mockup table; the design notes; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-424`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-424 | Report: docs/worklogs/SG-424_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
