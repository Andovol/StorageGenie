ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=60 exit=0 commit=73e09fa863b711184d7022ef1535c128f531c606 excluded=2957 inlined=13 inline_bytes=149995 inline_dropped=25 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=8 denied=0
**Additional inlined files read:** `docs/reviews/2026-12-19-i101-phase-b-prompt.md`, `backend/app/models/assertion.py`, `CLAUDE.md`, `.review-include`. (Not inlined: `backend/tests/test_sg399_module_param.py`, `exports.py`, `locations.py`, `relations.py`, `effective_kind.py`, `asset_service.py`, `wardrobe` router, and `candidates`/`review_tasks`/`evidence`/`jobs`.)

1. **Strongest case against `V2 + G1 + E3`:**
   - **Wardrobe boundary leak:** `list_garments`, `get_garment`, and `update_garment` (`backend/app/services/wardrobe.py`) filter via `only_module(..., "clothing")`, not `FIELD_COLOUR` (`"plugin:wardrobe/colour"`). When the switch flips ON, a general `"shoes"` item (`module="clothing"`, no colour fact) appears in both the general catalog and Wardrobe.
   - **Unindexed assertion scan:** In `backend/app/models/assertion.py:18-21`, `asset_id` has `index=True` while `field_path` has no index, so every G2/G3 check inspects an asset's assertions without a `(asset_id, field_path)` index.
   - **E3 vs D58:** Leaving `GET /v1/export` complete exposes any pre-existing garment's `assertions` and `audit_events` while the switch is off (`docs/reviews/2026-12-19-i101-phase-a-report.md` Q3).
   - **Would I take V3?** No. Rejecting `"accessory"`/`"top"` breaks ordinary general items and AI photo imports unless coerced (`opinion`). Settling measurement: the rate at which real general creates and AI imports emit `MODULE_FOR_KIND` clothing words.

2. **Does the rule hold across state changes?**
   - **`PATCH` of `asset_type`:** Blocked by G3 (404) while OFF. If `PATCH /v1/assets/{asset_id}` changes a garment's `asset_type` to `"product"` while ON, `refresh_asset_kind` (`backend/app/services/asset_kind.py`) updates `asset_kind.module` to `None`; toggling the switch OFF again **un-hides** the garment despite `plugin:wardrobe/colour` still existing.
   - **Accepted classification:** Blocked by G3 while OFF; if `POST /v1/plugins/expiry-tracker/assets/{asset_id}/classification` classifies a garment as `"food_beverages"` while ON (`backend/app/api/v1/plugins.py`), `refresh_asset_kind` flips `module` to `"pantry"`, **un-hiding** it when OFF.
   - **Colour superseded:** Holds. `_clear_wardrobe_fact` (`backend/app/services/wardrobe.py`) and `upsert_assertion` set `review_state = "superseded"`, and G1 matches `plugin:wardrobe/colour` regardless of `review_state`.
   - **Switch ON→OFF→ON:** Holds unless modified via `/v1/assets/{id}` or `/plugins/.../classification` while ON.

3. **Builder walk STOPs:**
   - **Circular import:** `backend/app/services/wardrobe.py:26` imports `asset_kind` at module top level; `asset_kind.py` must import `FIELD_COLOUR` inside `exclude_hidden_garments` (as G1 notes) or hit a circular import.
   - **G3 non-existent vs hidden lookup:** G3 requires leaving non-existent IDs to the route while returning 404 `"Asset not found"` for hidden items (including another household's). Using `exclude_hidden_garments` alone cannot distinguish non-existent from hidden without a separate `Asset` or `is_hidden` check.
   - **R3 route count & scope:** `assets.py` (10), `plugins.py` (8), and `enrich.py` (1) provide only 19 `{asset_id}` routes; R3's `> 20` assertion depends on uninlined `locations.py`/`relations.py`. Any `{asset_id}` route on uninspected routers (`main.py`, e.g., `candidates`, `review_tasks`, `evidence`, `jobs`) would fail R3 (`opinion`).
   - **R4 / R7 edge cases:** In R4, `GET /v1/plugins/expiry-tracker/assets/{asset_id}/classification` returns 404 `"Expiry Tracker classification not found"` (not `"Asset not found"`), `POST /v1/enrich/{asset_id}` (`enrich.py`) returns 403 `consent_disabled` unless `sg_consent=True` (which then calls `fetch_with_fallback`), and mutating R4 routes modify the general test item mid-walk. In R7 pre-change (`chat/service.py`), `_unclassified_count` fails by counting W, whereas `build_catalog` already skips W (no classification).
   - **Old tests:** `test_sg403_wardrobe_api.py` runs R2–R7 with the switch ON; `test_sg399_module_param.py` is not inlined.

4. **Unlisted `backend/app` gaps:**
   - `POST /v1/assets/{asset_id}/merge` (`assets.py`, `merge_asset`): `merged_into` in the request body bypasses G3 (`opinion` since `asset_service.py` is not inlined).
   - Uninspected routers in `backend/app/main.py` (`evidence`, `jobs`, `review_tasks`, `candidates`) lack G1–G4 coverage (`opinion`).
