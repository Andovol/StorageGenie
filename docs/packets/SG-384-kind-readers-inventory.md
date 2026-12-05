# SG-384 — P2 W-a0: inventory every place that reads or writes an item's kind (read-only, no code change)

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: no test suite runs (this slice changes no code). **Tier:** a diagnosis slice — no storage, write, route or production surface; its only output is a committed inventory file and the report.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** **No live database or stored photo is read or written — not even read-only.** The live database (`/data/db`, `data/db/storagegenie.db`) and the live photo store (`/data/storage`, the `storage_data` volume, `data/storage`, `backend/data/`) are never opened, listed, hashed or copied. **This includes proof of absence: never run `find`, `ls`, `stat`, `du` or any other command on a live path to show it was not touched** — SG-375 ran `find /data -newer` as such a proof, which lists the live store (I72). Proof is by construction: quote the paths your commands used. Port **8003** is never connected to except the health probe (G0's `curl`, run at the start and again at the end).
**Restart: none.** No deploy. **Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** P2 (D49, *"Both approved."*, 2026-11-27) and D56 (owner, 2026-12-05, *"D56 as recommended, D57 approved"*): the permanent home of (module, kind) becomes a side table `asset_kind(asset_id, module, kind, source_assertion_id nullable)`, written on item create and on every accepted kind, read by every catalog read; **its first slice is this read-only inventory**. Design: `docs/plans/2026-12-05-p2-wardrobe-design.md` (§ Open, D56 final text). Reviews that asked for it: `docs/reviews/2026-12-05-d56-phase-a-report.md`, `docs/reviews/2026-12-05-d56-phase-b-report.md`.

## Why this exists

The next build slice (W-a) moves every kind read onto the new table and must keep garments out of Pantry and Pantry out of Wardrobe. Its scope ceiling can only be written from a complete list of the places that decide an item's kind or module. Today kind is decided in at least three ways (`PB-1` — establish each):

- the one rule `effective_kind_expression()` / `effective_kinds_for_ids()` / `kind_from_assertions()` — `backend/app/services/effective_kind.py:33-103`;
- raw `Asset.asset_type` filters and counts — `backend/app/api/v1/assets.py:~252-330` (e.g. `:276` `query.filter(Asset.asset_type == asset_type)`);
- direct queries on the classification assertion — `CLASSIFICATION_FIELD` in `backend/app/plugins/expiry_tracker.py:30`; `_category_asset_ids` in `assets.py` (Phase A/B name it); `_active_assertion` in `expiry_tracker.py`.

The second-opinion review found the tie order may differ: `effective_kind.py:~45` orders `created_at DESC, id DESC`; `_active_assertion` in `expiry_tracker.py` reportedly omits `id DESC` (`UNVERIFIED — reviewer's reading`). Files importing `Assertion` outside models (Architect's grep, 2026-12-05, not a complete list): `api/v1/assets.py`, `enrich.py`, `exports.py`, `plugins.py`; `plugins/expiry_tracker.py`; `schemas/asset.py`; `services/analytics/service.py`, `assertion_service.py`, `asset_service.py`, `candidates.py`, `chat/service.py`, `dedup.py`, `effective_kind.py`, `expiry_engine.py`, `opened_countdown.py`, `planning/service.py` (and more past the first 20 hits). Frontend: `frontend/src/modules/temporaryCategoryModuleMap.ts` (only `food_beverages → pantry`), the catalog and Pantry routes.

## Goals

| ID | Goal |
|---|---|
| **G1** | **One inventory file, `docs/worklogs/SG-384_inventory.md`, listing every site in `backend/app` and `frontend/src` (tests excluded, but count them) that reads or writes an item's kind or module.** A site is any line that (a) reads or writes `asset_type`; (b) calls `effective_kind_expression`, `effective_kinds_for_ids` or `kind_from_assertions`; (c) names `CLASSIFICATION_FIELD`, `"classification"` or the `plugin:expiry-tracker/` prefix in a query or write; (d) filters, counts or groups items by category/kind/module (including `kind=`, `category=` query params and facets); (e) reads `TEMPORARY_CATEGORY_MODULE_MAP`, `PANTRY_CATEGORY` or `pantryModuleForCategory`; (f) calls a helper that returns an item's category — at least `get_classification` and `_accepted_classification_category` in `expiry_tracker.py` (~`:621`, ~`:632`) — and every caller of such a helper (e.g. `store_opened_date`, `clear_opened_date`, `clear_expiry_date`, `store_manual_expiry`); (g) lists or counts items with **no** kind/module filter at all (`list_assets`, `asset_facets` with no params — a module boundary is missing there), stores a kind/category filter (saved searches, `create_saved_search`), or serves a taxonomy (`get_taxonomy`, `assets.py:~46-78`); (h) in `frontend/src`, reads `.kind`, `.asset_type` or a category from an item or a saved search. **Per site, one table row:** `file:line` · symbol · read or write · which rule it uses (`effective_kind` / raw `asset_type` / own assertion query / frontend map) · whether a garment (an item with no Pantry classification) could appear there today (yes / no / n-a, with the line that decides) · what K4 changes there (one phrase). Pass example: `backend/app/api/v1/assets.py:276 · _apply_asset_filters · read · raw asset_type · yes — no module filter · read asset_kind.kind`. Stop example: a site with any column empty, or a file named above that has a matching line and no row. |
| **G2** | **Completeness proved by two methods.** Method 1: `rg -n` with the patterns of G1 (a)–(h), each pattern and its raw hit count quoted. Method 2: a Python AST walk (or `rg` over a different token set — your choice, say which and why) over `backend/app` for attribute access `.asset_type`, calls of the three effective-kind functions, and references to `CLASSIFICATION_FIELD`. Every hit of both methods is either a row in G1 or listed under *Excluded* with one reason (comment, docstring, test, unrelated meaning). **The two lists are diffed; the diff is quoted.** Pass example (illustrative numbers): Method 1 has N hits, R rows + E excluded = N, Method 2 adds 0 unclassified hits. Stop example: a hit in neither the table nor *Excluded*. |
| **G3** | **The tie-order question settled from code.** Quote the `ORDER BY` (or Python sort) of every site that picks *the newest accepted* classification (at least `effective_kind.py`, `_active_assertion`, `kind_from_assertions`), and say per site whether two accepted rows with equal `created_at` resolve the same way as `effective_kind.py`. Pass example: three sites quoted, one differs, named. Stop example: a verdict without the quoted line. |
| **G4** | **The migration facts W-a needs.** Quote: the Alembic head revision id and file in `backend/alembic/versions/`; how the most recent migration creates a table and an index (file:line); whether migrations use `batch_alter_table` for SQLite; where `asset` rows are created (every `Asset(` construction or insert in `backend/app`, file:line) — W-a writes an `asset_kind` row there. Stop example: a guessed revision id. |
| **G5** | **The leakage list.** From G1's rows, a short list (inside the inventory, its own heading) of every reader that today would show a non-Pantry item on a Pantry screen, count, expiry view, reminder, export or analytics — or show a Pantry item where a garment list would read. Say *none found* per area where there is none, naming the rows checked. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-384-scratch
export TMPDIR="$PWD/output/SG-384-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end. **`date +%s` at the start of every goal.** **Every file you write outside tracked paths goes under `output/SG-384-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched. **Reads include running `rg`, `git grep` and a Python script you write under `output/SG-384-scratch/` over the source tree; they do not include starting the app, a server, a container, a browser, or importing the app's modules** (an AST parse of the files is fine; `import app` is not).

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — `docs/worklogs/SG-384_inventory.md` exists with the G1 table, *Excluded*, G3, G4 and G5 headings; every row complete (G1 pass/stop examples).
- **A3** — G2: both methods' commands and raw counts quoted; the diff quoted; rows + excluded = hits for each method.
- **A4** — Every premise in *Why this exists* confirmed or falsified with file:line (`PB-1`); a falsified premise named.
- **A5** — Files written: only `docs/worklogs/SG-384_inventory.md`, `docs/worklogs/SG-384_report.md` and scratch under `output/SG-384-scratch/` (removed before the report). **No byte of `backend/`, `frontend/`, `alembic`, Docker, compose, lockfile, `.env`, live database, stored files, host or container changes.** No live path touched or listed. **No `/tmp`.** Tree clean except `output/` before the report commit.
- **A6** — `PB-3` vacuity: Method 1 must find the two known sites `backend/app/services/effective_kind.py` (the `json_extract` line, ~`:39`) and `backend/app/api/v1/assets.py:~276`; if either is missing, the search is wrong — fix it before trusting any count. Say both were found, with lines.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files written:** the two `docs/worklogs/SG-384*` files above, plus scratch under `output/SG-384-scratch/` (your search script and its outputs; removed as the last step before the report commit — nothing after it needs `TMPDIR`). Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Authorised runtimes:** the preflight, `date`, `rg`, `git grep`, `git log`, `python3` on a script under `output/SG-384-scratch/` that only parses source files, `rm -rf output/SG-384-scratch` (exactly that path), and the `git add`/`commit` and publish commands in § Report. No install, no test run, no server, no Docker, no browser, no deploy.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`) — except the contract-folder denial named at the top, which is expected and not a STOP.

## Hang bounds

Preflight **120 s**; any one search or script **120 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit the inventory as it stands with a `PARTIAL:` line naming what is missing, write the report, publish.** Order: G0, G1+G2 together, G3, G4, G5. Expected ≈500 s (`UNVERIFIED — my estimate`; no prior inventory slice to compare).

## Report

Destination: `docs/worklogs/SG-384_report.md`, ≤ 200 lines (the inventory carries the detail). The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; row count, excluded count, both methods' hit counts and the diff size; the G3 verdict; the G4 head revision; the G5 list in one line per area; each premise confirmed or falsified; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches" or "is complete" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-384`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-384 | Report: docs/worklogs/SG-384_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
