# SG-401 report — W-a3b2: analytics leaves clothing out of expiry-tracker stats; opened-countdown test can fail

SG-401 · model `opencode-go/muse-spark-1.3-contributor` · effort `xhigh` (from `DISPATCH_MODEL` / `DISPATCH_EFFORT`) · working directory `/home/andrei/StorageGenie` · remote `origin` (`git@github.com:Andovol/StorageGenie`) · BASE ref `origin/automation` resolved at G0 to `539f2deebe9c3d6c49ce664d52e2fdd3b709cc3d` · WORK_HEAD: the report commit created below.

Contract version as received: none (no contract version line was received; the lane denies reading the contract folder and no read was attempted).

Engine elapsed 366 s against ≈600 s expected. Phase seconds from the quoted stamps: G0 29 s (`1796674492`→`1796674521`), G1 127 s (`1796674521`→`1796674648`), G2 ≈50 s (`1796674648`→`1796674701`, FAIL runs plus commit), G3 ≈16 s (PASS-twice runs `1796674701`→`1796674709` plus commit), G4 141 s (`1796674717`→`1796674858`, gate 128 s plus ruff/health).

## A1 — Preflight (literal)

```
mkdir -p output/SG-401-scratch/pytest output/SG-401-scratch/db
export TMPDIR="$PWD/output/SG-401-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-401-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-401-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-401-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Output: `200`, then `539f2deebe9c3d6c49ce664d52e2fdd3b709cc3d` twice (HEAD == origin/automation), then `date +%s` → `1796674492`. Health `200` at start; health `200` at end (`1796674858`, after the gate). Quarter stamps quoted through the report: `1796674492` (G0) · `1796674521` (G1) · `1796674648`/`1796674651` (G2 FAIL runs) · `1796674701`/`1796674709` (G3 PASS-twice) · `1796674717`/`1796674852` (G4 gate) · `1796674858` (end health).

## A2 — G1 classification and readers

Full classification in `docs/worklogs/SG-401_sites.md`. Outcome: expiry-tracker stats (every `category.<id>`, `uncategorized`, every expiry bucket, `expired untouched`) filtered in G3; catalog-wide stats (`assets.total`, `assets.active`, `assets.by_status`) unchanged; neither: adherence suggestions, adherence review tasks — plus two named extras beyond the expectation, both not item counts at all: the `categories.taxonomy` descriptor list and the `household_id`/`as_of_date`/`generated_at` metadata. No other difference from the expected classification.

Reader search (repo root):

```
rg -n 'compute_stats|assets\.active|uncategorized|expired_untouched' backend/app frontend/src --glob '!**/__pycache__/**' --glob '!**/node_modules/**'
```

Every hit classified (detail in the sites file): `service.py` (definition + `:552` insight caller), `api/v1/analytics.py:35` (pass-through route), `api/types.ts` (types), `AnalyticsPage.tsx:82,103,109` (separate sections, no arithmetic), `ExpiryPage.tsx:313` (renders `uncategorized` only), `PantryPage.tsx:317` (`unsortedCount`, no arithmetic), `invalidateAssetViews.ts:14` (comment), `google_taxonomy.py` / `candidates.py` (different `uncategorized`, unrelated), `*.test.tsx` (mocks). The insight prompt (`analytics-insights-v1.md`, read whole, 56 lines) reasons one sentence per cited stat id and never sums or compares stats.

**Sum-equality answer: no reader assumes `assets.active` equals the category counts plus `uncategorized`.** Once a garment exists the equality breaks by design (garment in `assets.active`, in no category and not in `uncategorized`) — a finding to report, not a STOP.

Old-test search (repo root):

```
rg -n '"(top|jacket|bottom|one-piece|shoes|accessory)"' backend/tests
```

Hits: `test_backup_drill.py:300` (`accessory` on an ARCHIVED asset, never reads `compute_stats`/route), `test_sg397_module_filter.py:127-139` (g1/g2, never reads analytics), `test_sg399_module_param.py` (garment `top` ACTIVE, reads the asset-list route only). `test_analytics.py` / `test_sg111_lifecycle.py` / `test_sg272_flow.py` / `test_sg273_pantry.py` use `product`/default `asset_type`. **Old-test list: none** — no old test puts a garment-part `asset_type` on an ACTIVE item and reads `compute_stats` or the analytics route, so G3 moved no old test and changed no old expectation.

## A3 — FAIL log

`docs/worklogs/SG-401_fail.log` (failure list and summary only):

```
FAILED tests/test_sg401_analytics_module.py::test_n1_compute_stats_leaves_out_clothing
FAILED tests/test_sg401_analytics_module.py::test_n2_analytics_route_matches_compute_stats
FAILED tests/test_sg401_analytics_module.py::test_n3_filter_reads_the_table_not_the_kind_word
3 failed, 2 warnings in 2.23s
```

First failing assertion per test, all on a garment assertion (no import error): N1 `counts["food_beverages"] == 1` → `assert 2 == 1` (food + g2); N2 route stat `category.food_beverages == 1` → `assert 2 == 1`; N3 `uncategorized == 1` → `assert 2 == 1` (no-row + g1). (b) passes on current code (`6 passed` for the file); its proof is the control beside the garment in `test_m1_opened_countdown_hides_clothing` (`backend/tests/test_sg397_module_filter.py:220-221`):

```python
    assert c1.id in got
    assert g3.id not in got, "SG-397: clothing never shows on opened countdown (W-a3)"
```

## A4 — Product diff (quoted)

Working tree `git diff -U0 backend/app` is empty (change committed); the change versus BASE, `git diff -U0 539f2dee HEAD -- backend/app`, is only `backend/app/services/analytics/service.py`, only inside `compute_stats` (plus its one import):

```diff
@@ -48,0 +49 @@ from app.services import lifecycle
+from app.services.asset_kind import exclude_module
@@ -255,0 +262,11 @@
+    kept_ids = {
+        row[0]
+        for row in exclude_module(
+            db.query(Asset.id).filter(Asset.household_id == household_id), Asset.id
+        ).all()
+    }
+    tracked = [asset for asset in active if asset.id in kept_ids]
@@ -258 +275 @@
-        db, active, [entry["id"] for entry in taxonomy], as_of
+        db, tracked, [entry["id"] for entry in taxonomy], as_of
```

plus the `source`-text suffix (`clothing items (asset_kind.module = 'clothing') are left out`) on the category, `uncategorized`, expiry-bucket and `expired untouched` stats, and the docstring note. No change to `_aggregate_assets`, `_fetch_active_assertion_maps` (W15 untouched), `exclude_module`, `only_module`, `MODULE_FOR_KIND`, any other analytics function, stat ids/labels, API shape, frontend, migration, or config.

## A5 — PASS twice, gate, lint

`docs/worklogs/SG-401_pass.log`: `9 passed` twice in a row (`test_sg401_analytics_module.py` 3 + `test_sg397_module_filter.py` 6). Gate `docs/worklogs/SG-401_gate.log` (failure list + summary only): `910 passed, 2 deselected` in 128.49 s, no FAILED/ERROR lines — exactly 907 + the 3 new tests, 0 failed. `ruff check` on the changed product file and both test files: `All checks passed!`.

## A6 — Containment

No live database or stored file touched: every test ran on scratch files under `output/SG-401-scratch/` (the `sg401_db`/`sg397_db` `get_db`-override fixtures); `/data` was never listed or read; no key read or printed; no `.env` opened; no provider call (insight path not exercised; analytics tests are offline). Scratch removed by exactly the authorized path — `rm -rf output/SG-401-scratch`, after which `ls output/` showed only the pre-existing `SG-324-scratch` and `dispatch` (both untouched). Health `200` at start and end is the only use of port 8003.

## A7 — PB-3 vacuity (each failure mode and the assertion that catches it)

- Garment counted in a category: `test_n1…:159` `counts["food_beverages"] == 1` (g2 classified food yet excluded); route twin `test_n2…:202`.
- Garment counted in `uncategorized`: `test_n1…:163` (`== 1`, no-row only) and `test_n3…:215` (`before == 1`, g1 excluded).
- Garment counted in an expiry bucket: `test_n1…:167-174` (exact dict `safe==1, unknown==2, rest 0`; `sum == 3`).
- Medicine or no-row item dropped: `test_n1…:160` (`medicine_pharma == 1`), `test_n1…:161` (`sum(counts) == 2`), `test_n1…:163` (no-row in `uncategorized`), `test_n1…:167-174` (`unknown == 2`, medicine + no-row).
- `assets.active` or `by_status` narrowed: `test_n1…:177-179` (`total == 5`, `active == 5`, `by_status == {"ACTIVE": 5}`).
- Filter on the kind word instead of the table: `test_n3…:219,221` (after `update_asset` sets `asset_type="unknown"`, module becomes NULL and `uncategorized` grows by exactly one).
- Changed batch reader (W15): no catching test assertion needed — caught structurally by A4 (diff shows `_fetch_active_assertion_maps` untouched) plus `test_n1…:167-174` pinning exact bucket contents.
- Countdown test with no present row: `test_sg397…:220` `assert c1.id in got` (control present beside `test_sg397…:221` g3 absent — the test fails if the filter goes).

No check lacks a catching assertion; nothing is reported as unproven.

## A8 — Revisions

G0 `git rev-parse HEAD origin/automation` → `539f2deebe9c3d6c49ce664d52e2fdd3b709cc3d` twice (HEAD == BASE at start). Commits: `9bb23830` (G2 tests), `30a98146` (G3 change); the report commit follows (its hash lives in the receipt note, not here).

Verification: PASS
