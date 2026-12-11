# SG-413 — W-c4a: the Pantry screen lists its items by `module=pantry` instead of `category=food_beverages` (D70), after a read-only proof that the set is the same

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **No visual change is intended; screenshots are the next slice (W-c4b).**

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none directly.** No database file is opened, read or written. **G0 reads the live app through its API only — three `GET`s on `127.0.0.1:8003`, read-only, counts and hashes only** (below). **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.75.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D70 (*"D70 - ok"*: the Pantry screen switches to `module=pantry`, with shots, inside the Wardrobe screen work), D72, D76 (*"Continue here"*); plan `docs/plans/2026-12-10-w-c-slicing.md` (W-c4 row, split here into W-c4a build and W-c4b shots); reviews SG413-A/B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The Pantry screen asks `GET /v1/assets?category=food_beverages` (`frontend/src/routes/PantryPage.tsx:256-265`). `category=` selects items whose **accepted** classification is `food_beverages` (`backend/app/api/v1/assets.py:423-446`: `asset_kind.kind == category AND source_assertion_id IS NOT NULL`). `module=pantry` selects items with an `asset_kind` row whose `module` is `pantry` (`assets.py:302-305`, `only_module` in `backend/app/services/asset_kind.py`), **without** the accepted-source condition. `food_beverages` is the only kind mapped to `pantry` (`backend/app/services/asset_kind.py:18`), so the two sets are equal **only if every `pantry` row has a source assertion** — that is the premise G0 measures on the live app before any code changes. D70 moves the Pantry to the module, which is how Wardrobe's own screens will ask too.

**What stays:** the expiry query keeps `category=food_beverages` (`PantryPage.tsx:266-270`, `fetchExpiryStatus`): the expiry engine takes an expiry *category*, not a module (`backend/app/plugins/expiry_tracker.py:243-255`, `canonical_category`). The query key `["pantry-assets", household]` stays (it is invalidated by name, `frontend/src/lib/invalidateAssetViews.ts:27`). `limit: "100"` stays.

## G0 — Preflight and the live proof (read-only)

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-413-scratch/docker-config output/SG-413-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-413-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-413/docker.sock"
export TMPDIR="$PWD/output/SG-413-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-413/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

**The live proof — before any code change.** With one `python3` script you write under `output/SG-413-scratch/` (standard library only, `urllib.request`): `GET http://127.0.0.1:8003/v1/households` → take each household's `id` **in memory, never printed**; for each household, `GET /v1/assets?household_id=<id>&category=food_beverages&limit=100` and `GET /v1/assets?household_id=<id>&module=pantry&limit=100`. Print, per household as `h1`, `h2`, …: each call's status code, item count, whether `next_cursor` is null, and the SHA-256 of the newline-joined **sorted** item ids — **never an id, a name or any other field**. Quote the output.

- **Equal** (every call status 200, at least one household, same count, same hash, both `next_cursor` null, for every household) → go on.
- **Vacuous proof is a STOP (SG413-B):** a non-200 on any call, an empty household list, or a count of 0 on both sides for every household → `Verification: STOPPED — live proof vacuous = <what>`; never treat an error body as an empty list.
- **Different** → **STOP before G7**, `Verification: STOPPED — pantry sets differ = <counts>`: print only `only_category` and `only_module` (how many ids are in one set and not the other). Do not change product code. Publish the report.
- A `next_cursor` that is not null → STOP the same way (`limit` 100 no longer covers the Pantry; the comparison would be incomplete).

**Every file you write outside tracked paths goes under `output/SG-413-scratch/`. Never `/tmp`, for anything.** **`date +%s` at the start of every goal, quoted.** Every command from the repository root. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-413-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.** No `POST`, `PATCH`, `PUT` or `DELETE` to any address.

## Goals

| ID | Change |
|---|---|
| **G1** | In `PantryPage.tsx`, the `pantry-assets` query sends `module: <module>` instead of `category: pantryCategory`, where `<module>` is `pantryModuleForCategory(PANTRY_CATEGORY)` (`frontend/src/modules/temporaryCategoryModuleMap.ts:14-19`, which gives `"pantry"`) — one source for the module word. If it ever returned `null`, sending neither key would list every item, so guard it: a `null` module falls back to today's `category: PANTRY_CATEGORY` (judgement: never an unfiltered Pantry). The expiry query is unchanged and still uses `PANTRY_CATEGORY`. Replace the odd line `:254` (`pantryModuleForCategory(...) ? PANTRY_CATEGORY : PANTRY_CATEGORY`) with two plain constants. Update the file's header comment (`:20-23`) to say which query uses which parameter and why. |

## G7 — Tests first (FAIL), then the change (PASS)

**Write the test first and run it (FAIL), then change the code and run it again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-413_fail.log` and `SG-413_pass.log`.

New `frontend/src/routes/PantryPage.sg413.test.tsx`, built on `frontend/src/routes/PantryPage.sg308.test.tsx`'s pattern (it mocks `../api/client` and routes `apiGet` by path, `:105-111`; read it first):

- **T1** the assets request: `client.apiGet` called with `"/v1/assets"` and params **deep-equal** `{household_id: "hh", module: "pantry", limit: "100"}` — no `category` key.
- **T2** the expiry request unchanged: `client.fetchExpiryStatus` called with `("hh", "food_beverages")`.
- **T4** the `null` guard (SG413-B): with `../modules/temporaryCategoryModuleMap` mocked so `pantryModuleForCategory` returns `null`, the assets request params deep-equal `{household_id: "hh", category: "food_beverages", limit: "100"}` — no `module` key. `sg308`'s mock routes `apiGet` by `path` only (`:105-110`); the new file's mock also records the `params` argument.
- **T3** the rendered list is the same as before for the same response: feed one ACTIVE item and one ARCHIVED item as `PantryPage.sg273.test.tsx:40-54` does, and assert the ACTIVE item's name renders (the page's own filtering is unchanged).

T1 must FAIL before the change (params carry `category`); T2, T3 and T4 are guards expected to PASS before (T4: today's code always sends `category`) — say so. **Every old Pantry test must pass unchanged** (`PantryPage.sg273/sg300/sg302/sg308`, `sg307r1-fixes`, `sg324-t2`): grep showed none asserts the request's `category` (they route by path only) — if one does fail, it is a premise this packet got wrong: report file, test, first assertion, and STOP that item.

Commits `SG-413 G7: tests`, `SG-413 G1: …`. PASS twice.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file (only the known `App.household-nav.test.tsx` error is allowed in a whole-tree run), `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), `*sg413*` **twice**. Logs `docs/worklogs/SG-413_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **95 files / 684 tests before this slice** (SG-411's measured gate) **+ 1 file / 4 tests, 0 failed**. **For every old test that now fails: file, test name, first assertion, one line why.** No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G0's live proof quoted (status, count, cursor, hash per household and per parameter; no id or name); the premise "equal sets" confirmed or the STOP taken.
- **A3** — G1 done with file and line; every premise in this packet confirmed or falsified (named), in particular the two filters' lines in `assets.py` and the map at `temporaryCategoryModuleMap.ts:14-19`.
- **A4** — FAIL log (T1 fails; T2, T3, T4 pass-before as named); all PASS after, twice; gate exact counts; zero old failures; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited; no `/tmp`; no write request to the live app; scratch removed by exact path (`rm -rf output/SG-413-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like a `category` key still sent, a `module` other than `pantry`, the expiry call moved off `food_beverages`, a `null` module sending an unfiltered query (T4), an error body or empty household list read as an equal proof, a live proof that printed ids or names, a live proof run after the code change, an old Pantry test edited. **Name the assertion or quoted output that catches each.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `frontend/src/routes/PantryPage.tsx` (G1 only); new `frontend/src/routes/PantryPage.sg413.test.tsx`; `docs/worklogs/SG-413*`; `output/SG-413-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** everything the Pantry shows and does; the expiry query; the query keys; every other page.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight, the health `curl` at the end (same literal as G0), `date`, `rg`, `python3` on the one G0 script (standard library, `GET` to `127.0.0.1:8003` only), the `make` frontend gate, `npx vitest` on named files, `eslint`, the build into scratch, `rm -rf output/SG-413-scratch` (exactly that path), git by exact path, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app beyond G0's three kinds of `GET` (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; G0 live proof **60 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈400 s (`UNVERIFIED — my estimate`: one query line, one header comment, 4 tests, the full gate ≈110 s in SG-411). Order: G0 (live proof), G7 test (FAIL), G1, PASS, G8.

## Report

Destination: `docs/worklogs/SG-413_report.md`, **under 80 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD; then engine elapsed against ≈400 s and **every phase's seconds computed from the stamps** (not ranges, not `≈`); each change with its exact file and line (not `~`); each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-413`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-413 | Report: docs/worklogs/SG-413_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
