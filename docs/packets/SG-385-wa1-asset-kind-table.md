# SG-385 — P2 W-a1: the `asset_kind` table, one refresh function every kind writer calls, and an insert-only backfill command (readers untouched)

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full backend suite runs. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes none — every old failure is `unexpected`.**

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary test databases and a scratch SQLite file under `output/SG-385-scratch/` only.** **No live database or stored photo is read or written — not even read-only.** The live database (`/data/db`, `data/db/storagegenie.db`) and the live photo store (`/data/storage`, the `storage_data` volume, `data/storage`, `backend/data/`) are never opened, listed, hashed or copied. **This includes proof of absence: never run `find`, `ls`, `stat`, `du` or any other command on a live path to show it was not touched** (I72). Proof is by construction: quote the paths your commands used. Port **8003** is never connected to except the health probe (G0's `curl`, start and end). **The migration is written and tested here; it reaches the live database only through the deploy slice that follows this one. The backfill command is never run against a live path in this slice** — its live run is a later owner-approved slice.
**Restart: none.** No deploy. **Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Approval:** D56 (*"D56 as recommended"*) and D58 (*"D58 as recommended"*), owner 2026-12-05: the permanent home of (module, kind) is a side table; W-a1 adds it with its writers and an insert-only backfill command; readers stay on today's rule until W-a2. Reviewed text: `docs/plans/2026-12-05-p2-wardrobe-design.md` § Open (D56) and § D58. Reviews D56-A/B, WA-A/B (`docs/reviews/review-ledger.md`).

## Why this exists

Today every catalog read computes an item's kind with `effective_kind_expression()` (`backend/app/services/effective_kind.py:33-50`): the `category` of the newest **accepted** `plugin:expiry-tracker/classification` assertion, ties on `created_at` broken by `id DESC`, else `asset.asset_type`. P2 adds a second module (clothing) and needs one stored (module, kind) per item. This slice adds the store and keeps it equal to today's rule at every write; nothing reads it yet.

Hypotheses (`PB-1` — establish each; SG-384's inventory `docs/worklogs/SG-384_inventory.md` is the map, **not a complete list**: its completeness was proved only by a method diff, I77):

- items are constructed in exactly two places: `backend/app/services/asset_service.py:46`, `backend/app/services/candidates.py:889`;
- a kind is accepted at `backend/app/plugins/expiry_tracker.py:586-591` (`classify_asset` → `_write_assertion(..., CLASSIFICATION_FIELD, ..., "user", "accepted")`), reached from `backend/app/api/v1/plugins.py:130-156`; there may be other paths that write a classification or flip one to `accepted` (candidate acceptance in `candidates.py`, `assertion_service.py:12-51` generic upsert) — **find them by the criterion in G3**;
- `asset_type` changes in `update_asset` (`asset_service.py:~109`) and may change elsewhere — **find by criterion**;
- `_active_assertion` (`expiry_tracker.py:355-358`) orders by `created_at` only; `effective_kind.py:45` adds `id DESC` (SG-384 G3);
- the Alembic head is `20261102_sg279_candidate_state` (`backend/alembic/versions/20261102_sg279_candidate_state.py:14`); create-table + index shape: `20261023_sg233_reminder.py:27,54-58`; SQLite migrations use `batch_alter_table` where a table is altered;
- models are registered in `backend/app/models/__init__.py`; a backfill command pattern exists: `backend/scripts/backfill_asset_lifecycle.py` (dry run by default, `--apply` to write, `--db <path>`);
- the only module map today: `frontend/src/modules/temporaryCategoryModuleMap.ts:9-11`, `food_beverages → pantry`.

## Goals

| ID | Goal |
|---|---|
| **G1** | **Table, model, migration.** New table `asset_kind`: `asset_id` (primary key, FK → `asset.id`), `module` (string, nullable — NULL means *no module yet*), `kind` (string, not null), `source_assertion_id` (nullable FK → `assertion.id`), `updated_at`. Index on `module`. One Alembic revision on top of the head, **schema only — `upgrade()` writes no row** (D58 B2); `downgrade()` drops the table. Pass: on a scratch SQLite file, `alembic upgrade head` → `downgrade -1` → `upgrade head` all succeed and the table exists, is gone, exists. Stop: any data step in the migration. |
| **G2** | **One refresh function, today's rule.** `refresh_asset_kind(db, asset)` in a new `backend/app/services/asset_kind.py`: computes kind with **today's rule exactly** — never a second copy of the rule: `kind_from_assertions` (`effective_kind.py:79-103`) returns only the kind, and the row also needs the winning assertion's id, so add **one** helper to `effective_kind.py` that returns `(kind, winning_assertion_id or None)` and have `kind_from_assertions` call it (its return value unchanged) — and module by one named constant `MODULE_FOR_KIND` in that file: `food_beverages → "pantry"`; the six garment parts (`top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory`) `→ "clothing"`; anything else → `None`. Inserts or updates the item's one row; `source_assertion_id` = the winning accepted classification's id, else NULL. Never writes `asset` or `assertion`. Pass example: an item with `asset_type: "unknown"` and an accepted classification `food_beverages` → row `(pantry, food_beverages, <that assertion id>)`. Stop example: module from `asset_type` while an accepted classification exists (Gemini WA-B's parity bug). |
| **G3** | **Every writer calls it, in the same transaction.** Criterion: **any code path in `backend/app` that (a) creates an `Asset`, (b) changes `Asset.asset_type`, (c) inserts a classification assertion (`field_path == CLASSIFICATION_FIELD`), or changes one's `review_state`, `value_json`, `field_path` or `created_at`, or deletes one — including generic writers that take `field_path` as an argument (`upsert_assertion`, `backend/app/services/assertion_service.py:~9-46`): trace their callers to see whether a classification can reach them.** Expected (SG-385-R review): candidate acceptance cannot write a classification (`ALLOWED_CANDIDATE_FIELDS`, `candidates.py:~97-122`) — confirm or falsify. Enumerate the set yourself (`rg` + reading), commit a **hit map** `docs/worklogs/SG-385_writers.md`: one line per hit → the call you added, or *not a writer* with one reason. Pass example: `asset_service.py:46 create_asset → refresh_asset_kind after flush`. Stop example: a hit with no line in the map. The inventory's rows are an expectation; report any difference. |
| **G4** | **Insert-only backfill command.** `backend/scripts/backfill_asset_kind.py`, shaped like `backfill_asset_lifecycle.py`: `--db <path>`; **dry run by default** (prints counts by module and kind it would insert); `--apply` inserts a row only for items that have none, using G2's function; never updates an existing `asset_kind` row, never writes `asset` or `assertion`; idempotent (a second `--apply` inserts 0); refuses (exit non-zero, before opening) any `--db` under `/data` or named `storagegenie.db` outside `output/`. Prints the exact production command for the later owner-approved slice but never runs it. Pass: on a scratch copy built in G5, dry run then `--apply` then `--apply` → N, N, 0 inserted. |
| **G5** | **Parity, proven.** New `backend/tests/test_sg385_asset_kind.py`, items built through the app's own paths (create route/service, `classify_asset` or `POST /v1/assets/{id}/classification`, `update_asset`), never hand-made rows unless a case cannot be reached that way (then say so): after **every** write, the item's `asset_kind.kind` equals `effective_kind_expression()` for that item. Cases: (a) new raw item `unknown` → `(None, unknown)`; (b) classified `food_beverages` → `(pantry, food_beverages)`; (c) reclassified to another category → kind follows, module `None` if not food; (d) `asset_type` changed while an accepted classification exists → kind stays the classification; (e) `asset_type` changed with no classification → kind follows `asset_type`; (f) a newer **proposed** classification → kind unchanged; (g) two accepted classifications with equal `created_at` → the one with the greater `id` wins, same as `effective_kind.py:45`; (h) candidate-created item (`candidates.py:889` path) has a row; (i) backfill on a scratch SQLite DB built by the migration + app writes with `asset_kind` rows deleted → dry run counts N, `--apply` restores rows equal to today's rule for every item, second `--apply` 0, and `asset`/`assertion` row counts and a checksum of both tables unchanged; (j) migration up/down/up (G1). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-385-scratch/pytest output/SG-385-scratch/db
export TMPDIR="$PWD/output/SG-385-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-385-scratch/pytest"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end. **`date +%s` at the start of every goal.** **Every file you write outside tracked paths goes under `output/SG-385-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched. Any command or test that imports the app sets `DATABASE_URL` to a SQLite file under `output/SG-385-scratch/db/` and `STORAGE_ROOT` under `output/SG-385-scratch/` first; tests use the `get_db` override pattern (`backend/tests/test_asset_facets.py:~37-54`). Alembic runs only against `output/SG-385-scratch/db/*.db` (say how you pointed it there).

## Order — tests first, one commit per goal

Write the G5 tests first and run them (FAIL — import error alone is not a FAIL; make the FAIL half reach an assertion), log `docs/worklogs/SG-385_fail.log`; then G1, G2, G3, G4, each its own commit `SG-385 G<n>: …`; then G5 PASS, log `docs/worklogs/SG-385_pass.log`. **Do not edit old tests.**

## G6 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`, whose image step builds a Docker image — not authorised), then `test_sg385_asset_kind.py` **twice**; lint if configured (say which ran). Logs `docs/worklogs/SG-385_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Every old test that now fails: file, test name, first assertion, one line why — this slice removes no behaviour, so each is a defect to fix in product code, not in the test.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G4 done with file and line; the rule is not copied (name the function G2 reuses); every wrong premise named.
- **A3** — G5 cases (a)–(j) FAIL before (say which could not fail before and why), PASS after, twice.
- **A4** — `docs/worklogs/SG-385_writers.md` committed; hits = mapped lines (counts quoted, the `rg` commands quoted); difference from SG-384's rows named.
- **A5** — Gate run with exact counts; zero unexpected old failures.
- **A6** — Files only within the ceiling; no Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, container or deploy bytes; no live path touched or listed; **no `/tmp`**; tree clean except `output/`; scratch removed before the report.
- **A7** — `PB-3` vacuity: a failure would look like a data step in the migration, a second copy of the rule, a row whose kind differs from `effective_kind_expression()`, module taken from `asset_type` while a classification exists, a proposed classification changing the row, the tie case resolved the other way, a writer with no refresh call, a backfill that updates or writes `asset`/`assertion`, a second `--apply` inserting rows, a backfill accepting a `/data` path. Say which you checked and how.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files:** new `backend/app/models/asset_kind.py`; `backend/app/models/__init__.py` (one import); one new file in `backend/alembic/versions/`; new `backend/app/services/asset_kind.py`; the writer files your G3 map names (expected: `backend/app/services/asset_service.py`, `backend/app/services/candidates.py`, `backend/app/plugins/expiry_tracker.py` — each change only adds the refresh call); new `backend/scripts/backfill_asset_kind.py`; new `backend/tests/test_sg385_asset_kind.py`; `docs/worklogs/SG-385*`. **`backend/app/services/effective_kind.py`: only the one additive helper of G2; `effective_kind_expression`, `effective_kinds_for_ids` and `kind_from_assertions` keep their exact results (the full suite proves it).** Every reader stays unchanged (W-a2). A writer outside the three expected files: add the call, name it in the report. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** every API response, filter, count and screen exactly as today; every existing write keeps its rows and values.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, lint, `alembic` against scratch files only, `python backend/scripts/backfill_asset_kind.py` against scratch files only, `rm -rf output/SG-385-scratch` (exactly that path), and the git commands in § Report. No install, no server, no Docker, no browser, no deploy.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`) — except the contract-folder denial named at the top.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; one alembic or backfill run **120 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Order G0, tests (FAIL), G1, G2, G3, G5 cases (a)–(h) and (j) PASS, G4 + case (i), G6. **G4 is ordered last on purpose: if the stop rule fires before it, G1–G3 still ship coherent (new writes get rows, nothing reads them) and G4 becomes its own small slice.** A stop leaves the rest `REMAINING`, named per goal. Expected ≈900 s (`UNVERIFIED — my estimate`: SG-369, a backend rule slice of similar size, plus a migration; SG-371 with 10 files + schema took 1143 s).

## Report

Destination: `docs/worklogs/SG-385_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD (the report commit). Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the writer map counts; the backfill N, N, 0; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches" or "equals" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-385`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-385 | Report: docs/worklogs/SG-385_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
