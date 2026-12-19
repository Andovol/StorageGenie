# SG-425 — W-e2: shots of the hidden Wardrobe add page and editor on mock clothes, 375 and 1440, light and dark, measured against the approved mockup

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named; **no test suite runs here** — the gates are green (`docs/worklogs/SG-422_report.md`). **`lang/frontend.md` binds** (`PG-SC-16`): 375 and 1440 CSS px, overflow and clipping checked at both; this repo has no `DESIGN.md` — values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-425*` and `docs/worklogs/SG-425_shots/`. It needs SG-422 on the base: `git log --oneline -1 --grep='SG-422 G1' origin/automation` prints a commit, else STOP in G0.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: a temporary database only** — one throwaway SQLite file under scratch. No live database or stored file is read or written. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key, no `.env`, no spend; no network call to any provider.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54, D57 (the approved mockup; *screen packets and the W-e shots follow it*), D76, D77, D80; design `docs/plans/2026-12-05-p2-wardrobe-design.md` (W-e); reviews SG424-B, SG425-B. The gallery and viewer were SG-424 (`docs/worklogs/SG-424_report.md`): **reuse how it started the app, seeded the clothes and drove Chrome.**

## Why this exists

SG-424 showed the gallery and viewer differ from the approved look on all nine points. This slice measures the add page and the editor the same way; it fixes nothing. The mockup is private, so what it shows is written out here. It shows the **add page on a dark phone (390 × 844)** only; it has no editor, which the design describes as the same fields, so the editor is measured against the same rows.

| ID | The approved mockup shows | Expected in the build (`UNVERIFIED`, from the code — confirm or correct) |
|---|---|---|
| **N1** | A slim bar: *Cancel* at the left, *Add garment* (18 px) in the middle, a short hint at the right | Heading *Add clothing*; no *Cancel* on the add page. Editor: *Edit clothing*, *Cancel* as a text link at the bottom |
| **N2** | The photo full width, 230 px tall, the part outside the crop darkened, thick corner marks | the whole photo in the page column, the crop as a 2 px outline with square handles, nothing darkened (`CropBox.tsx`) |
| **N3** | Under the photo: *Drag the corners. Cropping changes only what the gallery shows; the original photo is kept unchanged.* | no such sentence |
| **N4** | Part: six equal buttons, three per row; the chosen one filled | buttons of different widths that wrap; the chosen one outlined and bold (`ChoiceGroup.tsx`) |
| **N5** | Main colour: sixteen swatches, eight per row, 36 px tall, the chosen name beside the label | sixteen labelled buttons, each with a 16 px square |
| **N6** | Second colour: one line with an *Add* button; closed until asked for | seventeen buttons always open |
| **N7** | *Label size* and *Whose* side by side | *Label size* and *Wearer*, each on its own line, full width |
| **N8** | *Save garment*: filled, full width, 48 px tall, at the bottom | *Save*: a small outlined button at the left |
| **N9** | The whole form fits one phone screen (390 × 844) | several screens: the page height at 375, as a multiple of 844 |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-425-scratch/docker-config output/SG-425-scratch/logs output/SG-425-scratch/storage
export DOCKER_CONFIG="$PWD/output/SG-425-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-425/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-425-scratch"
export S="$PWD/output/SG-425-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-425/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every step, quoted.** **Every file you write outside `docs/worklogs` goes under `output/SG-425-scratch/`** — logs, scripts, photos, Chrome's `HOME` and `--user-data-dir`, npm's cache, every redirect and probe. **Never `/tmp`, for anything.** `output/` itself and `output/dispatch` are never touched. Commands run from the repository root, with two exceptions: `alembic` and the backend server run with working directory `backend/`, and `vite preview` runs from `frontend/`. **From those folders every scratch path is the absolute `$S/…`** (set it again in a new shell).

## G1 — The scratch app

A fresh SQLite under `$S` by the project's migrations (`alembic upgrade head`). Anything that imports the app sets `DATABASE_URL` and `STORAGE_ROOT` to **absolute** scratch paths **before** importing it. `backend/.env` is expected absent (`test -e`, never open it); present → STOP.

Backend `app.main:app` on `127.0.0.1:18425`, `cwd=backend`, with `SG_WARDROBE_ENABLED=true SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY= SG_CONSENT=false CORS_ORIGINS=http://127.0.0.1:14425`. **The switch is on in this scratch process only.** Build, literally, then serve it with `vite preview --host 127.0.0.1 --port 14425 --strictPort --outDir "$S/build"` from `frontend/`:

```
VITE_API_BASE="http://127.0.0.1:18425" npm --prefix frontend run build -- --outDir "$S/build"
grep -o '127\.0\.0\.1:18425' "$S"/build/assets/index-*.js | wc -l   # must be > 0
grep -o '8003' "$S"/build/assets/index-*.js | wc -l                 # must be 0, else STOP
```

**Start every server, Chrome and the driver detached, so they outlive the tool call that starts them** (SG-424 lost 188 s to a frontend that died with its call). The launching call returns at once; a second short call probes:

```
setsid nohup <command> > "$S/logs/<name>.log" 2>&1 < /dev/null &
echo $! > "$S/<name>.pid"
```

**The clothes, through the scratch API only** (status codes quoted): one household; people *Ana* and *Mihai*; one garment *Wrap dress*: part `one-piece`, colour `green`, second `black`, size `38`, wearer Ana (her user id, from the people call), with a **portrait** photo (600 × 800, drawn with Pillow: a plain table-coloured background, one simple dress shape off centre, no text) and a crop that frames the whole shape with a small margin. One more drawn photo, a landscape 800 × 600 jumper shape, stays a file in `$S` for the add page. **Immediately before the first shot, probe both servers for 200.**

## G2 — The shots

Headless Chrome (`/usr/bin/google-chrome`, `HOME` and profile under `$S`, as SG-424's second launch) on `--remote-debugging-port=19425`, driven by one Node script over the DevTools Protocol (built-in `WebSocket`, no install), in the background, progress read from its log with short `tail -n 20` calls. A rerun stops the previous driver by its PID and writes a new log file.

Theme by `localStorage["sg-theme"]`, household by `localStorage["household_id"]`, then a reload. Width by `Emulation.setDeviceMetricsOverride` (`deviceScaleFactor` 1; height 812 at 375, 900 at 1440). Fill inputs with the native value setter plus `input` and `change` events; press buttons one at a time, waiting for each to show as chosen. The file input is fed by `DOM.setFileInputFiles`. **Wait for every `<img>` to be complete with a natural width above 0, and for `document.fonts.ready`, before each shot.** Full-page PNGs into `docs/worklogs/SG-425_shots/`, in this order:

| Shot | Screen | Theme | Width |
|---|---|---|---|
| 01 | add, as it opens (nothing chosen) | light | 375 |
| 02 | add, filled (below) | dark | 375 |
| 03 | add, filled | light | 375 |
| 04 | add, filled | light | 1440 |
| 05 | add, filled | dark | 1440 |
| 06 | editor, *Wrap dress* as it opens | light | 375 |
| 07 | editor, as it opens | dark | 375 |
| 08 | editor, as it opens | light | 1440 |
| 09 | editor, as it opens | dark | 1440 |
| 10 | editor, *Edit crop* pressed | light | 375 |
| 11 | editor, conflict (below) | light | 375 |
| 12 | editor, conflict | light | 1440 |

**Every shot: set the theme and the width, load the page fresh, then do its steps, then shoot.** A reload empties the add form, so 02–05 each fill it again after their own load.
**Filled:** the jumper photo uploaded (wait until it has loaded), *Add crop* pressed, *Top*, *Red*, second colour left at *None*, size `M`, wearer *Mihai*, name *Merino crew*. **Never press *Save* on the add page.**
**Conflict:** open the editor; then change the name once through the scratch API (`PATCH /v1/wardrobe/garments/{id}?household_id=`, no `If-Match`); then type another name in the page and press *Save*: *This item changed elsewhere. Reload to see the latest.* shows. Quote the 409. For shot 12 do the same again from a fresh page load. **Four different names:** the API sets *Dress A1* then *Dress A2*; the page types *Dress B1* then *Dress B2* — typing the name the item already has leaves *Save* disabled. **Shot 10:** after *Edit crop*, wait until the photo has loaded and the element labelled *Crop area* is present.

**Read from the DOM for every shot, written by the driver itself** to `docs/worklogs/SG-425_shots/proofs.json` and, from that JSON, `INDEX.md` (one section per shot, **under 40 lines each**):

- sha256 (12) and size; the on-screen text that proves the state; `location.pathname`. For the form: each group's button with `aria-checked="true"`, and each input's and select's value.
- `documentElement.scrollWidth` and `clientWidth` (expected equal); the page container's rectangle; **the full page height**.
- Computed background of `body`; font family of the heading, one text node and one button; `document.fonts.check('16px "Instrument Sans Variable"')`.
- **Smallest computed `font-size`**; every text under 13 px quoted; **every distinct font size on the page with one example** (the form mixes sizes: name where).
- Every distinct text and background colour pair among visible, enabled text with its ratio; every pair under 4.5 named; disabled controls listed apart.
- Every button, link, select and input inside the container: label, left edge, right edge, width, height; every one under 44 px tall at 375 named. The top bar apart, **with the distance from its last control's right edge to the screen edge**.
- **Left edges:** every control or text whose left edge differs from the heading's, with the difference in px.
- `border-radius` of the crop outline where present, one button, one input and the select (expected `0px`).
- The photo: the `<img>`'s natural and drawn size, and the crop rectangle's position inside it.
- None of `[object Object]`, `undefined`, `null`, `NaN`, `evidence`, `assertion`, `plugin:`, `light-blue` in `document.body.innerText`, and no ISO date: quote each hit.

**The mockup table:** for N1–N9, one row each: what the mockup shows, what the build shows with its measured number and shot, *same* / *different*. The add page from 02 and 03; a second value for the editor from 06 and 07 where it differs.

**Design notes, not fixes:** open each PNG, then two to four lines for an owner who cares about design. Check by name, every shot: clipping, crowding or overflow; uneven spacing; empty space that looks unintended; **whether the whole framed garment is visible in every picture**; **whether a picture looks soft or stretched**; **whether the edges of each row line up with the text above it**; how far down *Save* sits; weak contrast; developer wording; the browser's own unstyled file control; anything at 1440 that looks like a phone page stranded. Then re-read each note against its image: **every defect visible in the image is named, and a claim the image does not show is a defect of the report** (SG-424 missed tall garments cut off at top and bottom in four tiles of its own pictures).

**No two shots share a hash** — quote the check. A shot failing its proof is retaken once, then reported failed, never described as showing what it does not.

Stop Chrome, the driver and both servers by the PIDs in the `.pid` files, never `pkill`; **remove `output/SG-425-scratch/` by that exact path before writing the report.**

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; every phase's seconds computed from the stamps, exact integers.
- **A2** — Scratch app on 18425/14425 with the switch on there only; bundle check quoted; every seed call's status quoted; the pre-shot probe quoted; `backend/.env` absent.
- **A3** — Twelve shots, each with every read listed in G2, in `proofs.json` and `INDEX.md`; distinct hashes; both 409s quoted; the scratch API lists one garment at the end (nothing was saved from the add page).
- **A4** — The mockup table N1–N9, each row with a measured number and a shot; every wrong expectation of mine named.
- **A5** — Design notes per shot, every defect visible in the image named.
- **A6** — `git diff --stat origin/automation..HEAD` quoted before the push: only `docs/worklogs/SG-425*`. Zero product, test, backend, migration, lockfile, `.env`, live database, stored file, host, container or deploy bytes; `frontend/dist` untouched; no `/tmp`; scratch removed, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a *filled* shot with an empty field, a picture taken before its photo loaded, a *Page not found* shot described as a form, a conflict shot without its sentence, two shots with one hash, a theme that did not change, a bundle pointing at 8003, sideways scroll, a mockup row marked *same* without a number, a defect in the image left out of the notes. Say how each was checked.
- **A8** — The last line is `Verification: PASS`, `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-425*` and `docs/worklogs/SG-425_shots/` only; `output/SG-425-scratch/`. **Any product or test file change is a STOP.**
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight; the migrations on the scratch file; Python scripts in scratch for the seed and the photos; `setsid nohup` as written; `mkdir -p` under `$S` and `docs/worklogs/SG-425_shots/`; `git log`, `git diff`, `git status --short`, `git add <exact paths>`, `git commit`; the frontend build into scratch; the two scratch servers, headless Chrome and the Node driver on the ports named, detached; `curl` to `127.0.0.1`; `kill <pid>` from the `.pid` files; plain read and text tools (`date`, `ls`, `test`, `grep`, `rg`, `wc`, `tail`, `sha256sum`) and your file tools on the paths above; `rm -rf output/SG-425-scratch` (exactly that path); git as in § Report. No install, no other port, no image build, no Docker command.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend build **300 s**; a server start **60 s** (the call itself returns at once); one shot **60 s**; ordinary commands **120 s**. No interactive command, no foreground server.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1300 s by your stamps, stop taking shots, stop the servers, remove scratch, commit, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈600 s (`UNVERIFIED — my estimate`: SG-424 took ten shots in 613 s, 188 s of it a dead server). Take the shots in table order; a stop leaves the rest `REMAINING`, named per shot.

## Report

Destination: `docs/worklogs/SG-425_report.md`, **under 150 lines, one fact per line, no paragraph longer than three lines**. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the last commit before the report's own). Then elapsed and phase seconds; how the servers were started and the clothes made; the shot table; the mockup table; the design notes; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-425`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-425 | Report: docs/worklogs/SG-425_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
