# D65 — the food import writes the food kind; the 4 live items are repaired (plan, 2026-12-07)

Owner: *"D65 - O3"* (`docs/decisions/2026-10-30-session-approvals.md`). Decision text: `docs/reviews/2026-12-07-i88-d65-final.md`. Before W-a3.

## Facts (each with its source)

- The photo import picks its prompt from `settings.sg_prompt_category` (`reader.py:397`; default `"food"`, `config.py:52`). The prompt families are `food`, `medicine` and `cosmetics` (`backend/app/services/providers/prompts/`).
- The extractor's free-form sub-kind (`"dairy"`, `"snack"`…) becomes the candidate's `asset_type` (`candidates.py:705`). A split child takes its own item's `asset_type` (`candidates.py:1269-1313`). The committed item takes the candidate's (`candidates.py:885-893`). `asset_type` is a gated field, confirmed by the owner in review (`candidates.py:83-87`).
- The full AI item list stays on the candidate's proposal (`candidates.py:636-638`), so the sub-kind is not lost from the record if `asset_type` stops carrying it (`UNVERIFIED` that the proposal keeps `asset_type` per item; SG-394 checks it).
- `asset_kind.kind` falls back to `asset_type` when no classification is accepted, and `food_beverages` maps to `pantry` (`asset_kind.py:17-47`).

## Decisions in this plan (Architect, under D65; reviewed before SG-394 runs)

- **F1 — food only, and only for food items.** When the job's recorded `prompt_template_version` starts with `extract-food-` (`reader.py:215,324,475`; never the global setting, which can change before a re-run or split, D65-B) **and the item's own `category_proposed` is `food_beverages`** (an empty one keeps the raw kind, D65-B), every place where an extraction item's kind becomes a candidate's `asset_type` writes `food_beverages`. An item the extractor proposes as another category (for example a medicine photographed under the global food prompt, D65-A point 4) keeps its raw kind. The builder enumerates these places by criterion; expected: `candidates.py:705` and the split path. Medicine and cosmetics imports are unchanged (D65 names food). Applying the same rule to them is offered to the owner as a one-line improvement, not done.
- **F1 amended 2026-12-07 (Architect, before SG-394's packet; goes through the packet's second opinion).** The guard *"`category_proposed` is `food_beverages`"* never holds on real imports: the food prompt asks for an open slug with examples `"dairy"`, `"beverage"`, `"snack"` (`extract-food-v4.md:48-51`), and the live Milbona and UHT milk items carry `category_proposed = "dairy"` (`docs/worklogs/SG-384_inventory.md` item dumps). Read literally, SG-394 would change no real import. **The guard becomes:** the item has a non-empty `category_proposed` **and** that value does not resolve to a known category other than `food_beverages` through the existing alias table and category list (`app/plugins/expiry_tracker.py:197-213`, `CATEGORIES`; the lookup ignores the category's `active` flag). So `"dairy"`, `"snack"`, `"food"` → `food_beverages`; `"medicine"`, `"cosmetics"`, `"household"`, `"non-perishable"` → raw kind kept; empty → raw kind kept (D65-B point 2 still holds). An item with no `asset_type` keeps today's `"unknown"`.
- **F2 — the sub-kind stays on the proposal only.** No new field, no schema change.
- **F4 — the repair is a script, not `update_asset`.** `update_asset` writes an accepted `asset_type` fact as `source_type="user"` (`asset_service.py:121-124`, `assertion_service.py:15`), which would record the repair as the owner's choice (D65-B). SG-394 adds `backend/scripts/repair_food_kind.py` (shape of `backfill_asset_kind.py`: dry run by default, counts only, live write only with an explicit flag): for each item whose `asset_type` is `dairy` or `meat` and whose `asset_kind.source_assertion_id` is NULL, it sets `asset_type = food_beverages`, writes the `asset_type` fact with a non-user source the model accepts (the builder names it), records an audit event with actor `repair-d65`, and runs `refresh_asset_kind`, in one transaction. The classification rule reads classification facts only (`effective_kind.py`), so no classification becomes accepted.
- **F3 — nothing else moves:** `category_proposed` stays a proposal, the Pantry screen still lists accepted categories only (decision text), and `MODULE_FOR_KIND` is unchanged.

## Slices

| Slice | What | Who approves |
|---|---|---|
| **SG-394** build | F1 + F4's script (dry run on scratch only) + tests: a food import's candidate and committed item carry `food_beverages`, including a split child; an item proposed as another category keeps its raw kind; the `asset_kind` row says `pantry`; medicine and cosmetics are unchanged; the sub-kind is still on the proposal. Gate green. | L3 (D65) |
| SG-395 | Deploy rider (SG-391 shape, no migration) | L3 |
| **SG-396** live repair | App stopped, fresh backup, rehearsal on a copy. Items whose `asset_type` is `dairy` or `meat` **and** that have no accepted classification (expected 4, counts only) get `asset_type = food_beverages` through F4's script. Checks: `asset_kind` shows module `pantry` for exactly those; every other `asset`, `assertion` and `asset_kind` row is unchanged (checksums); app restarted, health. | **Owner first** (app database, a sensitive area) |

**What the owner will see after all three:** nothing different on the Pantry screen until each item's kind is accepted (decision text). The 4 items' kind label reads *Food & beverages* instead of *dairy* or *meat*, wherever the kind is shown. After W-a3, they stay inside Pantry's module.
