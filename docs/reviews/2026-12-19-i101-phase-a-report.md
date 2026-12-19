ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=72 exit=0 commit=eccde07d21344456f84885ab8eb24ab5041aa231 excluded=2957 inlined=16 inline_bytes=149358 inline_dropped=8 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=4 denied=0
**Additional inlined files read:** `docs/reviews/2026-12-19-i101-phase-a-prompt.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `backend/app/models/assertion.py`, `backend/app/models/relation.py`, `frontend/src/theme/tokens.css`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `frontend/index.html`.

**Q1 — Vanishing item**
- **V1:** Flip ON: existing rows keep `module=None` (`backend/app/services/asset_kind.py:76`) unless backfilled, staying in the general catalog. Flip OFF: real clothes keep `module="clothing"` unless edited (`backend/app/services/asset_kind.py:63-88`), which resets `module=None` and leaks them.
- **V2:** Flip ON: items with `plugin:wardrobe/colour` (`backend/app/services/wardrobe.py:36,252`) move to Wardrobe; general `"shoes"` stay visible in general catalog, though `list_garments` (`backend/app/services/wardrobe.py:25`) uses `only_module("clothing")` so they'd also appear in Wardrobe unless filtered. Flip OFF: real clothes keep `plugin:wardrobe/…` assertions and stay hidden even if edited.
- **V3:** Flip ON: no stale `"clothing"` items exist. Flip OFF: real clothes keep `module="clothing"` and stay hidden; new general requests cannot vanish.
- **V4:** Flip ON: vanished items surface in Wardrobe missing `colour`/`photo`. Flip OFF: real clothes stay hidden, but new general/import items still vanish.
- **Pick:** **V3** (`opinion`: also coerce/reject AI candidate types off clothing words while off). It preserves `asset_kind.module` as the single filter truth (`backend/app/services/asset_kind.py:27-60`).
- **Strongest case against V3:** Blocks legitimate general items typed `"accessory"` (e.g., phone accessories) and breaks AI photo imports unless coerced (`opinion`).
- **Changes my mind:** Evidence that AI imports frequently emit `"accessory"`/`"top"` without fallback, making **V2** safer.

**Q2 — Reading/acting by id with switch off**
- **Pick:** **G1**. `backend/app/api/v1/assets.py:265-268` only applies `exclude_module` in `_apply_asset_filters`; `get_asset`, `patch_asset`, `delete_asset`, `merge_asset`, `gone_asset`, `put_back_asset`, `decrement_quantity`, `increment_quantity`, `post_asset_evidence`, and `post_asset_event` query `Asset` directly and return `_asset_to_dict`.
- **Strongest case against G1:** Adds a filter check to every asset-id route when 0 garments exist, and locks out any accidentally created `clothing` item until Q1 is fixed.
- **Changes my mind:** Proof that no non-Wardrobe caller can obtain a garment id and write routes never expose hidden mock items.

**Q3 — Export with switch off**
- **Pick:** **E3**. `export_catalog` (`backend/app/api/v1/exports.py:29-79`) already emits `kind` and `module` per asset as the owner's full household backup; `E1` silently omits user data if clothes ever existed, while `E2` reveals hidden count.
- **Strongest case against E3:** Violates `docs/plans/2026-12-05-p2-wardrobe-design.md` (D58's `exports` leak-site rule) and leaks mock-walk garments, `evidence_manifest`, `assertions`, and `audit_events` (`backend/app/api/v1/exports.py:32-78`).
- **Changes my mind:** Confirming mock garments exist on a live/shared export where zero-leakage overrides backup completeness.

**Q4 — Other surface gaps**
- **Plugins (`backend/app/api/v1/plugins.py:22,35-41`):** `_asset()` has no module or switch gate; `/plugins/expiry-tracker/assets/{asset_id}/…` routes read/mutate garments, and `classify` can flip `asset_kind.module` to `pantry`.
- **Locations & Relations (`backend/app/api/v1/locations.py:23-28`, `backend/app/api/v1/relations.py:33-38`, `backend/app/api/v1/assets.py:225-242`):** Gated only by `sg_locations_enabled`/`sg_relations_enabled`. When enabled with Wardrobe off, `relations_for_asset` on a general item's detail exposes linked garments.
- **Uninspected (`backend/app/main.py:64-78`):** `evidence`, `jobs`, `review_tasks`, `candidates`, `chat`, `enrich`, `planning`, `analytics`, `reminders` routers are mounted without a wardrobe gate; their implementations were not provided (`opinion`: `candidates`, `chat`, `enrich`, and `review_tasks` likely read/create `Asset` without `exclude_module`).
