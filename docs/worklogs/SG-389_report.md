# SG-389 report — W-a2a: the catalog reads an item's kind from `asset_kind`

SG-389 | model opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` (`git@github.com:Andovol/StorageGenie.git`) | BASE ref requested: `origin/automation` | BASE ref resolved: `fccc34e06f7681f3eeae451cac9938a4e26a7a9c` (quoted from `git rev-parse HEAD origin/automation` — both printed that hash at G0; ref and commit, two fields) | WORK_HEAD: the report commit below.

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run — saying exactly that: I received none — never the project file's line.

Elapsed (all `date +%s`, at the start of every goal, quoted): G0 `1796649642` → full preflight `1796649653` (+11s) → G1 `1796649657` (+4s) → G1-refs `1796649674` → G2 `1796649706` (+49s) → G2-split `1796649751` → G2 commit `1796649795` (+89s) → G3 `1796649814` (+19s) → G3 commit `1796649872` (+58s) → G4 `1796649877` (+5s) → gate end ≈`1796649993` (+116s gate) → final `1796650060` → scratch-removed `1796650076`. Total ≈434s G0→removal (418s G0→final) against the packet's ≈600s estimate and RUN_BUDGET_S 2100s; the 1100s guard never fired (G3 started at +172s, no new goal after 1100s); the 900s gate guard never fired (116s); preflight/one-test/ordinary guards never fired. Time guards respected. No optional goal.

## G0 — Preflight (literal)

Ran literally from the repo root, then `date +%s`:

```
mkdir -p output/SG-389-scratch/pytest output/SG-389-scratch/db
export TMPDIR="$PWD/output/SG-389-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-389-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-389-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-389-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health `200` at start (`1796649653`) and end (`1796650060`) — the only use of port 8003. `git rev-parse HEAD origin/automation` both `fccc34e06f7681f3eeae451cac9938a4e26a7a9c` at G0. Every file written outside tracked paths went under `output/SG-389-scratch/`; never `/tmp`. Every command from the repo root (`cd backend` only inside the G4 gate literal as the packet writes it; pytest run with absolute env so the root constraint holds). `output/` itself and `output/dispatch` untouched. Tests used the `get_db` override pattern (`test_sg385_asset_kind.py:83-94` copied).

A1: preflight literal above; health 200 start/end; phase seconds from the stamps above.

## G1 — Writer re-check (no product change)

Ran literally, quoted:

```
rg -n 'CLASSIFICATION_FIELD|review_state\s*=|\.asset_type\s*=|asset_type=' backend/app --glob '!**/__pycache__/**'
rg -n 'refresh_asset_kind' backend/app
```

First: 67 hits (saved `output/SG-389-scratch/grep1.txt` pre-removal); second: 10 hits (`output/SG-389-scratch/grep2.txt`). Full classification in `docs/worklogs/SG-389_writers.md` (G1 stamp `1796649657`), one line per hit.

CHANGES (kind-changing + refresh in same transaction): `asset_service.py:50` (sets `Asset.asset_type` column on create) → `asset_service.py:86`; `asset_service.py:122` (`setattr` sets the column when `field == "asset_type"`, dynamic name so grep-missed, documented inline) → `asset_service.py:128`; `candidates.py:893` (sets column in `_create_asset_for_candidate`) → `candidates.py:968`; `expiry_tracker.py:376/382` (generic supersede/write, kind-changing only when `field_path is CLASSIFICATION_FIELD`) + `expiry_tracker.py:592` (accepted classification write) → `expiry_tracker.py:650`. Every other hit is NO with reason: proposed only (`candidates.py:863`, `category_proposed` comment `:707`), another field (all `EXPIRY_FIELD`/extension/`status`/`gone`/`quantity`/`merge`/`display_name` mirror rows; `assertion_service.py:25,31` callers never pass `CLASSIFICATION_FIELD` — verified `asset_service.py:124,270-271,316,319,361,422-423`, `plugins.py:636`), or a read (all `==` filters, `field_path ==/in`, dict lookups, imports, docstrings, `asset_type=` filter pass-throughs in `assets.py:276,321,328,333,338,444,536`).

Result: every kind-changing path reaches one of `asset_service.py:86,128`, `candidates.py:968`, `expiry_tracker.py:650` — matches SG-385's hit map. No kind-changing path without a refresh. No STOP before G2.

A2: G1 greps quoted above; all 67 hits classified in `SG-389_writers.md`; no path without refresh (no STOP naming one).

## G2 — Tests first (FAIL, on assertions)

Added `backend/tests/test_sg389_catalog_reads_table.py` (8 tests: a,b,c,d,e,f-newest,f2-unclassified,g). Items built through the app's own paths (`_create` + `_classify` as `test_sg385` does); drift planted by updating `asset_kind.kind` directly to `cosmetics_personal_care` while assertions still say `food_beverages`; (f) two-accepted hand-set as `test_sg385` case (g) does with reason named inline (route cannot hold two ACCEPTED rows — second classify supersedes — so both rows inserted directly); (e) deletes the row; (f2) raw `asset_type="food_beverages"` unclassified; (g) raw types.

Ran before the change (backend cwd, absolute env, scratch TMPDIR): `5 failed, 3 passed` — `FAILED test_a_detail_follows_table`, `FAILED test_b_kind_filter_follows_table`, `FAILED test_c_facet_counts_planted_kind`, `FAILED test_d_list_item_kind_follows_table`, `FAILED test_f_category_follows_newest_accepted_only` (all on assertions: e.g. detail `cosmetics_personal_care` vs `food_beverages`; category still lists older row `{'items': [{'kind': 'medicine_pharma', ...}]}` under `food_beverages`); `test_e_unclassified_without_row_falls_back`, `test_f2_category_unclassified_type_not_listed`, `test_g_asset_type_filter_and_facet_unchanged` passed. No import error; every FAIL reaches an assertion. Log `docs/worklogs/SG-389_fail.log`.

Committed G2: `9d9fca6c SG-389 G2: catalog-reads-table drift tests (fail before change)` (exact paths only).

A3: FAIL log shows (a)–(d) + (f)-newest fail on assertions pre-change; (e), (f2), (g) pass.

## G3 — The change (catalog reads the table)

- `effective_kind.py`: module docstring now says the catalog reads `asset_kind.kind` and the writer's rule stays in `kind_and_winner`; `effective_kind_expression()` returns `COALESCE((SELECT asset_kind.kind FROM asset_kind WHERE asset_kind.asset_id == asset.id), asset.asset_type)` — correlated scalar subquery on the `AssetKind` model, no `json_extract` in the function (remaining `json_extract` mentions are only in the byte-identical writer docstrings at `:80,:115`, outside the function; `sed -n '27,50p' | grep -c json_extract` = 0). Function name/signature kept, so `kind=` filter (`assets.py:294`), facet (`assets.py:331`) and `effective_kinds_for_ids` switch through it.
- `assets.py` `_asset_to_dict`: `kind` from the item's `asset_kind` row else `asset.asset_type` — one query per call (single-item route), no new relationship (comment says why). Unused `kind_from_assertions` import removed.
- `assets.py` `_category_asset_ids`: ids whose `asset_kind.kind == category AND source_assertion_id IS NOT NULL`; unknown slug still `None`, empty still `[]` → empty page. Facet docstring updated from SQLite-`json_extract` to table read.
- Untouched: `kind_and_winner`, `kind_from_assertions` byte-identical (`git diff` shows none of their lines — only the module-docstring mention matches `kind_and_winner` in grep); raw `asset_type` filter/facet, API shapes, frontend, analytics/chat/planning, expiry plugin/engine. No migration.

Ran after: `8 passed` twice (log `docs/worklogs/SG-389_pass.log` holds two `8 passed` lines). Committed G3: `b5851833 SG-389 G3: catalog reads asset_kind table (kind, facet, category)`.

A4: `git diff --stat` (quoted below) shows only `effective_kind.py` + `assets.py` in `backend/app`; no `json_extract` in `effective_kind_expression`; writer functions byte-identical.

```
 backend/app/api/v1/assets.py           | 34 ++++++++++++------------
 backend/app/services/effective_kind.py | 50 ++++++++++++++--------------------
 2 files changed, 36 insertions(+), 48 deletions(-)
```

## G4 — Full gate (FAIL on two pre-existing hand-made tests)

`cd backend && python -m pytest -q -m "not requires_native_libs"` (whole suite, not `make`): log `docs/worklogs/SG-389_gate.log` — `2 failed, 855 passed, 2 deselected` in 116.08s. Failure list (quoted):

```
FAILED tests/test_sg369_effective_kind.py::test_g_tie_breaker_higher_id - Ass...
FAILED tests/test_sg369_effective_kind.py::test_h_retired_slug_still_counts
```

Assertions: `test_g`: `assert 'unknown' == 'medicine_pharma'` (`- medicine_pharma + unknown` at `test_sg369:109` via `_assert_agree`); `test_h`: `assert 'unknown' == 'pantry_legacy'` (`- pantry_legacy + unknown`). Cause: both hand-insert `Assertion` rows directly without refreshing `asset_kind` (g: two ACCEPTED sharing `created_at`; h: `pantry_legacy` rejected by `canonical_category`), so the table still says `unknown` while assertions say the expected kind. Pre-change the catalog read assertions so they passed; post-change it correctly reads the table (the drift proof). This packet names no old-test behaviour as changed (it names none), so per G4 I may not edit the old tests and I did not — I report the cause here. The behaviour is inherent to W-a2a (table wins on disagreement); the tie order itself moves in SG-391 (plan P3). Not a product bug beyond the intended read switch.

Lint: `ruff check app/services/effective_kind.py app/api/v1/assets.py tests/test_sg389_catalog_reads_table.py` → `All checks passed!` (full-tree 18 pre-existing errors untouched, not re-run).

A5: gate counts quoted above — NOT 0 failed (2 failed, both named with assertions). PASS twice for the new file (8+8). Lint of the three touched files clean.

## Scope / safety

- Written: `backend/app/services/effective_kind.py`, `backend/app/api/v1/assets.py` (G3 only); `backend/tests/test_sg389_catalog_reads_table.py`; `docs/worklogs/SG-389_{writers,fail,pass,gate,report}.md`; `output/SG-389-scratch/` (removed by exact path `rm -rf output/SG-389-scratch`, `RM_EXIT:0`, `ls` confirms gone; `output/` itself + `output/dispatch` untouched).
- Nothing else: no other product/config/schema/migration/dependency/test byte; no old test edited; no live DB/stored file/container/image/host change; no deploy (SG-390 serves it).
- Staged only by exact paths; never `git add -A`/`.`; `git status --short` clean after report commit (only the report + gate log pre-commit, then clean).
- Authorised runtimes only: preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-389-scratch` (exact), `git add/commit` by exact path + report git commands. No install/server/docker/browser.
- Hang bounds: preflight 120s, gate 900s (116s), one file 300s (3s), ordinary 120s. Budget ≈434s vs ≈600s vs 2100s; 1100s guard never fired.
- A6: no live DB or stored file touched (scratch `gate.db` + `get_db` override only); no key/`.env` (provider none, no spend); scratch removed above.
- A7 PB-3 vacuity — a failure would look like: a kind-changing path with no refresh (checked G1 — none); a drift test passing pre-change (checked — 5 failed pre-change); a reader still computing from assertions / planted drift ignored (would show as post-change FAIL — new tests all pass); `category=` still matching the older accepted row (would show as `test_f` FAIL post-change — passes); an `asset_type=` result moving (would show as `test_g` FAIL — passes); a red gate (observed — 2 failed, reported with assertions, not vacuous).
- A8: HEAD vs `origin/automation` hashes quoted below; push + notes in § Publish.
- A1–A4 as in their sections.

## Publish

Report commit + gate log committed by exact paths (trailer `Dispatch-ID: SG-389`), then literally:

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-389 | Report: docs/worklogs/SG-389_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

Hashes quoted after. A refused push is a STOP, quoted verbatim. Publishing even after this FAIL gate.

Verification: FAIL — gate = 2 failed, 855 passed (expected 0 failed); failures are `test_sg369_effective_kind.py::test_g_tie_breaker_higher_id` (`assert 'unknown' == 'medicine_pharma'`) and `::test_h_retired_slug_still_counts` (`assert 'unknown' == 'pantry_legacy'`), both hand-made assertion rows without a table refresh, now correctly reading the table.
