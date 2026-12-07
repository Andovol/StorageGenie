# D65 — the food import writes the food kind; the 4 live items are repaired (plan, 2026-12-07)

Owner: *"D65 - O3"* (`docs/decisions/2026-10-30-session-approvals.md`). Decision text: `docs/reviews/2026-12-07-i88-d65-final.md`. Before W-a3.

## Facts (each with its source)

- The photo import picks its prompt from `settings.sg_prompt_category` (`reader.py:397`; default `"food"`, `config.py:52`). The prompt families are `food`, `medicine` and `cosmetics` (`backend/app/services/providers/prompts/`).
- The extractor's free-form sub-kind (`"dairy"`, `"snack"`…) becomes the candidate's `asset_type` (`candidates.py:705`). A split child takes its own item's `asset_type` (`candidates.py:1269-1313`). The committed item takes the candidate's (`candidates.py:885-893`). `asset_type` is a gated field, confirmed by the owner in review (`candidates.py:83-87`).
- The full AI item list stays on the candidate's proposal (`candidates.py:636-638`), so the sub-kind is not lost from the record if `asset_type` stops carrying it (`UNVERIFIED` that the proposal keeps `asset_type` per item; SG-394 checks it).
- `asset_kind.kind` falls back to `asset_type` when no classification is accepted, and `food_beverages` maps to `pantry` (`asset_kind.py:17-47`).

## Decisions in this plan (Architect, under D65; reviewed before SG-394 runs)

- **F1 — food only, and only for food items.** When the prompt category is `food` **and the item's own `category_proposed` is `food_beverages` or empty**, every place where an extraction item's kind becomes a candidate's `asset_type` writes `food_beverages`. An item the extractor proposes as another category (for example a medicine photographed under the global food prompt, D65-A point 4) keeps its raw kind. The builder enumerates these places by criterion; expected: `candidates.py:705` and the split path. Medicine and cosmetics imports are unchanged (D65 names food). Applying the same rule to them is offered to the owner as a one-line improvement, not done.
- **F2 — the sub-kind stays on the proposal only.** No new field, no schema change.
- **F3 — nothing else moves:** `category_proposed` stays a proposal, the Pantry screen still lists accepted categories only (decision text), and `MODULE_FOR_KIND` is unchanged.

## Slices

| Slice | What | Who approves |
|---|---|---|
| **SG-394** build | F1 + tests: a food import's candidate and committed item carry `food_beverages`, including a split child; an item proposed as another category keeps its raw kind; the `asset_kind` row says `pantry`; medicine and cosmetics are unchanged; the sub-kind is still on the proposal. Gate green. | L3 (D65) |
| SG-395 | Deploy rider (SG-391 shape, no migration) | L3 |
| **SG-396** live repair | App stopped, fresh backup, rehearsal on a copy. Items whose `asset_type` is `dairy` or `meat` **and** that have no accepted classification (expected 4, counts only) get `asset_type = food_beverages` through `update_asset` (`asset_service.py:122-128`), which refreshes `asset_kind`. Checks: `asset_kind` shows module `pantry` for exactly those; every other `asset`, `assertion` and `asset_kind` row is unchanged (checksums); app restarted, health. | **Owner first** (app database, a sensitive area) |

**What the owner will see after all three:** nothing different on the Pantry screen until each item's kind is accepted (decision text). The 4 items' kind label reads *Food & beverages* instead of *dairy* or *meat*, wherever the kind is shown. After W-a3, they stay inside Pantry's module.
