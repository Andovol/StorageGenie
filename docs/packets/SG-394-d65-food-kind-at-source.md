# SG-394 — D65: a food import writes the food kind; a repair script for old items (scratch only)

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**. Tests use the scripted providers already in `backend/tests`.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D65 (owner: *"D65 - O3"*); plan `docs/plans/2026-12-07-d65-food-kind-at-source.md` (F1 as amended 2026-12-07, F2–F4), reviewed D65-A/B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

A photo import copies the extractor's free-form sub-kind (`"dairy"`, `"snack"`…) into the item's `asset_type`. With no accepted classification, the catalog's kind falls back to `asset_type`, and only `food_beverages` maps to the Pantry module (`backend/app/services/asset_kind.py:17-25`). So 4 of 7 live food items carry no module (I88). D65: a **food** import writes `food_beverages` as the kind; the sub-kind stays on the proposal's item list. Separately, a script repairs old items; this slice proves it on scratch only — the live run is SG-396, the owner's.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-394-scratch/pytest output/SG-394-scratch/db
export TMPDIR="$PWD/output/SG-394-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-394-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-394-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-394-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-394-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched. Tests use the `get_db` override pattern (`backend/tests/test_sg385_asset_kind.py:83-94`). **Run every pytest command with your tool's timeout set to this packet's hang bound, never the tool's default** (SG-390).

## G1 — Enumerate (no product change)

**The sets are yours to enumerate; my lists are expectations.** Write `docs/worklogs/SG-394_enum.md`.

**(a) Kind writes.** Criterion: every place in `backend/app` where an extraction item's `asset_type` becomes a candidate field or a committed item's `asset_type`. Run and quote `rg -n 'asset_type' backend/app/services/candidates.py backend/app/services/import_runner.py backend/app/api/v1/candidates.py --glob '!**/__pycache__/**'` (a missing file is reported, not a stop) and `rg -ln '"asset_type"|\.asset_type' backend/app --glob '!**/__pycache__/**'`. Classify each hit: **kind write** (changes in G3), **reads only**, or **unrelated**. Expected (`UNVERIFIED — my read on 6c32b7ad`): two kind writes — `build_candidate_from_extraction` (`candidates.py:705`, the `("asset_type", item.asset_type)` pair) and `_split_child_fields` (`candidates.py:1310-1326`); the commit (`candidates.py:885-893`) reads the candidate's field and needs no change. A third kind write is changed the same way and reported.

**(b) The job's prompt family reaches each write.** `build_candidate_from_extraction` reads `analyzing["prompt_template_version"]` (`candidates.py:640`); a split reads `proposal["prompt_template_version"]` (`candidates.py:1411`). The value is the prompt file's `template_version` (`extract-food-v4`, `reader.py:114-128`). **Use only this recorded value, never `settings.sg_prompt_category`** (the setting can change before a re-run or split, D65-B).

**(c) Source types and their readers (for G4).** Quote `rg -n 'source_type' backend/app --glob '!**/__pycache__/**'` and classify every **read** that branches on a `source_type` value (`==`, `in`, `startswith`, a dict lookup). Say whether a new value `repair:d65` would reach any such branch and what it would do there. Expected: none treats an unknown value specially (`UNVERIFIED`). **A branch where `repair:d65` would be shown or counted as the owner's own entry is a STOP before G4**, named with file:line.

**(d) Old tests that may now move (name them, do not guess).** Run and quote `rg -n 'asset_type' backend/tests | rg -n 'value|== "|asset_type ==' ` and list each test that runs a **food** extraction (a food template version, or the default category `food`) through a candidate, split or commit and asserts the **raw** sub-kind (expected among them: `test_sg049_v2_extraction.py:216,239`, `test_ai_pipeline.py:353`, `test_review_split.py:268`). For each, state the item's `category_proposed` in that fixture and what G3's rule gives. An old test that fails after G3 is `expected` **only if** G3's rule (below) gives `food_beverages` for its item; you then change only that expectation, with one comment line (`SG-394: a food import writes food_beverages (D65)`), and report it. Any other old-test failure is a defect of this slice: fix the product change, never the test.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg394_food_kind.py`. Drive each case through the **real** path (the job run with a scripted provider, or `build_candidate_from_extraction` with a real `analyzing` dict, then the split route and the commit), as `test_phase2_e2e.py:153-240` and `test_review_split.py` do. Cases:

- **T1** food template (`extract-food-v4`), one item `asset_type="dairy"`, `category_proposed="dairy"` → candidate field `asset_type` value `food_beverages` with `source_type="extraction"`; `proposal["ai_items"][0]["asset_type"] == "dairy"` (sub-kind kept, F2); after commit, `Asset.asset_type == "food_beverages"` and the `asset_kind` row is `kind="food_beverages"`, `module="pantry"`, `source_assertion_id IS NULL`.
- **T2** split: food template, two items (`"snack"`/`"snack"` and `"beverage"`/`"beverage"`) → after the split route, **both** children's `asset_type` is `food_beverages`, each child's `ai_items[0]["asset_type"]` is its own raw sub-kind.
- **T3** food template, an item with `category_proposed="medicine"` and `asset_type="painkiller"` → raw kind `painkiller` kept (candidate and commit). Same for `"cosmetics"` and `"non-perishable"` (parametrise). And `category_proposed="dairy"` with `asset_type="medicine"` → raw `medicine` kept.
- **T4** food template, `category_proposed` null (and, separately, `""`) → raw kind kept.
- **T5** medicine template (`extract-medicine-v4`) and cosmetics template (`extract-cosmetics-v4`), item `category_proposed="dairy"` → raw kind kept (D65 names food only).
- **T6** food template, `asset_type` null, `category_proposed="dairy"` → field stays today's deterministic `"unknown"` (no invented kind).
- **T7** `prompt_template_version` missing from `analyzing` → raw kind kept.

Run before the change; log `docs/worklogs/SG-394_fail.log`. T1, T2 must FAIL on an assertion (an import error is not a FAIL); T3–T7 may pass before the change — say which, one line each.

## G3 — The change (F1)

One helper in `candidates.py`, used at every G1(a) kind write:

- **Food job:** the recorded template version is a string starting with `extract-food-`.
- **Food item:** the item's `category_proposed` is a non-empty string **and** it does **not** resolve to a known category other than `food_beverages`. Resolve with the existing table and list in `backend/app/plugins/expiry_tracker.py` (`_CATEGORY_ALIASES` at `:197-213`, `CATEGORIES`) the way `canonical_category` (`:242-248`) does — key `strip().lower().replace("_", " ")` through the aliases, else `strip().lower()` — **but ignoring the category's `active` flag** (do not call `canonical_category`, which raises on inactive ones). An unknown slug (`"dairy"`, `"snack"`) is food; `"food"` resolves to `food_beverages` and is food. **And** the item's own `asset_type`, resolved the same way, is not a known category other than `food_beverages` (an extractor that writes `asset_type="cosmetics"` under a vague `category_proposed` keeps its raw kind; SG-394-A).
- **Then:** where the item's `asset_type` is non-null, the field's value is `food_beverages`; its provenance is otherwise unchanged (`source_type="extraction"`, same confidence, model, template, call id). Otherwise the item's raw value is written exactly as today.

**Do not change:** `GATED_FIELDS`, `ALLOWED_CANDIDATE_FIELDS`, `_assertion_source`, the commit path, `ai_items`, `category_proposed`, `effective_kind.py`, `asset_kind.py` (`MODULE_FOR_KIND`), `expiry_tracker.py`, any prompt file, any API response shape, the frontend, any migration. Commits: `SG-394 G2: …`, `SG-394 G3: …`. Then G2's tests PASS, twice; log `docs/worklogs/SG-394_pass.log`.

## G4 — The repair script (F4), scratch only

Add `backend/scripts/repair_food_kind.py`, **in the shape of `backend/scripts/backfill_asset_kind.py`** (copy its `refusal`, `--db`, `--apply`, `--allow-live`, `--print-production-command`, dry-run-by-default and logging; production command `docker exec storagegenie-backend-1 python /app/scripts/repair_food_kind.py --db /data/db/storagegenie.db --apply --allow-live`). It does **not** call `update_asset` or `upsert_assertion` (both record the change as the owner's, `assertion_service.py:15,40`).

**Selection:** every `asset` whose `asset_type` is exactly `dairy` or `meat`, **and** whose `asset_kind.source_assertion_id` IS NULL (no accepted classification), **and** that has **no** `accepted` assertion with `field_path="asset_type"` (an accepted one is the owner's confirmed kind: skipped, counted as `skipped_owner_confirmed`).

**Dry run** prints only counts: selected, `skipped_owner_confirmed`, by old `asset_type`; never a name, id or value beyond those.

**`--apply`**, per selected item, in **one transaction for the whole run** (any error rolls everything back):
1. every assertion of that item with `field_path="asset_type"` and `review_state="proposed"` → `superseded`;
2. insert one assertion: `field_path="asset_type"`, `value_json=json.dumps("food_beverages")`, `source_type="repair:d65"`, `review_state="proposed"` (the same gate state the import writes), `confidence=None`, `source_evidence_ids` and `model_json` NULL;
3. `asset.asset_type = "food_beverages"`; do **not** bump `asset.version` or `updated_at` by hand (say whether the ORM's `TimestampMixin` bumps `updated_at`, and quote it);
4. one audit event: `actor="repair-d65"`, `action="asset.kind_repair"`, `entity_type="asset"`, before `{"asset_type": <old>}`, after `{"asset_type": "food_beverages", "assertion_id": <new id>}`, the item's household;
5. `refresh_asset_kind(session, asset)`.
Prints `APPLIED repaired=<n>`. A second `--apply` repairs 0 (idempotent).

Tests in `backend/tests/test_sg394_repair_food_kind.py`, on a scratch database built by the app's own models under `output/SG-394-scratch/` (or pytest's `tmp_path`, which the preflight routes there):
- **R1** fixture: 7 items — 2 `dairy` + 1 `meat` with no accepted classification and only a proposed `asset_type` row (repaired); 1 `dairy` with an accepted classification (not selected: `source_assertion_id` set); 1 `meat` with an **accepted** `asset_type` assertion (skipped, owner-confirmed); 1 `beverage`; 1 `food_beverages`. Dry run prints `selected=3 skipped_owner_confirmed=1` and the database checksum (every table's rows) is unchanged.
- **R2** `--apply`: the 3 items read `asset_type="food_beverages"`, `asset_kind` `kind="food_beverages" module="pantry" source_assertion_id=NULL`; each has exactly one non-superseded `asset_type` assertion (`source_type="repair:d65"`, `proposed`) and its old proposed row is `superseded`; exactly 3 audit events with actor `repair-d65`; **every other row of `asset`, `assertion`, `asset_kind` is byte-identical** (checksum over all columns of the rows not belonging to the 3 items, before and after). No `classification` assertion is added anywhere.
- **R3** second `--apply` → `repaired=0`, checksums of all three tables unchanged.
- **R4** `--db` refusals: `/data/db/storagegenie.db` and `data/x.db` exit 2 before opening (copy the backfill's refusal test shape).
- **R5** a forced failure mid-run (monkeypatch `refresh_asset_kind` to raise on the second item) → exit non-zero, the database unchanged (checksum).

Commit `SG-394 G4: …`. Log `docs/worklogs/SG-394_repair_pass.log` (both test files, PASS twice).

## G5 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`), log `docs/worklogs/SG-394_gate.log` — **failure list and summary lines only**. Expected **879 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-392's gate`). `ruff check` on every changed product file, the script and the new tests.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1 (a)–(d) searches quoted, every hit classified; differences from my expectations named; the old-test list with each fixture's `category_proposed` (or *none*).
- **A3** — FAIL log: T1 and T2 fail on an assertion before G3; T3–T7's pre-change state named.
- **A4** — `git diff -U0 backend/app` quoted: only the helper and its calls at the G1(a) writes in `candidates.py`; nothing else under `backend/app`.
- **A5** — G2 and G4 tests PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — The script was run only on scratch databases; its dry-run output quoted for R1; no live database, stored file or container touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-394-scratch`) **after** G5's gate (pytest would recreate it), the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like an unclassified hit, T1 passing before G3, a non-food item rewritten, the sub-kind missing from `ai_items`, a repaired row with `source_type="user"`, a changed non-target row, a second run repairing more than 0, an old test's expectation changed outside the G1(d) shape. Say which you checked.
- **A8** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/services/candidates.py` (the helper and the G1(a) writes only); `backend/scripts/repair_food_kind.py`; `backend/tests/test_sg394_food_kind.py`; `backend/tests/test_sg394_repair_food_kind.py`; an old test's expectation **only** in the G1(d) shape; `docs/worklogs/SG-394*`; `output/SG-394-scratch/`.
- **Nothing else:** no other product, config, prompt, schema, migration, dependency or frontend byte. No live database, stored file, container, image or host change. No deploy (SG-395 serves it). The live repair is SG-396, the owner's — never run the script's production command.
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `python backend/scripts/repair_food_kind.py` against scratch databases only, `rm -rf output/SG-394-scratch` (exactly that path), `git add`/`git commit` by exact path, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** G3 is committed before G4 starts, so a stop leaves F1 whole and the script becomes its own slice. **No optional goal.** Expected ≈950 s (`UNVERIFIED — my estimate`: SG-392 518 s for 16 one-line edits and ~8 tests; this is one helper, a ~150-line script copied from a template, ~14 tests and some old-test expectations; gate ≈120 s).  Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-394_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈950 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-394`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-394 | Report: docs/worklogs/SG-394_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
