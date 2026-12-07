ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=57 exit=0 commit=f9c8b98ad85ae16a3ed3d7ef01941913aec410e1 excluded=2759 inlined=14 inline_bytes=122637 inline_dropped=0 excerpts=1 excerpt_bytes=4105 denied=0
**Files read beyond the prompt's list:** None (`docs/worklogs/SG-384_inventory.md` was not provided in the snapshot; `docs/packets/SG-397-wa3a-module-filter.md` was not read).

**(1) Is rule P1 right?**
Yes. `backend/app/services/asset_kind.py:17-25` maps only `food_beverages` to `"pantry"` and the six garment types (`top`, `jacket`, `bottom`, `one-piece`, `shoes`, `accessory`) to `"clothing"`; every other kind maps to `module = None` (`:41`). Because `expiry_engine.py` and `plugins.py` cover non-pantry categories (such as medicine and other expiry-tracked items) that carry `module = None`, filtering to `module == "pantry"` would break existing surfaces. Excluding `module == "clothing"` while keeping `module IS NULL` and missing `asset_kind` rows preserves current behavior for non-clothing items. Caveat (`opinion`): if a garment (`asset_type="top"`) later receives an accepted classification (e.g., `food_beverages` or `non_perishable`), `refresh_asset_kind` (`asset_kind.py:28-55`) overwrites `module`, so it would reappear.

**(2) Sites listing items (`file:line`):**
- **Expiry status:** `backend/app/services/expiry_engine.py:238-257` (`compute_status`, querying `Asset` at `:252-257`), called by `backend/app/api/v1/plugins.py:69-91` (`read_status`).
- **Missed by plan (check needed):** `backend/app/api/v1/plugins.py:95-117` (`read_opened_countdown`, calling `opened_countdown.compute_opened_countdown` at `:117`). `opened_countdown.py` is not in the snapshot (`opinion`: likely queries active `Asset` rows on the expiry plugin and should be audited).
- **Reminders list:** `backend/app/api/v1/reminders.py:68-97` (`list_reminders`, `db.query(Reminder).join(Asset, ...)` at `:81-90`).
- **Reminder creation:** Not in the provided files (`reminders.py:6` says the Expiry page is the sender; `:20` imports `app.services.reminders.service`, which is not in the snapshot).
- **Planning:** `backend/app/services/planning/service.py:104-188` (`build_catalog`, querying `Asset` at `:111-116`). Lines outside `90-190` were not provided.

**(3) Building the filter to keep missing `asset_kind` rows:**
A bare `outerjoin` with `AssetKind.module != "clothing"` drops both `module IS NULL` and missing-row items because SQL `NULL != 'clothing'` is `UNKNOWN`. Instead, use either:
- `~exists().where(AssetKind.asset_id == asset_id_col, AssetKind.module == module)` (`NOT EXISTS`), or
- `outerjoin(AssetKind, AssetKind.asset_id == asset_id_col)` plus `or_(AssetKind.module.is_(None), AssetKind.module != module)`.

`opinion`: `NOT EXISTS` is safer across `db.query(Asset)` and `db.query(Reminder).join(Asset, ...)` because it cannot alter join cardinality or collide with existing joins.

**(4) Riskiest unverified premise:**
That the plan's leak list (from unseen `SG-384_inventory.md`) is complete—specifically that reminder creation (`app.services.reminders.service`) and `plugins.py:95-117` (`/opened`) cannot leak garments, and that all items carry accurate `asset_kind` rows (an unbackfilled garment with no row bypasses the filter).
