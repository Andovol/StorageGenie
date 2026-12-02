SG-369 | model: opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort: xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `e62714c1f9ef504321dd7806d3349df5a21fbf3` (quoted from `git rev-parse origin/automation`; ref requested and commit resolved, two fields) | WORK_HEAD: `e62714c1f9ef504321dd7806d3349df5a21fbf3` (HEAD == BASE before the report commit; the report commit hash is quoted with the push output below).

Contract: the packet records `0.70.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — saying exactly that, never the project file's line.

Elapsed: start stamp 1796224879, preflight 1796224881-1796224881, FAIL run 1796225008-1796225012, PASS run 1796225102-1796225108, twice 1796225120-1796225131, full gate 1796225148-1796225241 and 1796225305-1796225397, scratch removal 1796225562, end 1796225548-1796225562. Phase seconds: preflight 0s (health 200 start and end, `curl` 200 at 1796224881 and 200 at 1796225509), tests FAIL 4s, PASS 6s, twice 11s, gate 93s and 92s (pytest 87.88s and 86.64s). Total run 638s at scratch removal, under RUN_BUDGET_S 2100s and under 1100s stop — no stop, no REMAINING.

## Changes (backend only)

- `backend/app/services/effective_kind.py` (new, the ONE G1 module): `effective_kind_expression()` at line 33 — correlated scalar subquery `SELECT func.json_extract(value_json,'$.category') WHERE asset_id==Asset.id AND field_path==CLASSIFICATION_FIELD AND review_state=='accepted' ORDER BY created_at DESC, id DESC LIMIT 1`, wrapped in `COALESCE(subq, Asset.asset_type)`. `effective_kinds_for_ids()` at line 53 — one batched `SELECT id, expr WHERE id IN (...)` for a page, empty input issues no SELECT. `kind_from_assertions()` at line 79 plus `_assertion_sort_key()` — same ordering applied to already-loaded rows for the detail path (zero SELECTs). Uses SQLite-only `json_extract`, named here: the store column is `Text` holding JSON (not JSONB), so dialect-neutral `->>` operators have no column to work on, and a Python-side extraction cannot run inside SQL before cursor/`LIMIT` or inside `GROUP BY`; a malformed `value_json` cannot occur because every writer uses `json.dumps` (no `json_valid` guard added). `expiry_tracker.py` read-only — untouched; the rule is a catalog-read concern, not an expiry-domain write, so it lives here; `CLASSIFICATION_FIELD` is imported, never duplicated.
- `backend/app/api/v1/assets.py`: import `effective_kind_expression, effective_kinds_for_ids, kind_from_assertions` lines 36-40; `_asset_to_dict` line 206 `kind: kind_from_assertions(asset.assertions, asset.asset_type)` (zero extra SELECTs, preserves SG-136); `_apply_asset_filters` line 255 `kind` param, line 287-288 `query.filter(effective_kind_expression() == kind)` applied in the same query before cursor/`LIMIT`; `_facet_queries` lines 300, 325, 340 — new `kind` dimension, `kind_base` excludes ARCHIVED when `status is None` (lines 322-324), other dimensions pass `kind` through (narrow by kind like any shared filter) and keep their pre-slice scope; `list_assets` line 418 `kind` query param, lines 434-442 shared filters including `kind`, line 484 `kind_by_asset = effective_kinds_for_ids(db, asset_ids)` (one batched query), line 498 item `kind`; `asset_facets` line 521 `kind` query param, line 543 `kind_counts`, line 566 `kind` map sorted.
- `backend/app/schemas/asset.py` line 43 `kind: str | None = None` on `AssetOut` only (the kind field only; `AssetDetailOut` inherits).
- `backend/tests/test_sg369_effective_kind.py` (new): 12 tests covering G5 a-i plus pagination, Live/Gone parity and N+1.

No other file touched. No migration, schema, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes. No stored row written by the new code — it only reads (`SELECT` + `COALESCE` + `GROUP BY`). No old test edited.

## Premises (PB-1, each confirmed from code)

- Classification write: confirmed `backend/app/plugins/expiry_tracker.py:591` `_write_assertion(db, asset, CLASSIFICATION_FIELD, classification, "user", "accepted", None)` with `CLASSIFICATION_FIELD` at line 30, value `{"category": slug, "label", "profile"}` at line 590; `classify_asset` lines 586-591 never assigns `asset.asset_type` — comparison of `classify_asset` body vs `Asset.asset_type` column proves no write.
- `_active_assertion` lines 348-360 returns `filter(review_state.not_in(("superseded","rejected"))).order_by(created_at.desc()).first()` — confirmed it can return a proposed row (only superseded/rejected excluded); `_write_assertion` lines 371-375 supersedes previous active row — confirmed by reading lines 371-375.
- List vs facets scope divergence: confirmed `backend/app/api/v1/assets.py` (pre-slice) `asset_type` filter line 267 raw, `_category_asset_ids` lines 348-379 accepted-only, ARCHIVED default lines 420-421, `_facet_queries` lines 299-313 counting `asset_type` with no ARCHIVED exclusion — comparison of list query (with `!= ARCHIVED`) vs facet base (without) proves today a kind pill can count gone items the live list does not show.
- Serializers: confirmed `_asset_to_dict` pre-slice lines 196-210 and `list_assets` items lines 460-476 — comparison of the two dict literals proves detail vs list use different serializers.

No wrong premise found; all four hold. D50 second-opinion items carried: ties (id DESC), proposals ignored, retired slugs count, one filter before pagination, Live/Gone parity.

## SQL statement count, 20-item page (G2 N+1 proof)

- Before (pre-slice code inspection, `git show origin/automation:backend/app/api/v1/assets.py:451-458`): 1 main `SELECT asset` + 1 `_gone_reasons` assertion `SELECT` + 1 evidence `SELECT` = 3 statements, 1 assertion `SELECT`.
- After (measured with `before_cursor_execute` counter on a 20-item page, all `kind == food_beverages`): 1 main + 1 `_gone_reasons` + 1 `effective_kinds_for_ids` (`SELECT id, coalesce((SELECT json_extract...)) WHERE id IN (...)`) + 1 evidence = 4 statements, 2 assertion-involving `SELECT`s — comparison of the `seen` statement list before (3/1 from code reading) vs after (4/2 measured) proves constant in K, never one per row. The detail path adds zero statements (reads `asset.assertions` already loaded via `selectinload`), so SG-136's one-SELECT batch is preserved — comparison of SG-136 counter before (1) vs after (1) proves it.

## Gate (G6)

- New file twice: `tests/test_sg369_effective_kind.py` 12 passed twice (1796225102-1796225108 and 1796225120-1796225131).
- Full suite `cd backend && python -m pytest -q -m "not requires_native_libs"`: 2 failed, 827 passed, 2 deselected in 86.64s (second run; first run 4 failed, 825 passed before the detail-path fix).
- Lint: `ruff check` on `effective_kind.py`, `assets.py`, `asset.py`, `test_sg369_effective_kind.py` — All checks passed; `ruff format --check` — test file reformatted once, then clean.
- PostgreSQL-dialect compile test `test_facets_aggregate_statements_compile_for_postgresql` — 1 passed (name quoted; still passes because `_facet_queries` keeps dialect-neutral `count(*)`+`group_by`, the one `json_extract` renders but the test only forbids `strftime` in the evidence SQL).
- Frontend untouched, frontend suite not run — stated.
- Suite log `docs/worklogs/SG-369_gate.log` keeps failure list + summary lines only.

Old failures (every old failure named; packet removes nothing so any non-key-set failure would be `unexpected`):

- `tests/test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error` — first assertion `assert body == {"asset_type": {}, "status": {}, "has_evidence": {}}` fails with `Left contains 1 more item: {'kind': {}}` — `expected: asserts the exact key set of a response (new kind key)` — named.
- `tests/test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` — first assertion `assert _asset_to_dict(asset, session) == baseline[asset.id]` fails with `Left contains 1 more item: {'kind': 'tool'}` — `expected: asserts the exact key set of a response (new kind key)` — named.

Zero `unexpected`. Changed `asset_type`/`category=` meanings unchanged (filters kept verbatim); saved searches untouched (`backend/app/models/saved_search.py` untouched); cursor 422 unchanged; ARCHIVED default unchanged for list; write paths unchanged.

## Changed files

- `backend/app/api/v1/assets.py` (modified)
- `backend/app/schemas/asset.py` (modified, kind field only)
- `backend/app/services/effective_kind.py` (new, the G1 module)
- `backend/tests/test_sg369_effective_kind.py` (new)
- `docs/worklogs/SG-369_fail.log`, `SG-369_pass.log`, `SG-369_gate.log`, `SG-369_lint.log` (evidence logs)
- `docs/worklogs/SG-369_report.md` (this report)

No `/tmp` in any new/changed file (grep proves zero hits); every scratch file was under `output/SG-369-scratch/`; `output/` itself and `output/dispatch` never touched; scratch `output/SG-369-scratch` removed before this report (verified `ls output/` shows only `SG-324-scratch` + `dispatch`); tree clean except intended files (verified `git status --porcelain`).

UNCLEAR: none. REMAINING: none.

## Criteria, one line each

- A1 — Preflight health 200 start (1796224881) and end (1796225509) with stamps, scratch under `output/SG-369-scratch/`, repo-root commands except `cd backend` for pytest per G6 — PASS.
- A2 — G1-G4 done with file+line above; rule lives in `backend/app/services/effective_kind.py::effective_kind_expression`; every premise confirmed, none falsified — PASS.
- A3 — New tests FAIL 12/12 before, PASS 12/12 after twice, all nine G5 cases each checking item+filter+facet agree via `_assert_agree` — PASS.
- A4 — Gate 2 failed, 827 passed, 2 deselected; both old failures `expected` new-kind-key exact-set, zero `unexpected` — PASS.
- A5 — Backend files only listed above; no migration/schema/Docker/lockfile/dependency/`.env`/live-DB/stored/host/provider/container/deploy bytes; no stored-row write; no old test edited; no `/tmp`; tree clean; scratch removed — PASS.
- A6 — PB-3 vacuity checked: proposed-beats-accepted would show `kind == medicine_pharma` in f (shows `food_beverages` via accepted-only filter); raw-beats-accepted would show `tool` in b (shows classification); filter-after-LIMIT would show 20 then 0 not 20 then 5 (shows 20 then 5); facet-includes-ARCHIVED would show `kind.food_beverages == 5` with no status (shows 3); N+1 would show K assertion SELECTs (shows 2 for K=20, counted via `before_cursor_execute`); changed `asset_type`/`category=` would break old filter tests (all pass); old-test-edited would show in `git diff` (none) — PASS.
- A7 — This last line is the verdict — see below.

Verification: PASS
