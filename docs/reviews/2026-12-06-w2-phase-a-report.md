ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=64 exit=0 commit=14199583b0b3b4a4836141092174964028e25ea0 excluded=2712 inlined=15 inline_bytes=149007 inline_dropped=4 excerpts=0 excerpt_bytes=0 denied=0
**Files read beyond prompt:** `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `frontend/src/modules/temporaryCategoryModuleMap.ts` (`backend/app/plugins/expiry_tracker.py` and `docs/worklogs/SG-384_inventory.md` were not inlined).

**1. Readers: move vs. keep on assertions**
- **Move to `asset_kind`:** `effective_kind.py:36-67,114-124` (`effective_kind_expression`, `effective_kinds_for_ids`, `kind_from_assertions`) and its `assets.py` callers (`_asset_to_dict`, `list_assets`, `assets.py:288`, `_facet_queries`); `assets.py:376-435` (`_category_asset_ids`, currently `accepted` without winner tie-breaking); and `expiry_engine.py:201-273` for accepted `CLASSIFICATION_FIELD` lookups.
- **Keep on `Assertion`:** `expiry_engine.py:201-273` for `EXPIRY_FIELD` (`proposed`/`needs_evidence`); `expiry_tracker.py:348-359,470-520` (per pack: pending expiry review); `assets.py:252-331` (`asset_type=` saved searches); and `analytics/service.py:102-211`, `chat/service.py:105-283`, `planning/service.py:91-188`. Those three treat `proposed` classifications as live (`not_in(("superseded", "rejected"))`) and distinguish unclassified items from `asset_type` (`chat` `_unclassified_count`, `analytics` `uncategorized`). *Opinion:* moving them drops proposed drafts and conflates `asset_type` with classification; add `, id DESC` tie-breaking instead.

**2. Slicing W-a2 into small builds + deploys**
To stay under the 1100 s Muse limit (`2026-12-06-w2-context.md`, `2026-12-05-p2-wardrobe-design.md`):
- **W-a2a:** Back `effective_kind.py` and `assets.py:376-435` (`_category_asset_ids`) with `AssetKind`, retiring `json_extract` → deploy.
- **W-a2b:** Switch `expiry_engine.py:201-273` classification reads to `AssetKind`, add `id DESC` tie-breakers to `analytics`/`chat`/`planning`, and cover any remaining accepted-only readers from `SG-384_inventory.md` → deploy.

**3. Visible behaviour changes & tests**
- `_category_asset_ids` (`assets.py:376-435`) stops matching overridden older `accepted` rows; test older `food_beverages` + newer `medicine_pharma` accepted rows under `?category=food_beverages`.
- `expiry_engine.py:201-273` gains `id DESC` tie-breaking; test equal-`created_at` accepted rows match catalog `kind`.
- `assets.py` `_facet_queries` drops SQLite `json_extract`; test PostgreSQL dialect compilation and `asset_facets` parity.

**4. Approach not suggested by the pack**
*Opinion:* Keep `effective_kind.py` as the single facade backed by `AssetKind` (minimal `assets.py` churn), and in W-a3 join `asset_kind.module` strictly for **module isolation** in `analytics`/`chat`/`planning` while keeping their classification reads on `Assertion` so `proposed` drafts remain visible.

**5. Riskiest unverified premise**
*Opinion:* That every writer changing `Asset.asset_type` or `CLASSIFICATION_FIELD` assertions (create, accept, reject, supersede, merge, or direct `upsert_assertion` writes like `delete_asset` uses in `assets.py`) calls `refresh_asset_kind` (`asset_kind.py:27-57`). Because `SG-384_inventory.md`, `asset_service.py`, `candidates.py`, and `expiry_tracker.py` are not inlined, any missed writer leaves `asset_kind` permanently stale. Also unverified: whether D58 intended `analytics`/`chat`/`planning` to stop seeing `proposed` classifications.
