# SG-394 report — D65: a food import writes the food kind; repair script (scratch only)

SG-394 | model=opencode-go/muse-spark-1.3-contributor effort=xhigh (from DISPATCH_MODEL/DISPATCH_EFFORT, PB-4) | workdir=/home/andrei/StorageGenie | remote=git@github.com:Andovol/StorageGenie.git | BASE ref=origin/automation resolved=9737d60ab6e02acf12ae13377ef5acde4ad92e2e | WORK-HEAD=bc4b9ec9a04a2f98d0a72fca3563ed3a2a1f30bd (last work commit; this report's own commit and the push note are in §Publish)
Contract host evidence: recorded `0.74.0` (AGENTS.md) — as received in this packet; the project file's line was never read and the contract folder was never touched (a denial there is expected, not a STOP).
Engine elapsed ≈640 s against ≈950 s expected (≈68%) and 2100 s budget; no STOP, no failure. Phase seconds from `date +%s` stamps: G0 1796659256 (preflight block) · G1 searches 1796659259→1796659311 (≈52 s) · G2 fail runs 1796659403→1796659412, fail log stamped 1796659438→1796659442 · G4 production-command check 1796659623, repair pass log 1796659652→1796659670 · G5 gate 1796659676→1796659811 (suite itself 127.5 s) · close (end health + scratch removal) 1796659838→1796659839.

## What was built

- F1: `build_candidate_from_extraction` and `_split_child_fields` (`backend/app/services/candidates.py`) write `food_beverages` as the candidate `asset_type` for a food-job item whose `category_proposed` is non-empty and resolves to no known category other than `food_beverages` — and whose own `asset_type` does not either — via `_CATEGORY_ALIASES`/`CATEGORIES` ignoring `active`. Provenance otherwise unchanged (`extraction`, same confidence/model/template/call id); the sub-kind stays on `ai_items`. Null kind still writes today's deterministic `"unknown"`. Commit path, `ai_items`, `category_proposed`, `effective_kind.py`, `asset_kind.py`, `expiry_tracker.py`, prompts, API shapes, frontend, migrations: all untouched.
- F4: `backend/scripts/repair_food_kind.py` (backfill shape: refusal, `--db`/`--apply`/--allow-live/`--print-production-command`, dry-run default, one-transaction apply) repairs `dairy`/`meat` items with no accepted classification and no accepted `asset_type` row, writing a `repair:d65` proposed assertion, `asset.asset_type="food_beverages"`, an `asset.kind_repair` audit (`repair-d65`), and `refresh_asset_kind`. Never calls `update_asset`/`upsert_assertion`. Proven on scratch file DBs only; the live repair is SG-396 (owner).

## A1 — Preflight literal

Ran exactly the packet block from the repo root (`mkdir`, `TMPDIR`/`PATH`/`PYTEST_ADDOPTS`/`DATABASE_URL`/`STORAGE_ROOT` exports, health curl, `git rev-parse`, `date +%s`): health `200` at start and `200` at end (only port-8003 use), `git rev-parse HEAD origin/automation` → `9737d60… == 9737d60…` (both quoted in §Publish). `backend/services/import_runner.py` does not exist (reported, not a stop). pytest ran with `backend/` as cwd (as G5 directs) and the same scratch env in absolute form. Every file written outside tracked paths went under `output/SG-394-scratch/`; `output/` and `output/dispatch` otherwise untouched.

## A2 — G1(a)–(d)

Full record: `docs/worklogs/SG-394_enum.md`. Searches quoted there verbatim.
(a) Exactly the two expected kind writes — `candidates.py:705` and `:1313` — changed the same way; the commit (`:885-893`) reads only, unchanged; no third write. Every other `asset_type` hit classified reads-only/unrelated (full per-hit table in the enum doc).
(b) `build_candidate_from_extraction` reads `analyzing["prompt_template_version"]` (`:640`); the split reads `proposal["prompt_template_version"]` (`:1411`); the value is the prompt file's `template_version` (`reader.py:114-128`); `settings.sg_prompt_category` never used.
(c) Every `source_type` read branching on a value classified (`_field_parts` presence check, `_assertion_source` `== "extraction"` / `startswith "web:"`, `merge_web_fields` membership-only, serializers). `repair:d65` reaches none specially and is invisible to every owner-counting read (those branch on `review_state == "accepted"` / classification field, never on `source_type == "user"`). **No STOP before G4.**
(d) Old-test table with each fixture's `category_proposed`: `test_sg049_v2_extraction.py:216,239` (*none*), `test_ai_pipeline.py:353,356` (*none*), `test_review_split.py:268,271` (*none* — seeded `extract-food-v1`), deterministic-default and parse-only hits (no candidate path). G3's rule keeps the raw kind for all of them, so **no old-test expectation changed**; any failure would have been a slice defect, and the gate proves there was none.

## A3 — FAIL log (`docs/worklogs/SG-394_fail.log`)

Pre-G3: `test_t1_food_import_writes_food_kind` FAILS on `assert 'dairy' == 'food_beverages'`; `test_t2_split_children_write_food_kind` FAILS on `assert 'snack' == 'food_beverages'` (both assertion failures, not import errors). T3 (4 params: medicine/cosmetics/non-perishable/dairy-medicine) passes; T4 (null/"") passes — the `""` sub-case bypasses schema validation via `model_construct` (blank slugs are rejected at parse, so the rule itself is driven directly); T5 (medicine/cosmetics templates) passes; T6 (null kind → deterministic `"unknown"`) passes; T7 (missing template version) passes. Pre-change: 2 failed, 10 passed.

## A4 — Product diff (`git diff -U0 backend/app`, quoted in full)

```diff
diff --git a/backend/app/services/candidates.py b/backend/app/services/candidates.py
index 0698f064..6bf851a4 100644
--- a/backend/app/services/candidates.py
+++ b/backend/app/services/candidates.py
@@ -19,0 +20 @@ from app.plugins.expiry_tracker import (
+    CATEGORIES,
@@ -20,0 +22 @@ from app.plugins.expiry_tracker import (
+    _CATEGORY_ALIASES,
@@ -187,0 +190,43 @@ def _extraction_value_field(
+def _resolves_to_non_food_category(value: object) -> bool:
+    """SG-394 (D65/F1): True when the slug names a known category other than `food_beverages`.
+
+    Same lookup as `canonical_category` (`expiry_tracker._CATEGORY_ALIASES` +
+    `CATEGORIES`: key `strip().lower().replace("_", " ")` through the aliases,
+    else `strip().lower()`) but ignoring the category's `active` flag — an
+    unknown slug (`"dairy"`, `"snack"`) is food, `"food"` is `food_beverages`.
+    """
+
+    if not isinstance(value, str):
+        return False
+    slug = _CATEGORY_ALIASES.get(value.strip().lower().replace("_", " "), value.strip().lower())
+    if slug not in CATEGORIES:
+        return False
+    return slug != "food_beverages"
+
+
+def _food_kind_value(
+    template_version: object, category_proposed: object, asset_type: object
+) -> object:
+    """SG-394 (D65/F1): the `asset_type` value a food import writes for one item.
+
+    A food job (recorded `prompt_template_version` starting with
+    `extract-food-`) whose item has a non-empty `category_proposed` that does
+    not resolve to a known category other than `food_beverages` — and whose own
+    `asset_type` does not either — writes `food_beverages`; the extractor's
+    sub-kind stays on the proposal's item list. Everything else (non-food job,
+    empty/other category, null kind) writes the raw value exactly as before.
+    """
+
+    if asset_type is None:
+        return None
+    if not isinstance(template_version, str) or not template_version.startswith("extract-food-"):
+        return asset_type
+    if not isinstance(category_proposed, str) or not category_proposed.strip():
+        return asset_type
+    if _resolves_to_non_food_category(category_proposed):
+        return asset_type
+    if _resolves_to_non_food_category(asset_type):
+        return asset_type
+    return "food_beverages"
+
+
@@ -705 +750,3 @@ def build_candidate_from_extraction(
-            ("asset_type", item.asset_type),
+            # SG-394 (D65/F1): a food import writes `food_beverages` as the kind;
+            # the extractor's sub-kind stays on the proposal's item list.
+            ("asset_type", _food_kind_value(version, item.category_proposed, item.asset_type)),
@@ -1316,0 +1364,4 @@ def _split_child_fields(
+        if field_name == "asset_type":
+            # SG-394 (D65/F1): the split child follows the same food-kind rule,
+            # from the proposal's recorded template version — never the setting.
+            value = _food_kind_value(version, item.get("category_proposed"), value)
```

Nothing else under `backend/app`. The `asset_type` non-food guard is SG-394-A (D65-A point 4, adopted via the packet's second opinion).

## A5 — Tests twice + gate + lint

- `docs/worklogs/SG-394_pass.log`: `test_sg394_food_kind.py` **12 passed twice**.
- `docs/worklogs/SG-394_repair_pass.log`: both files **17 passed twice** (12 + 5).
- `docs/worklogs/SG-394_gate.log` (failure list + summary only): no FAILED/ERROR lines; `896 passed, 2 deselected, 59 warnings in 127.50s` = 879 + 17 new, 0 failed, 2 deselected — exact.
- `ruff check` on the changed product file, the script and both new test files: `All checks passed!`.

## A6 — Scratch-only proof

The script ran only against pytest-`tmp_path` file DBs (basetemp routed under `output/SG-394-scratch/`) and in-process for R5; no live database, stored file, container, key or `.env` touched; no `find /data` or listing of `/data` anywhere. R1 dry-run output (quoted): `selected=3 skipped_owner_confirmed=1` (+ `by old asset_type={'dairy': 2, 'meat': 1}`). `updated_at`: the ORM bumps it automatically — `TimestampMixin` (`backend/app/models/base.py:25-27`):
`updated_at: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)` —
nothing bumps it by hand and `version` is never touched (R2 asserts `version == 1`). Scratch removed **after** the gate by the exact path (`rm -rf output/SG-394-scratch`; `ls` → `cannot access 'output/SG-394-scratch'`; `output/dispatch` and other scratches untouched). `git status --short` clean.

## A7 — PB-3 vacuity (what a vacuous pass would look like, and the check)

- Unclassified hit → every `asset_type`/`source_type` hit classified in G1(a)/(c), reads-only named.
- T1 passing before G3 → it failed on an assertion pre-change (A3).
- A non-food item rewritten → T3's four params + R-suite selection (only exact `dairy`/`meat`, minus accepted rows).
- Sub-kind missing from `ai_items` → T1/T2 assert the raw sub-kind per item post-write.
- A repaired row with `source_type="user"` → R2 asserts `repair:d65`; the script never imports `update_asset`/`upsert_assertion`.
- A changed non-target row → R2 exclusion checksums over all columns; R1/R3 full-DB checksums.
- A second run repairing >0 → R3 `repaired=0` with unchanged checksum.
- An old-test expectation changed outside the G1(d) shape → zero old tests changed (none qualified).

## A8 — Publish

Commits: `2281451c` (G2), `9d19db1d` (G3), `6e24e515` (G4), `bc4b9ec9` (G5). Staged by exact path throughout, never `git add -A`. No deploy (SG-395 serves it). Report commit + push block below.

## §Publish

(after the report commit with trailer `Dispatch-ID: SG-394`)
