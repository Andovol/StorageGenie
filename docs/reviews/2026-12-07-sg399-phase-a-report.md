ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=32 exit=0 commit=aa599e836f40d5db35a10d09e659cfb701a2143a excluded=2765 inlined=10 inline_bytes=49593 inline_dropped=0 excerpts=2 excerpt_bytes=16114 denied=0
**Extra files read beyond the prompt's list:** `AGENTS.md` (beyond the first section), `docs/plans/2026-12-07-w-a3-slicing.md` (beyond "W-a3b split"), `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `frontend/src/modules/temporaryCategoryModuleMap.ts` (nothing under `docs/packets/`).

1. **Adding `module=` to catalog list and facets:**
   Add `module: str | None = Query(default=None)` to both `list_assets` and `asset_facets` (`backend/app/api/v1/assets.py:240-560`), and pass `module` into `_apply_asset_filters` and all four dimensions of `_facet_queries` (`asset_type`, `status`, `has_evidence`, `kind`), mirroring `kind=`. Inside `_apply_asset_filters`, when `module is not None`, filter with `select(AssetKind.asset_id).where(AssetKind.asset_id == Asset.id, AssetKind.module == module).exists()` (the positive inverse of `exclude_module` in `backend/app/services/asset_kind.py:25-41`). Routing `module=` through the single shared filter ensures all facet counts and `list_assets` agree (note `has_evidence` in `asset_facets` gates on `status_counts`, so empty matches return `{}`). When `module` is `None`, `_apply_asset_filters` adds no predicate, leaving existing behavior unchanged. Do not follow `category=` in `list_assets`, which runs outside `_apply_asset_filters` and is omitted from `asset_facets`.

2. **Unknown `module` value:**
   Return HTTP 200 with `{"items": [], "next_cursor": None}` from `/v1/assets` and empty facet maps from `/v1/assets/facets`. Evidence: `list_assets` documents and implements that an unknown `category=` yields an empty 200-shaped page, never a fallback (`_category_asset_ids` returns `None` when unknown, `list_assets` returns `{"items": [], "next_cursor": None}`), and `asset_facets` documents zero-population bases as returning empty maps. With `EXISTS` on `asset_kind.module`, an unknown value matches zero rows and produces empty 200 responses directly.

3. **What adding `kind` and `module` keys to exported assets could break:**
   Export readers found in the snapshot:
   - `backend/tests/test_export.py:104` (reads `asset["id"]` from `body["assets"]`)
   - `backend/tests/test_export.py:136-145,159,162` (reads `id`, `display_name`, `asset_type`, `status`, `version` into `Asset(...)`)
   Neither test fails on extra keys. `opinion`: any uninlined restore/client script unpacking `Asset(**asset)`, enforcing strict schemas (`extra="forbid"`), or treating `manifest_version == "1"` (`backend/app/api/v1/exports.py:18`) as a frozen key set could break. Also, joining `asset_kind` inside `export_catalog` (`exports.py:35`) via an inner join instead of an outer join/lookup would silently drop assets lacking `asset_kind` rows.

4. **Riskiest unverified premise:**
   That `asset_kind` is populated and current for every asset. `docs/plans/2026-12-07-w-a3-slicing.md` explicitly notes assets can lack `asset_kind` rows and flags unfixed backlog `W15` (malformed newest row); missing or stale `asset_kind` rows cause `EXISTS` on `asset_kind.module` to silently drop matching items and `exports.py` to emit `null` unless a fallback is used (`opinion`).
