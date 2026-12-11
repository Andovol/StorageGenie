ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=31 exit=0 commit=bcd1427b7a11968e6a7daa9cca16011718424fbf excluded=2851 inlined=18 inline_bytes=125653 inline_dropped=1 excerpts=2 excerpt_bytes=15434 denied=0
Files read beyond the prompt list: none (`docs/worklogs/SG-413_report.md` and `docs/worklogs/SG-396r1_report.md` were not inlined).

**Option 1 — Do nothing (keep `category=food_beverages`)**
- **Owner sees:** Pantry stays at 1 item and "Not sorted yet: 3" (`frontend/src/routes/PantryPage.tsx:257-263`, `309`, `328`).
- **Cost:** 0 slices (drops W-c4 in `docs/plans/2026-12-10-w-c-slicing.md`).
- **Data changes:** None.
- **Strongest risk:** Pantry stays gated on `source_assertion_id IS NOT NULL` (`backend/app/api/v1/assets.py:406-412`), whereas Wardrobe uses `only_module` (`backend/app/api/v1/assets.py:285-288`, `backend/app/services/asset_kind.py:47-61`); `opinion:` keeping two list rules leaves `asset_type`-only Pantry items permanently hidden from Pantry.

**Option 2 — Ship W-c4 (`module=pantry`) as planned**
- **Owner sees:** Pantry jumps from 1 to 4 test items, while "Not sorted yet" still shows 3 (`frontend/src/routes/PantryPage.tsx:271-275`, `309`, `328`), because `only_module` checks `AssetKind.module` regardless of `source_assertion_id` (`backend/app/services/asset_kind.py:47-92`, `backend/app/services/effective_kind.py:58-90`).
- **Cost:** 1 slice (W-c4) + 1 deploy rider (`docs/plans/2026-12-10-w-c-slicing.md`, `AGENTS.md`).
- **Data changes:** None.
- **Strongest risk:** Visible contradiction between 4 Pantry items and "Not sorted yet: 3"; `opinion:` `expiryQuery` (`frontend/src/routes/PantryPage.tsx:266-270`) still passes `pantryCategory`, so those 3 items may stay absent from Use-Soon until expiry also switches.

**Option 3 — Align data or analytics first, then ship W-c4**
- **Owner sees:** Pantry shows 4 items (or 1 if re-typed) and "Not sorted yet" matches with no contradiction.
- **Cost:** `opinion:` 1 extra slice + rider to write accepted classifications or change analytics, plus W-c4 + rider; live DB writes require owner approval (`AGENTS.md`).
- **Data changes:** Adds accepted `plugin:expiry-tracker/classification` assertions and updates `asset_kind.source_assertion_id` (`backend/app/services/effective_kind.py:66-70`, `backend/app/services/asset_kind.py:64-92`), or changes analytics reads (`opinion`).
- **Strongest risk:** `opinion:` mutating live DB rows solely for test items, or masking why those 3 items lacked accepted classifications.

**Pick:** **Option 2.** Since live items are test items and Wardrobe uses `module=`, shipping W-c4 now unifies the list API with zero DB writes (`opinion`).

**What would change my pick:** Observing that `fetchExpiryStatus` (`frontend/src/routes/PantryPage.tsx:268`) breaks or mis-buckets those 3 items in Pantry, or finding that the 3 items are non-food test items mis-typed by the earlier repair (`opinion`) — either would shift me to Option 3.
