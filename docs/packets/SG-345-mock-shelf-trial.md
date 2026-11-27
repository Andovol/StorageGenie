# SG-345 — The stage C shelf trial, run on mock products on a scratch app: walk the real flows, compare shelf and screen, report what fails

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named; **no test suite runs here.**

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-345*` and `docs/worklogs/SG-345_shots/`.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — a throwaway SQLite file under scratch. No live database read or write.
**Restart: none.**
**Provider: none.** No key, no `.env`, no spend; no network call to any provider.

**Contract:** recorded `0.67.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** owner, 2026-11-27: *"You don't need me to review this, you can review these  yourself. You should create mock products for testing."* (D45); stage C (*"d14 ok"*, L3); *"Both approved."* (D48, D49).

## Why this exists

The stage C trial was meant to be the owner's, on one real shelf. It is now ours, on mock products. The question is **whether a person can keep a shelf and the app in agreement through ordinary use**: add things, add a second pack, set and change dates, use things up, undo a mistake, and find and fix a difference. Report what fails, confuses or looks wrong — the findings feed one polish slice.

Expected (`UNVERIFIED` — establish each from the code, `PB-1`): *Add item* is on every page (`release-sg335`); the catalog shows one card per same-name group with *<N> packs*, the soonest date and photo (`components/catalog/ProductCard.tsx`, `groupPacks.ts`); the item page (`routes/AssetDetailPage.tsx`) lists one row per live pack with *Edit* and *Used up*, *Add another pack*, folded *History* and *More about this item*; *Used up* shows *<name> used up · Undo*.

**Known already — confirm or deny, do not re-discover as new:** I37 the title counts packs while the grid shows one card per name; I38 tiles ≈350 px at 1920; I39 a pack's *Edit* is the old *Manual expiry entry* form; I40 *More about this item* repeats *Use it up* and shows a raw *Choose Files*; I41 *Undo* does not look like a control; I42 *Food & beverages* under every card; T2 *No date* may hide whether a date was confirmed; T5 phone *Add item* has no label.

**Binding from SG-321 / SG-326 / SG-333 / SG-340:** fill every input with the native value setter plus `input` and `change` events so React commits it; set the theme and items per row the way SG-333 did (`docs/worklogs/SG-333_report.md`); data made through the API the way SG-340 did (`docs/worklogs/SG-340_report.md`).

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-345-scratch/docker-config output/SG-345-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-345-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-345/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-345-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-345-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-345/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside `docs/worklogs` goes under `output/SG-345-scratch/`** — logs, the seed script, the Node script, Chrome's `--user-data-dir`, npm's cache, every `tee`, `curl -o`, redirect and probe. **Never `/tmp`, for anything.** `output/` itself and `output/dispatch` are never touched.

## G1 — The scratch app and the mock shelf

A fresh SQLite under `output/SG-345-scratch/` by the project's migrations (`alembic upgrade head`). Backend started with `SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY=` and `cwd=backend`, so the root `.env` is not read. Never port 8003, the live container or the stored files.

Ports and the build, literally:

```
export SG345_API=http://127.0.0.1:18345
# frontend build into output/SG-345-scratch/build with VITE_API_BASE="$SG345_API", then:
grep -o '127\.0\.0\.1:18345' <built main js> | wc -l   # must be > 0
grep -o '8003' <built main js> | wc -l                 # must be 0, else STOP
```

**Start every server in the background**, backend on `127.0.0.1:18345`, frontend on `127.0.0.1:14345`:

```
nohup <server command> > output/SG-345-scratch/logs/<name>.log 2>&1 &
echo $! > output/SG-345-scratch/<name>.pid
for i in $(seq 1 30); do curl -s -o /dev/null -w '%{http_code}' <url> | grep -q 200 && break; sleep 2; done
```

Probe both again for 200 immediately before G2; a server not answering is restarted once the same way, and the restart is stated.

**The mock shelf — the ground truth.** Write `output/SG-345-scratch/shelf.json`: the list of physical things on the imaginary shelf, each with name, number of packs, each pack's date (or none) and amount. Seed through the API as SG-340 did, **dates computed from the run's own `date`**, 256 × 256 stand-in photos made with the backend venv's Pillow (say they are stand-ins):

- *Olive Oil* × 2 packs (in 6 months; in 5 days), one with a photo.
- *Chopped Tomatoes* × 3 packs (yesterday; in 3 weeks; no date).
- *Rice* × 1 (in 1 year, amount 1 kg); *Pasta* × 2 (in 8 months, both).
- 8 more single items with mixed dates, some with photos, one with no date.

**Copy `shelf.json` into the report** (it is the ground truth for G3).

## G2 — Walk the flows through the screen, as a person would

Headless Chrome driven by a Node script in scratch speaking the DevTools Protocol (built-in `WebSocket`, no install). **Every action goes through the UI** — clicks and typed values — never the API; the API is used only to read back. At 1280 light unless stated. For each step record: what you did (the labels you clicked), what the screen showed (quoted from the DOM), the API read-back, **and whether it matched `shelf.json` as updated by the step**. Take a shot where the table says, into `docs/worklogs/SG-345_shots/`.

| Step | Do | Read back / check | Shot |
|---|---|---|---|
| C1 | Add two new things with *Add item*: *Honey* (no photo, date in 2 months) and *Oats* (with a photo, no date). Count the screens and fields you passed through. | Each appears once in the catalog; fields you could not understand or had to skip, quoted | 01 the add form filled, before saving |
| C2 | Add a second *Rice* pack with *Add another pack* on Rice's item page (date in 10 months). | One *Rice* card with *2 packs*; no second Rice card; the API shows two packs under one name | 02 Rice item page after |
| C3 | Compare *Oats* (no date) with a pack whose date you typed. | Can a person tell a typed date from none, and a confirmed date from a guessed one? Quote what shows | — |
| C4 | Open the catalog. | Per card: name, *N packs*, date line, photo or not — against `shelf.json`; the title count | 03 catalog 1280; 04 catalog 390 |
| C5 | **Reconcile:** every thing in `shelf.json` against the catalog cards and the API. | A table: thing · packs on shelf · what the card says · what the API says · match. Every missing, doubled or misnamed thing named | — |
| C6 | On *Olive Oil*'s in-5-days pack: *Edit* → change the date to in 4 months and the amount to 500 ml, save. | The row shows the new date and amount; the other Olive Oil pack unchanged (API read of both, before and after); number of fields and clicks needed | 05 the Edit panel open |
| C7 | On *Chopped Tomatoes*: *Used up* on the yesterday pack, then *Undo*. | Before / after-used-up / after-undo: each pack's status and date by API; **no other pack changed**; is *Undo* findable without knowing it is there | 06 the notice with *Undo* |
| C8 | Ordinary use, five actions through the UI: *Used up* on one *Pasta*; *Used up* on *Honey*; change *Rice*'s first pack amount to 0.5 kg; mark one single item *Gone*; *Used up* the last *Olive Oil* pack **by mistake**, then fix it. | Update `shelf.json` for the four intended actions; after each, the card count and pack counts | 07 catalog after C8 |
| C9 | At 390: the catalog and one item page. | Every button's height (expected ≥ 44 px); the *Add item* control's visible label or its absence; sideways scroll (`scrollWidth` vs `clientWidth`) | 08 item page 390 |
| C10 | Open *History* and *More about this item* on *Olive Oil*. | Every section heading inside *More*; anything a person could not act on or would not understand, quoted | 09 both open |
| C11 | **Recount:** compare the updated `shelf.json` with the catalog and the API, as in C5. Then introduce one deliberate difference: the shelf has 3 *Chopped Tomatoes* but you find only 2 — fix the app through the UI. | The C5 table again; how the fix was made and how many steps it took; whether the app now agrees | 10 the fixed item page |

**Per shot, into `docs/worklogs/SG-345_shots/INDEX.md`:** sha256 (12) and size; the on-screen text that proves the state; the smallest computed `font-size` among visible text nodes and every node under 13 px; every visible button's label, height, `background-color`, `color` and contrast ratio; **none** of `[object Object]`, `display_name`, `expiry_date`, `Candidate`, `Untitled`, `AWAITING_REVIEW`, `ACTIVE`, `ARCHIVED`, `unknown`, and no ISO stamp (`\d{4}-\d{2}-\d{2}`) in `document.body.innerText` (quote the check, list each hit). No two shots share a hash — quote the check. **Layout claims** quote the element's `getBoundingClientRect()` **and** what the image shows there; a claim the image does not show is a defect.

A step that fails is reported failed with its evidence — **never smoothed into a pass.** A step blocked by a missing control is a finding, not a STOP; say what you looked for.

## G3 — Findings, numbered from T6

One table: **T-number · step · what happened · what a person would expect · evidence (shot, DOM quote, API read) · kind** (`data wrong` / `flow broken` / `confusing` / `looks wrong`). Then a line for each known item above (I37–I42, T2, T5): `confirmed`, `not seen`, or `different: <how>`. **Open each PNG before writing about it, then re-read each finding against the image: every defect visible in an image is named** (SG-333 and SG-340 under-called visible gaps). Report; change nothing.

Stop the servers by the PIDs in the `.pid` files, never `pkill -f`; **remove `output/SG-345-scratch/` by that exact path before writing the report** (copy `shelf.json` into the report first).

## Acceptance criteria

- **A1** — Preflight proven; health 200 start and end; phase seconds from stamps.
- **A2** — Scratch app on 18345/14345, background starts with PID and 200 quoted, the pre-walk re-probe quoted; bundle check quoted; `shelf.json` in the report; evidence of no provider call.
- **A3** — C1–C11 each with action, screen quote, API read-back and match; the C5 and C11 tables complete; ten shots with every proof in G2; distinct-hash check quoted.
- **A4** — Findings T6+ with evidence and kind; every known item marked.
- **A5** — Zero product, test, backend, migration, Dockerfile, compose, lockfile, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; **no `/tmp`**; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like a second *Rice* card, an *Undo* that restores the wrong pack or changes another, an *Edit* that changes both Olive Oil packs, a reconcile table with a silent mismatch, a button under 44 px at 390, an ISO date, `unknown` in text, a step done through the API instead of the screen, a bundle pointing at 8003, scratch left behind. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`. Findings are not failures: PASS means the walk was done and proven, whatever it found.

## Scope ceiling

- **Written:** `docs/worklogs/SG-345*`, `docs/worklogs/SG-345_shots/` only. **Any product or test file change is a STOP.**
- **Authorised runtimes:** the preflight; the project's migrations on a scratch file; one scratch seeding script; the frontend build into scratch; the scratch servers on `127.0.0.1:18345` and `:14345`, in the background; headless Chrome; a Node DevTools script in scratch. No install, no other port, no image build.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend build **300 s**; scratch server start **60 s** each (the call itself returns at once); one UI step **90 s**; one screenshot **60 s**; ordinary commands **120 s**. No interactive command, no foreground server.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, stop the servers, remove scratch, commit, write the report, publish — whatever is left.** **No optional goal.** A stop leaves the rest `REMAINING`, named per step.

## Report

Destination: `docs/worklogs/SG-345_report.md`. The first line states the slice ID, model and effort read from the process arguments (if not visible, say so and do not infer them), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; how the servers were started and the photos made; `shelf.json`; C1–C11 with every check; the shot table with every proof; the findings; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-345`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-345 | Report: docs/worklogs/SG-345_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
