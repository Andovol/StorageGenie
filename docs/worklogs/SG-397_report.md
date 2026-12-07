# SG-397 — W-a3a: expiry, reminders and planning never show a clothing item — report

First line (PB-4): slice `SG-397`, model `opencode-go/muse-spark-1.3-contributor`, effort `xhigh` (from `DISPATCH_MODEL`/`DISPATCH_EFFORT`), workdir `/home/andrei/StorageGenie`, remote `git@github.com:Andovol/StorageGenie.git`, BASE REF `origin/automation`, resolved commit `47a55eb6987202b1e4f3da20e4d72e38241888b3`, WORK_HEAD (G3) `c0623cf89f00cfc8686d3e175d9b9cff54c5f18e` (report commit quoted in publish notes below).

Contract version as received: **I received none** (no contract folder read; denial not attempted). Packet contract `0.74.0`.

Engine elapsed vs ≈700s (`UNVERIFIED — my estimate`): **≈415 s total** (1538→1953), well under budget `RUN_BUDGET_S 2100 s`; stop-at-1100 s rule never triggered. Phases (from `date +%s` stamps):
- G0 preflight: `1796671538`→`1796671539` = **1 s** (health 200 start, HEAD==origin).
- G1 enumerate: start `1796671546` (searches), sites file written before `1796671618` ≈ **≈70 s**.
- G2 tests-first: `1796671614`→`1796671704` (commit `a3f62afb`) ≈ **≈90 s** (includes two FAIL runs `1796671667`, `1796671694`→`1796671697`).
- G3 change: `1796671704`→`1796671776` (commit `c0623cf8`) ≈ **≈72 s** (PASS twice `1796671761`→`1796671767`, ruff `1796671769`).
- G4 gate: `1796671790`→`1796671926` = **136 s** (≈130 s expected), health end `1796671939`, scratch removal `1796671952`→`1796671953`.
- Report/publish: `1796671948`→close.

## A1 — Preflight literal

Ran exactly (from repo root):
```
mkdir -p output/SG-397-scratch/pytest output/SG-397-scratch/db
export TMPDIR="$PWD/output/SG-397-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-397-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-397-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-397-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```
plus `date +%s` before/after. Observed:
- `1796671538`, `200`, `47a55eb6987202b1e4f3da20e4d72e38241888b3`, `47a55eb6987202b1e4f3da20e4d72e38241888b3`, `1796671539`.
- Health 200 at start and end (`1796671939` → `200`). Only use of port 8003.
- `HEAD == origin/automation` at G0; `git status --short` clean.
- `DISPATCH_MODEL=opencode-go/muse-spark-1.3-contributor DISPATCH_EFFORT=xhigh`.

## A2 — G1 searches quoted, every hit classified, differences, old-test list

Searches (repo root, quoted literally):
```
rg -n 'query\(Asset|query\(Reminder|Reminder\(|select\(Asset' backend/app --glob '!**/__pycache__/**'
```
```
rg -n 'def compute_status|def build_catalog|def list_reminders|Reminder\(' backend/app --glob '!**/__pycache__/**'
```
```
rg -n '"(top|jacket|bottom|one-piece|shoes|accessory)"' backend/tests
```
Full inventory in `docs/worklogs/SG-397_sites.md`. Summary:
- **Sites (filtered in G3):** S1 `expiry_engine.compute_status:238` (`:257`), S2 `opened_countdown.compute_opened_countdown:75` (`:86`, via `plugins.py:103-127`, defensive), S3 `reminders.list_reminders:68` (`:82` join), S4 `reminders/service.record_due:41` (via S1 `:51` + `Reminder(:69`), S5 `planning/service.build_catalog:104` (`:113`).
- **Already narrowed:** `plugins.read_status`/`read_opened_countdown` (delegation), `reminders._asset_names`/`_serialize`, `expiry_engine._accepted_*`/`_fetch_*`, `opened_countdown._accepted_opened_date`, `planning._active_assertion`.
- **Other surfaces (W-a3b, untouched):** catalog list/facets/saved-searches (`assets.py`), exports, analytics, chat.
- Differences from expected four: opened-countdown lives at `opened_countdown.py:75-90` reached from `plugins.py:103-127` (not `:95-117`) and **does not leak today** (tracking-gate `:96-97`) so G3 covers it defensively; `record_due` is `reminders/service.py:41-83` covered via S1 (no separate Asset query to filter). No additional list/iterate function found.
- Old-test garment list: `rg … backend/tests` → **1 hit**: `test_backup_drill.py:300 asset_type="accessory"` (`a-synth-3`, `ARCHIVED`, unclassified, no expiry). **Verdict: none** — ARCHIVED/unclassified never reads through S1–S5, so no old-test expectation changed. Any other old-test failure would be a defect (none occurred).

## A3 — FAIL log

`docs/worklogs/SG-397_fail.log`: `4 failed, 2 passed` before G3 (with `PYTHONPATH=$PWD/backend` from root; bare `python -m pytest backend/tests/…` without it is an import error, not a FAIL — reran correctly):
- `test_m1_expiry_status_hides_clothing` FAIL on `g2 not in got` (accepted food classification, module clothing shows today).
- `test_m2_record_due_creates_nothing_for_clothing` FAIL on `g2 not in created_ids`.
- `test_m2_reminder_list_hides_clothing` FAIL on `g2 not in got` (hand-inserted reminder listed today).
- `test_m3_planning_catalog_hides_clothing` FAIL on `g1 not in got` first (unclassified garment listed in planning today; `g2` would fail next).
- `test_m1_opened_countdown_hides_clothing` PASS (defensive: non-tracking fixtures absent today), `test_m4_module_null_reappears` PASS — as packet allowed (`M4 may pass`).

## A4 — `git diff -U0 backend/app` quoted: only the helper and its calls

```diff
diff --git a/backend/app/api/v1/reminders.py b/backend/app/api/v1/reminders.py
index 104a111d..49d1fe8e 100644
--- a/backend/app/api/v1/reminders.py
+++ b/backend/app/api/v1/reminders.py
@@ -19,0 +20 @@ from app.services import expiry_engine, lifecycle
+from app.services.asset_kind import exclude_module
@@ -82,3 +83,6 @@ def list_reminders(
-        db.query(Reminder)
-        .join(Asset, Asset.id == Reminder.asset_id)
-        .filter(Reminder.household_id == household_id, lifecycle.active_clause())
+        exclude_module(
+            db.query(Reminder)
+            .join(Asset, Asset.id == Reminder.asset_id)
+            .filter(Reminder.household_id == household_id, lifecycle.active_clause()),
+            Reminder.asset_id,
+        )
diff --git a/backend/app/services/asset_kind.py b/backend/app/services/asset_kind.py
index f8d4f280..00d31484 100644
--- a/backend/app/services/asset_kind.py
+++ b/backend/app/services/asset_kind.py
@@ -27,0 +28,20 @@ MODULE_FOR_KIND: dict[str, str] = {
+def exclude_module(query, asset_id_column, module: str = "clothing"):  # type: ignore[no-untyped-def]
+    """SG-397 W-a3a: keep items whose `asset_kind.module` is not `module`.
+
+    `NOT EXISTS (asset_kind row of this item with module = <module>)`, so an
+    item with no row is kept and `module IS NULL` is kept — never an
+    `outerjoin` with `module != <module>` alone, which drops NULL and missing
+    rows (SQL `NULL != x` is unknown).
+    """
+    from sqlalchemy import select
+
+    from app.models.asset_kind import AssetKind
+
+    subq = (
+        select(AssetKind.asset_id)
+        .where(AssetKind.asset_id == asset_id_column, AssetKind.module == module)
+        .exists()
+    )
+    return query.filter(~subq)
+
+
diff --git a/backend/app/services/expiry_engine.py b/backend/app/services/expiry_engine.py
index cdf1fe54..de738529 100644
--- a/backend/app/services/expiry_engine.py
+++ b/backend/app/services/expiry_engine.py
@@ -42,0 +43 @@ from app.services import lifecycle
+from app.services.asset_kind import exclude_module
@@ -257,2 +258,6 @@ def compute_status(
-        db.query(Asset)
-        .filter(Asset.household_id == household_id, lifecycle.active_clause())
+        exclude_module(
+            db.query(Asset).filter(
+                Asset.household_id == household_id, lifecycle.active_clause()
+            ),
+            Asset.id,
+        )
diff --git a/backend/app/services/opened_countdown.py b/backend/app/services/opened_countdown.py
index 8f83fed2..343392a7 100644
--- a/backend/app/services/opened_countdown.py
+++ b/backend/app/services/opened_countdown.py
@@ -34,0 +35 @@ from app.services import lifecycle
+from app.services.asset_kind import exclude_module
@@ -86,2 +87,6 @@ def compute_opened_countdown(
-        db.query(Asset)
-        .filter(Asset.household_id == household_id, lifecycle.active_clause())
+        exclude_module(
+            db.query(Asset).filter(
+                Asset.household_id == household_id, lifecycle.active_clause()
+            ),
+            Asset.id,
+        )
diff --git a/backend/app/services/planning/service.py b/backend/app/services/planning/service.py
index 2b162cd7..e75b1e04 100644
--- a/backend/app/services/planning/service.py
+++ b/backend/app/services/planning/service.py
@@ -39,0 +40 @@ from app.services import lifecycle
+from app.services.asset_kind import exclude_module
@@ -113,2 +114,6 @@ def build_catalog(db: Session, household_id: str) -> list[dict[str, Any]]:  # no
-        db.query(Asset)
-        .filter(Asset.household_id == household_id, lifecycle.active_clause())
+        exclude_module(
+            db.query(Asset).filter(
+                Asset.household_id == household_id, lifecycle.active_clause()
+            ),
+            Asset.id,
+        )
```
`record_due` needs no direct edit: it reads `compute_status` rows (S1), so S1's filter covers creation; its existing-set query is idempotence, not admission. No change to `MODULE_FOR_KIND`, `refresh_asset_kind`, `effective_kind.py`, catalog/facets/saved-searches, exports, analytics, chat, API shapes, frontend, migrations. Commits: `SG-397 G2: … (a3f62afb)`, `SG-397 G3: … (c0623cf8)`.

## A5 — PASS twice; gate exact counts; lint

`docs/worklogs/SG-397_pass.log`: **6 passed twice** (`RUN1_EXIT:0`, `RUN2_EXIT:0`).
`docs/worklogs/SG-397_gate.log` (`cd backend && python -m pytest -q -m "not requires_native_libs"`): **902 passed, 2 deselected, 0 failed** in 128.85 s — i.e. 896 + 6 new, matching `UNVERIFIED — SG-394's gate` (896 + new tests). Failure list empty.
`ruff check` on all five product files + new test: **All checks passed**.

## A6 — No live DB / no key / scratch removed

DATABASE none: every test/command ran on scratch (`TMPDIR/PYTEST_ADDOPTS/DATABASE_URL/STORAGE_ROOT` under `output/SG-397-scratch/`); never `/tmp`; never `find /data`. No live DB or stored file touched; no key or `.env` read/printed; no spend. Scratch removed by exact path after gate:
```
ls output/SG-397-scratch/ → db, pytest, …
rm -rf output/SG-397-scratch && echo "REMOVED output/SG-397-scratch"
ls output/ → SG-324-scratch, dispatch
```
`output/` itself and `output/dispatch` never touched. `git status --short` clean except intentional untracked logs (then committed).

## A7 — PB-3 vacuity

Checked: (1) a failure would not look like an unclassified hit — g1 is absent from expiry/reminders even today (skipped), so M1/M2 assert through g2 (classified+hand-module) and M3 asserts through both (planning lists unclassified today); (2) M1 passing before G3 would mean the status read ignored classification — it did not (FAIL observed); (3) medicine (module NULL) and no-row (missing) items stay present in all three surfaces after G3 (asserted); (4) filter is `NOT EXISTS (module='clothing')` on the table, not on the kind word — proven by g2 (kind `food_beverages`, module `clothing` hidden) and M4 (kind word `top`→`unknown`, module `clothing`→NULL reappears); (5) no out-of-scope surface changed (diff above only).

## A8 — Push

Publish commands and hashes are in the session log below; `HEAD == origin/automation` quoted there.

Commits: G2 `a3f62afb`, G3 `c0623cf8`, report (see publish).

Verification: PASS
