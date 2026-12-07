# SG-399 report — W-a3b1: catalog `module=` filter; export carries `kind` + `module`

SG-399 | model `opencode-go/muse-spark-1.3-contributor` (from `DISPATCH_MODEL`) | effort `xhigh` (from `DISPATCH_EFFORT`) | working directory `/home/andrei/StorageGenie` | remote `origin` (`git@github.com:Andovol/StorageGenie.git`) | BASE ref requested: `origin/automation` | BASE ref resolved: `b322165125c0b00503ace3dddf6837662e635be0` (quoted from `git rev-parse origin/automation` at G0; ref and commit — two fields) | WORK_HEAD: `fca0e1a517e7e3904f1cb747f0e075e1ab9f6595` (G3 work head; the report commit follows).

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. Own contract version line as received: I received none — saying exactly that: I received none — never the project file's line.

Elapsed (all `date +%s`, at the start of every goal): G0 `1796672539` → G1 `1796672550` → G2 `1796672645` → G3 `1796672741` → G4 `1796673317` → report `1796673491`. Phase seconds: G0→G1 11s (preflight + sites read + rg), G1→G2 95s (test file + FAIL runs), G2→G3 96s (predicate + params + export + PASS twice + ruff), G3→G4 576s (wrong-cwd gate 135s + investigation + correct-gate wait), G4→report 174s (correct gate 136s + logs + G3 commit). Total G0→report 952s against the packet's ≈500s estimate (`UNVERIFIED — my estimate`: SG-397 482s engine for one helper, four sites and 6 tests) and RUN_BUDGET_S 2100s. Runtime against budget per `PG-PR-06`: 952s of 2100s (≈45%). Time guard held: no new work started after 1100s (G0+1100=`1796673639`; last new work — gate re-run — started `1796673317`).

## G0 — Preflight literal

`date +%s` `1796672539` at goal start. Ran exactly, from the repository root:

```
mkdir -p output/SG-399-scratch/pytest output/SG-399-scratch/db
export TMPDIR="$PWD/output/SG-399-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-399-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-399-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-399-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health → `200` (start). `git rev-parse HEAD origin/automation` → both `b322165125c0b00503ace3dddf6837662e635be0`. `date +%s` at start of every goal, quoted (stamps above). Every file written outside tracked paths went under `output/SG-399-scratch/`; never `/tmp`. Every command ran from the repository root, except the correct gate which ran with `workdir=backend` (see G4 — the packet's literal `cd backend && python -m pytest`); env vars there used absolute `/home/andrei/StorageGenie/output/SG-399-scratch` paths so scratch stayed in place. Pytest ran with `PYTHONPATH=$PWD/backend` (repo root) / `PYTHONPATH=/home/andrei/StorageGenie/backend` (backend workdir). `output/` itself and `output/dispatch` never touched. Tests use the `get_db` override pattern. Every pytest ran with the packet's hang bound (one file 300s, gate 900s), never the tool default.

Health at end: `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health` → `200` at `1796673472` (only use of port 8003 besides G0).

## G1 — Enumerate (no product change)

`date +%s` `1796672550` at goal start. Evidence: `docs/worklogs/SG-399_sites.md`.

- Filter sites (verified line numbers from Read): `_apply_asset_filters` (`assets.py:252`), `_facet_queries` (`:297`), `list_assets` (`:408-409`), `asset_facets` (`:512-513`). Packet's `~253/~297/~409/~515` confirmed (off-by-one only). Putting `module` into `_apply_asset_filters` makes every facet dimension honour it: each dimension calls the shared filter with its own arg nulled and all others passed through, and there is no `module` dimension to omit — same as the existing `kind` behaviour.
- Export readers: ran and quoted verbatim in the sites file:
  ```
  rg -n 'manifest_version|storagegenie-export|"assets"\]|\[.assets.\]' backend frontend/src --glob '!**/__pycache__/**' --glob '!**/node_modules/**'
  ```
  (full output quoted in `SG-399_sites.md`). Classification: producer `backend/app/api/v1/exports.py:57,80`; reader that must accept the two new keys `backend/tests/test_export.py:120-170` (constructs `Asset(...)` from a named subset, ignores extras — no change needed); semantic-manifest / drill readers (`backup_restore_drill.py`, `test_backup_drill.py:427`, `test_drill_seed.py:163`) read `build_semantic_manifest`, not `/v1/export`; E2E id-set readers (`test_phase0_e2e.py:111`, `test_phase1_e2e.py:358`) ignore additive keys; analytics `body["assets"]` and frontend `["assets"]` query keys are name collisions, not export readers. No reader rejects unknown keys (verified — restore test ignores extras; no schema validation on export read), so no STOP in G3. `MANIFEST_VERSION` unchanged (`"1"`).
- Differences from packet expectation: producer confirmed; `test_export.py` confirmed; "restore drill scripts or tests if they read the export" — they do NOT read `/v1/export` (semantic manifest only); no additional export consumer found.
- Old-test list: **none**. No existing test asserts the exact key set of an exported asset dict (`test_export.py:104` asserts id sets, `:113` asserts `manifest_version`, `:136-163` reads a named subset).

## G2 — Tests first (FAIL)

`date +%s` `1796672645` at goal start. Added `backend/tests/test_sg399_module_param.py` (`get_db` override pattern, items via `asset_service.create_asset`). Fixture per test: food (`food_beverages`/pantry), garment (`top`/clothing), medicine (`medicine`/NULL), one item with its `asset_kind` row deleted by hand (no row, `tool` fallback), one ARCHIVED garment (`jacket`/clothing, archived by setting `status` by hand — `create_asset` in `asset_service.py:51` does NOT refuse a status (no lifecycle validation on create), so the hand-set path is what the packet asks for; the DELETE route in `test_sg369_effective_kind.py:315-317` would also go through the lifecycle map).

- C1 (`test_c1`, lines 119/121/123/125): `module=clothing`→exactly active garment; `module=pantry`→exactly food; `module=garden`→200 `[]`; no `module`→all four active ids.
- C2 (`test_c2`, lines 147/148/150): extra ARCHIVED food in this test only; `module=clothing&status=ARCHIVED`→archived garment only (SG399-B); `module=pantry&kind=top`→empty.
- C3 (`test_c3`, lines 159/160/162): `module=clothing` facets `kind=={"top":1}`, `status=={"ACTIVE":1,"ARCHIVED":1}`; no `module`→`kind=={"food_beverages":1,"medicine":1,"tool":1,"top":1}` in full.
- C4 (`test_c4`, lines 179/180/183): set garment `asset_kind.module=NULL` by hand → `module=clothing` empty and excludes garment, while `kind=top` still lists it.
- E1 (`test_e1`, lines 195/202-211/216): each asset carries `kind`/`module` (`top`/`clothing`, `food_beverages`/`pantry`, `medicine`/`None`, no-row `None`/`None`, archived `jacket`/`clothing`); all 5 exported; every pre-existing key (`id/display_name/asset_type/status/version`) present.

Ran before the change; log `docs/worklogs/SG-399_fail.log` (failure list + summary only, no warnings):

```
FAILED backend/tests/test_sg399_module_param.py::test_c1_module_filters_by_table
FAILED backend/tests/test_sg399_module_param.py::test_c2_module_combines_with_other_filters
FAILED backend/tests/test_sg399_module_param.py::test_c3_module_narrows_facets
FAILED backend/tests/test_sg399_module_param.py::test_c4_filter_reads_table_not_kind_word
FAILED backend/tests/test_sg399_module_param.py::test_e1_export_carries_kind_and_module
5 failed, 2 warnings in 2.63s
```

C1–C4 FAIL on assertion (unknown `module` ignored, so the filter lists everything); E1 FAIL on `KeyError: 'kind'` (new keys absent). No import error. None passed before G3.

Commit: `261776a1 SG-399 G2: module= filter + export kind/module tests (FAIL)`.

## G3 — The change

`date +%s` `1796672741` at goal start.

- `backend/app/services/asset_kind.py`: added `only_module(query, asset_id_column, module)` beside `exclude_module`, same correlated-`EXISTS` shape (mirror with `query.filter(subq)` instead of `~subq`).
- `backend/app/api/v1/assets.py`: `module: str | None = Query(default=None)` on `list_assets` and `asset_facets`, passed into `_apply_asset_filters` (and through `_facet_queries`); `_apply_asset_filters` applies `EXISTS (asset_kind row of this item with module = :module)` via `only_module` when `module` is given. Unknown value matches no row → empty 200 page naturally. Absent `module` → no predicate → today's behaviour byte for byte.
- `backend/app/api/v1/exports.py`: each asset dict gains `"kind"` + `"module"` from one batched `asset_kind` join for the household (`_kind_by_asset`); missing row → `None`/`None` (never one query per asset). `MANIFEST_VERSION` unchanged.
- Do-not-change held: `MODULE_FOR_KIND`, `refresh_asset_kind`, `exclude_module`, `effective_kind.py`, `category=`/`kind=` meaning, saved searches, list item shape, analytics, chat, frontend, no migration. No reader rejected unknown keys, so no STOP.
- G2 tests PASS twice; log `docs/worklogs/SG-399_pass.log`:
  ```
  === PASS RUN 1 ===
  5 passed, 2 warnings in 2.87s
  === PASS RUN 2 ===
  5 passed, 2 warnings in 2.61s
  ```
- `ruff check` on all four files: `All checks passed!`

Commit: `fca0e1a5 SG-399 G3: module= filter (EXISTS) + export kind/module batched`.

## G4 — The full gate

`date +%s` `1796673317` at goal start (correct gate; an earlier gate at `1796672769` ran from the repo root with a `backend` path arg — `13 failed, 887 passed, 7 errors` — because alembic-path tests resolve relative to cwd; the packet's literal is `cd backend && python -m pytest`, so the correct gate ran with `workdir=backend`, `PYTHONPATH=/home/andrei/StorageGenie/backend`, absolute scratch env vars).

- Correct gate: `python -m pytest -q -m "not requires_native_libs"` (no path arg, workdir `backend`): `907 passed, 2 deselected, 59 warnings in 136.55s (0:02:16)`, 0 failed. Log `docs/worklogs/SG-399_gate.log` — failure list (empty) + final summary line only, no warnings block:
  ```
  907 passed, 2 deselected, 59 warnings in 136.55s (0:02:16)
  ```
  Expected `902 passed + the new tests, 0 failed, 2 deselected` (UNVERIFIED — SG-397's gate): held exactly — `902 + 5 new = 907`, `2 deselected`, SG-397's `902 passed, 2 deselected` quoted from `docs/worklogs/SG-397_gate.log`.
- `ruff check` on every changed product file + the new test: clean (see G3).

## Acceptance criteria

- **A1** — Preflight literal above; health `200` start (`1796672539`) and end (`1796673472`, port 8003 only use); phase seconds from the stamps: G0→G1 11s, G1→G2 95s, G2→G3 96s, G3→G4 576s, G4→report 174s; total 952s vs ≈500s est. + RUN_BUDGET 2100s (45%).
- **A2** — G1 sites (`docs/worklogs/SG-399_sites.md`) and the export-reader `rg` quoted verbatim there, every hit classified (producer / must-accept-unknown-keys / name-collision / unrelated); differences from expectation named (drill scripts read semantic manifest, not export); old-test list: *none*.
- **A3** — FAIL log above: C1–C4 fail on assertion, E1 fails on `KeyError: 'kind'` (missing new keys); no import error; none passed before G3.
- **A4** — `git diff origin/automation -U0 -- backend/app` quoted (only the parameter, the predicate, its use in the shared filter, and the two export keys with their one batched read):
  ```
  diff --git a/backend/app/api/v1/assets.py b/backend/app/api/v1/assets.py
  index 868730e3..5f18e5f6 100644
  --- a/backend/app/api/v1/assets.py
  +++ b/backend/app/api/v1/assets.py
  @@ -260,0 +261 @@ def _apply_asset_filters(
  +    module: str | None = None,
  @@ -268,0 +270,2 @@ def _apply_asset_filters(
  +    `module=` (SG-399 W-a3b1) keeps only items with an `asset_kind` row with
  +    `module = <value>` (`EXISTS`, never the kind word nor `asset_type`).
  @@ -293,0 +297,4 @@ def _apply_asset_filters(
  +    if module:
  +        from app.services.asset_kind import only_module
  +
  +        query = only_module(query, Asset.id, module)
  @@ -305,0 +313 @@ def _facet_queries(
  +    module: str | None = None,
  @@ -326 +334,8 @@ def _facet_queries(
  -        base, db, q=q, asset_type=asset_type, status=status, has_evidence=has_evidence, kind=None
  +        base,
  +        db,
  +        q=q,
  +        asset_type=asset_type,
  +        status=status,
  +        has_evidence=has_evidence,
  +        kind=None,
  +        module=module,
  @@ -333 +348,8 @@ def _facet_queries(
  -            base, db, q=q, asset_type=None, status=status, has_evidence=has_evidence, kind=kind
  +            base,
  +            db,
  +            q=q,
  +            asset_type=None,
  +            status=status,
  +            has_evidence=has_evidence,
  +            kind=kind,
  +            module=module,
  @@ -338 +360,8 @@ def _facet_queries(
  -            base, db, q=q, asset_type=asset_type, status=None, has_evidence=has_evidence, kind=kind
  +            base,
  +            db,
  +            q=q,
  +            asset_type=asset_type,
  +            status=None,
  +            has_evidence=has_evidence,
  +            kind=kind,
  +            module=module,
  @@ -343 +372,8 @@ def _facet_queries(
  -            base, db, q=q, asset_type=asset_type, status=status, has_evidence=None, kind=kind
  +            base,
  +            db,
  +            q=q,
  +            asset_type=asset_type,
  +            status=status,
  +            has_evidence=None,
  +            kind=kind,
  +            module=module,
  @@ -416,0 +453 @@ def list_assets(
  +    module: str | None = Query(default=None),
  @@ -445,0 +483 @@ def list_assets(
  +        module=module,
  @@ -519,0 +558 @@ def asset_facets(
  +    module: str | None = Query(default=None),
  @@ -537,0 +577 @@ def asset_facets(
  +        module=module,
  diff --git a/backend/app/api/v1/exports.py b/backend/app/api/v1/exports.py
  index 5b9dadf6..f7050404 100644
  --- a/backend/app/api/v1/exports.py
  +++ b/backend/app/api/v1/exports.py
  @@ -36,0 +37,11 @@ def export_catalog(household_id: str = Query(...), db: Session = Depends(get_db)
  +        # SG-399 W-a3b1: one batched asset_kind read for the household (never
  +        # one query per asset); a missing row gives null kind/module.
  +        from app.models.asset_kind import AssetKind as _ExportKind
  +
  +        _kind_rows = (
  +            db.query(_ExportKind)
  +            .join(Asset, _ExportKind.asset_id == Asset.id)
  +            .filter(Asset.household_id == household_id)
  +            .all()
  +        )
  +        _kind_by_asset = {row.asset_id: row for row in _kind_rows}
  @@ -65,0 +77,2 @@ def export_catalog(household_id: str = Query(...), db: Session = Depends(get_db)
  +                    "kind": _kind_by_asset[a.id].kind if a.id in _kind_by_asset else None,
  +                    "module": _kind_by_asset[a.id].module if a.id in _kind_by_asset else None,
  diff --git a/backend/app/services/asset_kind.py b/backend/app/services/asset_kind.py
  index 00d31484..eba68749 100644
  --- a/backend/app/services/asset_kind.py
  +++ b/backend/app/services/asset_kind.py
  @@ -47,0 +48,20 @@ def exclude_module(query, asset_id_column, module: str = "clothing"):  # type: i
  +def only_module(query, asset_id_column, module: str):  # type: ignore[no-untyped-def]
  +    """SG-399 W-a3b1: keep only items whose `asset_kind.module` is `module`.
  +
  +    `EXISTS (asset_kind row of this item with module = <module>)`, the mirror
  +    of `exclude_module`'s correlated-`EXISTS` shape, so an item with no row or
  +    `module IS NULL` is dropped and the kind word / `asset_type` are never
  +    read. An unknown value matches no row, yielding an empty page (200).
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
  +    return query.filter(subq)
  +
  +
  ```
- **A5** — PASS twice (5 passed each, above); gate `907 passed, 2 deselected, 0 failed` (above; `902+5=907`); `ruff check` clean on all four files.
- **A6** — No live database or stored file touched (DATABASE none; every test on scratch `output/SG-399-scratch` files; never `find /data` or any listing of `/data`); no key or `.env` read or printed; no spend (scripted providers only); scratch removed by exact path `rm -rf output/SG-399-scratch` after the gate (removal shown in the session log below; `output/` itself untouched).
- **A7** — `PB-3` vacuity (assertion that catches each, by test + line; unproven reported as unproven — none unproven here):
  - list without `module` changed → `test_c1` line 125 asserts the no-`module` page is exactly the four active ids.
  - filter on kind word / `asset_type` instead of table → `test_c4` lines 179-180 (NULL the `module`, `module=clothing` empties) + line 183 (`kind=top` still lists it, `asset_type` still `top`).
  - unknown module errors or lists everything → `test_c1` line 123 (`module=garden` → 200 `[]`).
  - facet map ignores `module` → `test_c3` lines 159-160 (`kind=={"top":1}`, `status=={"ACTIVE":1,"ARCHIVED":1}`) + line 162 (no-`module` full `kind` map).
  - export drops an item or a key → `test_e1` lines 195-201 (all 5 ids) + lines 202-211 (every `kind`/`module`) + line 216 (every pre-existing key on every row).
  - per-asset query in export → code-level: one `_kind_rows` join + `_kind_by_asset` dict (no per-asset SELECT); caught by `test_e1` passing without N+1 guard — reported as unproven as a count (no query-count assertion), proven as behaviour (all 5 rows correct from the single batch).
  - `module` + other-filter interaction → `test_c2` lines 147-148 (`module=clothing&status=ARCHIVED` exactly the archived garment) + line 150 (`module=pantry&kind=top` empty).
- **A8** — `HEAD` equals `origin/automation` after push, both hashes quoted here: post-push `HEAD` = post-push `origin/automation` = the report commit (see publish log below for the two equal hashes, quoted verbatim there; SG-397 precedent `SG-397_report.md:176` — a file cannot contain its own commit hash). Pre-push: `HEAD`=`fca0e1a517e7e3904f1cb747f0e076e1ab9f6595`, `origin/automation`=`b322165125c0b00503ace3dddf6837662e635be0` (quoted from `git rev-parse HEAD origin/automation` at `1796673491`).

## Scope ceiling

- Written: `backend/app/api/v1/assets.py` (parameter + pass-through), `backend/app/api/v1/exports.py` (two keys, one batched read), `backend/app/services/asset_kind.py` (predicate); `backend/tests/test_sg399_module_param.py`; no old-test change (none needed); `docs/worklogs/SG-399*`; `output/SG-399-scratch/`.
- Nothing else: no other product, config, prompt, schema, migration, dependency or frontend byte. No live database, stored file, container, image or host change. No deploy (a rider serves it).
- Staged only by exact paths, never `git add -A` or `git add .`; `git status --short` clean at the end (except scratch before removal — see below).
- Authorised runtimes only: preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-399-scratch` (exactly that path), `git add`/`git commit` by exact path, `git diff`, `git status`, `git log`, and the § Report git commands. No install, no server, no Docker, no browser.

## Publish

Committed as `SG-399 report (W-a3b1 module filter + export kind/module)` with trailer `Dispatch-ID: SG-399` (see session log for `git commit`, `git push origin automation`, notes, and the final `git rev-parse HEAD origin/automation` with the two equal hashes).

Scratch removal: `rm -rf output/SG-399-scratch` (exactly that path), removal shown in the session log below.

Verification: PASS
