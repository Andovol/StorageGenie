# SG-403 — W-b1: a hidden Wardrobe API to create, list and read a garment

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49 (P2 approved), D54 (P2 design), D70; plan `docs/plans/2026-12-07-w-b-slicing.md` (W-b1). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The Wardrobe needs an API before any screen. A garment is an `asset` whose `asset_type` is its **part** — one of `top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory` (`backend/app/services/asset_kind.py` `MODULE_FOR_KIND`) — so the real kind writer gives it module `clothing`, which W-a3 already keeps off every Pantry and expiry surface. Its facts are accepted assertions written through `upsert_assertion` (`backend/app/services/assertion_service.py`): `plugin:wardrobe/colour` (required), `plugin:wardrobe/colour2`, `plugin:wardrobe/size` (≤ 12 characters), `plugin:wardrobe/wearer` (a `user` id of the same household; no assertion = *Unassigned*). **No plugin is registered** — a registered taxonomy would add categories that Pantry, expiry and analytics read. **Hidden:** every route here answers 404 unless a new setting `sg_wardrobe_enabled` (default `False`) is on — the `sg_locations_enabled` pattern (`backend/app/config.py` near `:53-61`, `backend/app/api/v1/locations.py:23-28`). The live app ships with it off, so nothing the owner sees changes.

**Palette** (16 slugs, Architect's judgement, served so no screen hard-codes it): `black, white, grey, navy, blue, light-blue, green, olive, yellow, orange, red, pink, purple, brown, beige, cream`.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-403-scratch/pytest output/SG-403-scratch/db
export TMPDIR="$PWD/output/SG-403-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-403-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-403-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-403-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-403-scratch/`; never `/tmp`, for anything.** **Working directory:** git, `rg` and `ruff` from the repository root; **every pytest command from `backend/`** (`cd backend && python -m pytest …`) with the scratch variables above exported as absolute paths (SG-399 lost ≈440 s to a gate run from the root). `output/` itself and `output/dispatch` are never touched. Tests use the `get_db` override pattern (`backend/tests/test_sg385_asset_kind.py`, the `sg385_db` fixture) and turn the flag on with `monkeypatch.setattr(settings, "sg_wardrobe_enabled", True)` — see how the locations tests do it (`rg -n 'sg_locations_enabled' backend/tests`). **Run every pytest command with your tool's timeout set to this packet's hang bound** (SG-390).

## G1 — Read (no product change)

Write `docs/worklogs/SG-403_notes.md`, short: (1) how `create_asset` takes `asset_type` and `display_name` (optional? SG-048) and whether it calls `refresh_asset_kind`; (2) `upsert_assertion`'s signature and what it audits; (3) how the locations router is gated and how its tests flip the flag; (4) how routers are wired in `backend/app/main.py`; (5) how `users` belong to a household (`backend/app/models/user.py`). **Expected (`UNVERIFIED`)**: all five as written in § Why. A difference that makes § G3 impossible is a STOP in G1, quoted.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg403_wardrobe_api.py`, `get_db` override, flag on unless the test says off. Two households, each with users made through the existing route or service.

- **R1** flag off (default): `GET /v1/wardrobe/palette`, `POST /v1/wardrobe/garments`, `GET /v1/wardrobe/garments`, `GET /v1/wardrobe/garments/<any>` → 404 each.
- **R2** `GET /v1/wardrobe/palette` → 200, exactly the 16 slugs in § Why, in that order.
- **R3** `POST /v1/wardrobe/garments?household_id=<h>` body `{"part":"top","colour":"navy","colour2":"white","size":"M","wearer_id":<user of h>,"display_name":"Shirt"}` → 201; the response carries `id`, `display_name`, `part`, `colour`, `colour2`, `size`, `wearer_id`, and `sources` mapping each set field to its `source_type` (`user`). The item's `asset_kind` row is `kind="top", module="clothing"`; four accepted assertions with the four field paths; `display_name` optional (omitted → 201, `display_name` null).
- **R4** validation → 422, nothing written (assert the asset count is unchanged): part `hat`; colour not in the palette; `colour2` not in the palette; `size` of 13 characters; `wearer_id` of a user of the **other** household; `wearer_id` unknown; missing `colour`. An unknown `household_id` → 404 on create and list (`create_asset` does not check it; `users.py` does — SG403-B).
- **R5** `GET /v1/wardrobe/garments?household_id=<h>` lists only garments of `h` (a food item of `h` and a garment of the other household absent), newest first by `(created_at, id)` descending — the catalog's order (`assets.py` `list_assets`), so same-second rows have a stable order; filters `part=`, `colour=` (main or second colour), `wearer=<user id>`, `wearer=unassigned` each return the exact expected ids.
- **R6** `GET /v1/wardrobe/garments/{id}` → the R3 shape; a food item's id → 404; another household's garment id with this household's id → 404.
- **R7** the garment never reaches Pantry or expiry: after R3, `GET /v1/plugins/expiry-tracker/status?household_id=<h>` and `GET /v1/assets?household_id=<h>&module=pantry` do not list it; `GET /v1/assets?household_id=<h>&module=clothing` does.

Run before the change; log `docs/worklogs/SG-403_fail.log` (failure list and summary only). R1–R7 FAIL (a 404 on a route that does not exist yet makes R1 pass — say so; that is expected); an import error is not a FAIL.

## G3 — The change

- `backend/app/config.py`: `sg_wardrobe_enabled: bool = False`, with a comment in the locations-flag style (flips only on the owner's word after the mock-clothes walk, D49).
- `backend/app/services/wardrobe.py` (new): the palette constant, the part set (read from `MODULE_FOR_KIND` — the parts whose module is `clothing`, never a second list), validation, create (through `asset_service.create_asset` and `upsert_assertion`, one transaction), list and read (one query for the garments of a household with `only_module(..., "clothing")`, then **one batched** assertion read for their wardrobe fields — never one query per garment).
- `backend/app/api/v1/wardrobe.py` (new): the four routes under `/wardrobe`, gated by a router-level dependency exactly as locations does; request/response models in the file or `backend/app/schemas/` (your call; say which).
- `backend/app/main.py`: include the router with prefix `/v1`, beside the others.
- **Do not change:** `asset_kind.py`, `MODULE_FOR_KIND`, `refresh_asset_kind`, `exclude_module`, `only_module`, the plugin registry, any existing route or response shape, the frontend, any migration.

Commits `SG-403 G2: …`, `SG-403 G3: …`. G2 tests PASS twice; log `docs/worklogs/SG-403_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"`, log `docs/worklogs/SG-403_gate.log` — **the failure list and the final summary line only**. Expected **910 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-401's gate`). `ruff check` on every new or changed product file and the new test.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1 notes, five answers, differences named.
- **A3** — FAIL log: R2–R7 fail on an assertion before G3; R1's pre-change state named.
- **A4** — `git diff -U0 backend/app` quoted: only the flag, the new service, the new router (and its schemas file if you made one) and its one include line.
- **A5** — PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — No live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-403-scratch`) after the gate, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a route answering with the flag off, a garment whose module is not `clothing`, a second hard-coded part list, a cross-household wearer accepted, a partial write on a 422, a per-garment query, a garment on a Pantry or expiry read. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted in the report (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/config.py` (one setting), `backend/app/services/wardrobe.py` (new), `backend/app/api/v1/wardrobe.py` (new), optionally `backend/app/schemas/wardrobe.py` (new), `backend/app/main.py` (one import and one include line); `backend/tests/test_sg403_wardrobe_api.py`; `docs/worklogs/SG-403*`; `output/SG-403-scratch/`.
- **Nothing else:** no other product, prompt, schema migration, dependency or frontend byte; no `.env` or compose change (the flag stays off everywhere but tests). No live database, stored file, container, image or host change. No deploy (a rider serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-403-scratch` (exactly that path), `git add`/`git commit` by exact path, `git diff`, `git status`, `git log`, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈800 s engine (`UNVERIFIED — my estimate`: SG-394 717 s for two helpers, a script and 17 tests; this is two new files, one setting, one include and ~7 tests). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-403_report.md`, evidence beside it, **under 120 lines**. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈800 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-403`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-403 | Report: docs/worklogs/SG-403_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
