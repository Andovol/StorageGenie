# SG-394 audit — D65: a food import writes the food kind; repair script on scratch (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag.** Engine 717 s (16:00:41Z–16:12:38Z) against ≈950 s expected; well under the 1,100 s stop. Gate **896 passed, 0 failed, 2 deselected** = 879 + 17 new, exact. `ruff` clean.

**Checked by me, not taken from the report:**
- **Product diff** (`git diff 9737d60a..HEAD -- backend/app`): only `candidates.py` — two helpers (`_resolves_to_non_food_category`, `_food_kind_value`) and their two calls, at `build_candidate_from_extraction` and `_split_child_fields`. Matches packet G3 line by line: recorded template version only, non-empty `category_proposed`, both the proposal and the item's own `asset_type` checked against non-food categories, `active` ignored, null kind stays null. Nothing else under `backend/app`.
- **Repair script selection** (`backend/scripts/repair_food_kind.py:86-105`): exact `dairy`/`meat`, skips a set `source_assertion_id`, skips an accepted `asset_type` row as owner-confirmed; one transaction with rollback (`:121-171`); `source_type="repair:d65"`, `review_state="proposed"`; never calls `update_asset`/`upsert_assertion`.
- **Old tests:** none moved. The builder showed every food fixture that asserts a raw kind has no `category_proposed`, so the rule keeps the raw kind — consistent with the zero-failure gate.

**Deductions:** −3 the report's "≈640 s" is from its own stamps, not the engine window (717 s), and its A8 section repeats the diff instead of the publish block; −1 the script selects an item that has no `asset_kind` row at all (none exist live after B2, so harmless; noted for SG-396's rehearsal).

**For SG-396 (live repair, owner first):** the live candidates are expected to be the 4 items with a proposed `asset_type` of `dairy`/`meat` (`SG-384_inventory.md` dumps show proposed rows with `source_type="deterministic"`); the rehearsal on a copy must print `selected=4 skipped_owner_confirmed=0`, or stop.

**Known limit (SG394-B, accepted):** an unaliased non-food slug such as `shampoo` under the global food prompt becomes `food_beverages`; the kind stays a proposal.

`slowest_waste`: none.
