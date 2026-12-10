# SG-405 audit — W-b2: garment edit, one commit, catalog hides clothing while switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag.** Engine 565 s by the wrapper (20:35:43Z–20:45:08Z), 464 s by the builder's stamps, against ≈750 s expected. Gate **930 passed, 0 failed, 2 deselected** = 919 + 11 new, exact. `ruff` clean. Publish verified by me: `origin/automation` = `3368371b` = local HEAD, note `Dispatch-ID: SG-405` present.

**Checked by me, not taken from the report** (`git diff 6d50728d..HEAD -- backend/app backend/tests/test_sg399_module_param.py`, read whole):
- `asset_service.py`: `commit: bool = True` on `create_asset` and `update_asset`; `False` flushes; nothing else changed. The two existing callers (`assets.py:104`, `:652`) unchanged — default commit.
- `wardrobe.py`: create passes `commit=False`, one commit; `update_garment` validates every field first (part/colour not null, palette, size ≤ 12, wearer of this household), one `update_asset(..., commit=False)` (so the kind moves through `refresh_asset_kind` and `version` goes up once), facts set by `upsert_assertion` or cleared by superseding with none new (+ audit), one commit. `version` added to the response (additive).
- Router: `PATCH` with `exclude_unset`, `If-Match` checked before any write (422 non-integer, 409 mismatch, as `patch_asset`), empty body 422, 404 for non-garment / other household / switch off (router dependency).
- `assets.py` `_apply_asset_filters`: switch off → `exclude_module(..., "clothing")`, one place for list and every facet dimension; `settings` read at call time.
- `test_sg399_module_param.py`: fixture turns the switch on, nothing else (the named expected update).
- P9 (`test_sg405_wardrobe_patch.py:371-391`) asserts each facet map exactly with the switch off, keeps a no-kind item, and restores the garment with the switch on.

**Deductions:**
- −3 three bare `assert` statements in product code (`_write_patch_facts`) used for type narrowing; they vanish under `python -O`. Harmless here — validation guarantees the value — but product code should narrow with an `if`.
- −2 G1 (4) names `test_c4` as breaking, but the fix went on the shared fixture, so whether c4 really failed with the switch off was never shown (Phase A said it would pass).

**Known limits (reviewed SG405-B, not adopted, re-check before the switch flips):** `GET /v1/assets/{id}`, exports and `POST /v1/assets` still see clothing items with the switch off; no clothing-module item is live (SG-402).

`slowest_waste`: none.
