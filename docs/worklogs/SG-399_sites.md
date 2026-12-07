# SG-399 G1 — Enumerate (no product change)

Date stamp: `1796672562` (start of G1).

## 1. Filter sites (`GET /v1/assets` + `GET /v1/assets/facets`)

Verified in `backend/app/api/v1/assets.py` (line numbers from Read):

- `_apply_asset_filters` — line 252 (`def _apply_asset_filters(`). The ONE filter set shared by both routes. Signature `(query, db, *, q, asset_type, status, has_evidence, kind=None)`. Handles `q` (FTS), `asset_type` (raw `Asset.asset_type ==`), `status`, `has_evidence` (Core `asset_evidence` subquery), `kind` (via `effective_kind_expression() == kind`). Returns query.
- `_facet_queries` — line 297 (`def _facet_queries(`). Builds (never executes) 4 aggregate queries: `asset_type`, `status`, `has_evidence`, `kind`. Each dimension omits its OWN filter (`asset_type=None`, `status=None`, `has_evidence=None`, `kind=None` for the `kind` base). `kind` base additionally applies default ARCHIVED exclusion when `status is None` (lines 328-329). Docstring lines 297-321.
- `list_assets` — line 408-409 (`@router.get("/assets")` / `def list_assets(`). Params: `household_id, q, asset_type, status, has_evidence, category, kind, cursor, limit`. `category` handled via `_category_asset_ids` (lines 381-405, SG-273/SG-389: newest accepted classification, unknown slug → empty 200 page). Then `_apply_asset_filters(..., kind=kind)` lines 438-446, then default `status is None → Asset.status != ARCHIVED` (SG-188 D8), cursor, order, limit, batched `_gone_reasons` + `effective_kinds_for_ids` + evidence ids.
- `asset_facets` — line 512-513 (`@router.get("/assets/facets")` / `def asset_facets(`). Params mirror list minus `category/cursor/limit` plus `kind`. Calls `_facet_queries(..., kind=kind)` lines 530-538, then counts + sorted maps + `has_evidence` with/without polarity.

Expectation match: packet's UNVERIFIED `~253 / ~297 / ~409 / ~515` confirmed (off-by-one only: 252/297/408/512).

**Does putting `module` into `_apply_asset_filters` make every facet dimension honour it?** Yes. Each facet dimension calls `_apply_asset_filters` with that dimension's own argument nulled and all others passed through (lines 325-345). Adding `module` as a shared-filter parameter (like `kind`) means every dimension narrows by `module` when present, and no dimension omits it (there is no `module` dimension to omit). This matches the existing `kind` behaviour (pre-slice maps "additionally narrow by `kind`", docstring line 312-313).

Other filter-adjacent sites (not changed per scope): `_category_asset_ids` (lines 381-405, `category=` path), `effective_kind.py` (`effective_kind_expression`, `effective_kinds_for_ids`), `asset_kind.py:28 exclude_module` (W-a3a exclusion predicate, separate concern).

## 2. Export readers (G-T6)

Command (verbatim, run 1796672550):

```
rg -n 'manifest_version|storagegenie-export|"assets"\]|\[.assets.\]' backend frontend/src --glob '!**/__pycache__/**' --glob '!**/node_modules/**'
```

Output (verbatim):

```
frontend/src/sg371-effective-kind.sg371.test.tsx:417:      expect(keys).toContainEqual(["assets"]);
frontend/src/lib/invalidateAssetViews.ts:29:  void qc.invalidateQueries({ queryKey: ["assets"] });
backend/app/api/v1/exports.py:57:            "manifest_version": MANIFEST_VERSION,
backend/app/api/v1/exports.py:80:        headers={"Content-Disposition": 'attachment; filename="storagegenie-export.json"'},
frontend/src/routes/AssetDetailPage.tsx:1044:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/routes/AssetDetailPage.tsx:1076:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/routes/AssetDetailPage.tsx:1090:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/routes/AssetDetailPage.tsx:1104:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/routes/AssetDetailPage.tsx:1145:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/routes/AssetDetailPage.tsx:1157:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/routes/AssetDetailPage.tsx:1204:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/routes/CatalogPage.tsx:140:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/components/shell/ItemInspectorDrawer.tsx:201:      qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/components/shell/drawer.test.tsx:322:    await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: ["assets"] }));
frontend/src/components/catalog/catalog.test.tsx:513:    await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: ["assets"] }));
frontend/src/components/ExpiryEntryForm.tsx:85:      await qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/components/ExpiryEntryForm.tsx:103:      await qc.invalidateQueries({ queryKey: ["assets"] });
frontend/src/components/AssetForm.tsx:247:          qc?.invalidateQueries({ queryKey: ["assets"] });
backend/tests/test_sg111_lifecycle.py:299:    assert stats["assets"]["total"] == 2
backend/tests/test_sg111_lifecycle.py:300:    assert stats["assets"]["active"] == 1
backend/tests/test_sg111_lifecycle.py:301:    assert stats["assets"]["by_status"] == {"ACTIVE": 1, "ARCHIVED": 1}
backend/tests/test_sg272_flow.py:114:        "summary_active": summary["assets"]["active"],
backend/tests/test_sg272_flow.py:115:        "summary_by_status": summary["assets"]["by_status"],
backend/tests/test_analytics.py:232:    assert body["assets"]["total"] == 5
backend/tests/test_analytics.py:233:    assert body["assets"]["active"] == 5
backend/tests/test_analytics.py:234:    assert body["assets"]["by_status"] == {"ACTIVE": 5}
backend/tests/test_analytics.py:271:    assert body["assets"] == {"total": 0, "active": 0, "by_status": {}}
backend/tests/test_analytics.py:301:    assert body_a["assets"]["total"] == 1
backend/tests/test_analytics.py:303:    assert body_b["assets"]["total"] == 2
backend/tests/test_backup_drill.py:427:    assert len(manifest["assets"]) == 3
backend/app/services/analytics/service.py:553:    if stats["assets"]["total"] == 0:
backend/tests/test_drill_seed.py:163:    assert len(manifest["assets"]) >= 6
backend/tests/test_export.py:104:    assert {asset["id"] for asset in body["assets"]} == {asset.id for asset in assets}
backend/tests/test_export.py:113:    assert body["manifest_version"] == "1"
backend/tests/test_export.py:136:        for asset in manifest["assets"]:
backend/tests/test_export.py:160:        assert sink_session.query(Asset).count() == len(manifest["assets"])
backend/tests/test_export.py:163:            row["id"] for row in manifest["assets"]
backend/tests/test_export.py:111:        assert {item["id"] for item in manifest["assets"]} == {asset_id}
backend/tests/test_phase1_e2e.py:358:        assert {anchor_asset_id, asset_id} <= {item["id"] for item in manifest["assets"]}
backend/tests/test_phase0_e2e.py:111:        assert {item["id"] for item in manifest["assets"]} == {asset_id}
backend/scripts/backup_restore_drill.py:481:    log(f"  assets={len(before['assets'])} assertions={len(before['assertions'])}"
```

Classification:

- **Producer:** `backend/app/api/v1/exports.py:54-68` (`export_catalog`, `assets` list with `id/display_name/asset_type/status/version`, `manifest_version`, `db_revision`, `Content-Disposition: attachment; filename="storagegenie-export.json"` line 80).
- **Reader that must accept the two new keys (additive, unknown-key tolerant):**
  - `backend/tests/test_export.py:120-170` (`test_export_manifest_restores_into_a_fresh_database`): constructs `Asset(id, household_id, display_name, asset_type, status, version)` from each `manifest["assets"]` entry, ignoring extra keys. Must accept `kind`/`module` (it does — extra dict keys ignored). No change needed.
  - Semantic-manifest / drill readers (`backend/scripts/backup_restore_drill.py`, `backend/tests/test_backup_drill.py:427`, `backend/tests/test_drill_seed.py:163`): read the *semantic* manifest (`build_semantic_manifest`), not the `/v1/export` artifact; `len(manifest["assets"])` only. Unaffected.
  - E2E readers (`backend/tests/test_phase0_e2e.py:111`, `backend/tests/test_phase1_e2e.py:358`): assert id-set inclusion on the `/v1/export` artifact; additive keys ignored. Unaffected.
  - Analytics readers (`backend/app/services/analytics/service.py:553`, `backend/tests/test_analytics.py`, `test_sg111_lifecycle.py`, `test_sg272_flow.py`): read `/v1/analytics` `body["assets"]` stats object, not the export artifact. Name collision only (`["assets"]` key), not a reader.
  - Frontend `["assets"]` hits (`invalidateAssetViews.ts`, `CatalogPage.tsx`, `AssetDetailPage.tsx`, `ItemInspectorDrawer.tsx`, `AssetForm.tsx`, `ExpiryEntryForm.tsx`, `*.test.tsx`): React-Query cache keys, not export readers. Unaffected.
- **Test asserting the exact asset dict:** none found. `test_export.py:104` asserts id sets, `:113` asserts `manifest_version == "1"`, `:136-163` reads a subset of keys. No test asserts `set(asset.keys()) == {...}`. No strict unknown-key rejection anywhere in the export path.
- **MANIFEST_VERSION:** unchanged (`"1"`); additive keys need no bump. No reader rejects unknown keys (verified: restore test ignores extras; no schema validation on export read), so no STOP in G3.

Differences from packet expectation: producer is `backend/app/api/v1/exports.py` (confirmed); `backend/tests/test_export.py` (confirmed); "restore drill scripts or tests if they read the export" — they do NOT read `/v1/export` (they read the semantic manifest via `build_semantic_manifest`); no additional export consumer found.

## 3. Tests that may now move

- Old-test list: **none**. No existing test asserts the exact key set of an exported asset dict; the restore test (`test_export.py:136-146`) constructs `Asset(...)` from a named subset and ignores extras, so additive `kind`/`module` keys do not break it. `test_export_manifest_is_complete_and_downloadable` asserts `manifest_version == "1"` and id sets only.
- If a post-G3 failure appears that is solely the new keys, the allowed shape is one expectation change + comment `SG-399: export asset carries kind and module (W-a3b1)`. Any other old-test failure is a defect of this slice.
