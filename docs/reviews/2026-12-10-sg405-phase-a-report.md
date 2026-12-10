ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=74 exit=0 commit=e09380b5f80f963d7e99920ae272878f4b0858b5 excluded=2803 inlined=22 inline_bytes=127654 inline_dropped=1 excerpts=2 excerpt_bytes=20105 denied=0
Extra files read beyond the prompt list: `backend/app/config.py`, `backend/app/api/v1/locations.py`, `backend/app/models/assertion.py`.

**(1) Building (a), (b), (c) & current commits**
`db.py:30-38` uses `autocommit=False`; `upsert_assertion` (`assertion_service.py:34`) and `refresh_asset_kind` (`asset_kind.py:79,96`) only `flush()`. Commits occur in `create_asset` (`asset_service.py:105`), `update_asset` (`asset_service.py:137`), and `create_garment` (`wardrobe.py:149`).
- **(a) Edit:** Add `PATCH /wardrobe/garments/{garment_id}` behind `_require_wardrobe_enabled` (`api/v1/wardrobe.py:20-25`). Load via `only_module(..., "clothing")` (`wardrobe.py:191-203`), validate supplied fields (`wardrobe.py:53-82`), pass `part`/`display_name` to `update_asset(..., commit=False)` (`asset_service.py:110-139`, which calls `refresh_asset_kind` at `:125-126`), call `upsert_assertion` for wardrobe fields, then `db.commit()`.
- **(b) Atomic create:** `create_garment` commits twice (`asset_service.py:105`, `wardrobe.py:149`), leaving an orphan asset if fact writes fail. Add `commit: bool = True` to `create_asset` and `update_asset`; pass `commit=False` from `create_garment` so one `db.commit()` (`wardrobe.py:149`) finishes all writes.
- **(c) Catalog hiding:** `list_assets` (`assets.py:412`) and `asset_facets` (`assets.py:331-383,553`) share `_apply_asset_filters` (`assets.py:252-298`). When `not settings.sg_wardrobe_enabled` (`config.py:65`), apply `exclude_module(query, Asset.id, "clothing")` (`asset_kind.py:30-47`) there.

**(2) Absent vs. cleared fields**
Use `payload.model_dump(exclude_unset=True)` (`locations.py:46-60,164`): omitted keys are absent; keys sent as `None` are cleared (`422` for required `part`/`colour`).
- `display_name`: `update_asset` (`asset_service.py:118-122`) sets `Asset.display_name = None` and calls `upsert_assertion(..., None)` (`value_json="null"`, `assertion.py:21`).
- Optional wardrobe assertions (`colour2`, `size`, `wearer_id`): either mark the active `"accepted"` row `"superseded"` (+ audit) with no new row—matching `create_garment` (`wardrobe.py:134,143-148`)—or call `upsert_assertion(..., None)` and fix `_matches_filters` (`wardrobe.py:167-169`), which currently treats `(None, source)` as assigned (`wearer_val is not None`).

**(3) Breaking tests**
In `backend/tests/test_sg399_module_param.py` (`sg_wardrobe_enabled=False`):
- `test_c1_module_filters_by_table` (`:112-127`): `module="clothing"` and `plain` omit `garment`.
- `test_c2_module_combines_with_other_filters` (`:130-147`): `module="clothing"` omits `archived_garment`.
- `test_c3_module_narrows_facets` (`:150-165`): `module="clothing"` and `plain` facets drop `top`/garment counts.
(`test_c4` passes since `garment`'s `module` is `None`; `test_e1` hits `/v1/export`.) `opinion`: any unshown catalog/facet test using garment `asset_type`s with the flag off also breaks.

**(4) Riskiest unverified premise**
`opinion`: Assuming hiding `GET /v1/assets` and `/v1/assets/facets` suffices without checking unshown routes (`POST /v1/assets`, `GET /v1/assets/{id}` at `assets.py:608-610`, `PATCH` version concurrency noted at `asset_service.py:117`), and assuming no existing household item uses a garment `asset_type` (`top`, `shoes`, `accessory`, etc.) that `exclude_module` would silently hide when the switch is off.
