ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=53 exit=0 commit=3a550d629b21204b4da9404f728410110eff42e3 excluded=2738 inlined=14 inline_bytes=78134 inline_dropped=0 excerpts=5 excerpt_bytes=16353 denied=0
**Extra files read beyond the prompt's list:** `docs/reviews/2026-12-07-sg394-phase-a-prompt.md`, `AGENTS.md` (beyond first section), `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `docs/plans/2026-12-07-d65-food-kind-at-source.md`, `backend/app/services/providers/reader.py`, `frontend/src/modules/temporaryCategoryModuleMap.ts`.

**1. Food guard:**
Check that `analyzing["prompt_template_version"]` (`candidates.py:640`, split `version` at `1259-1325`) starts with `"extract-food-"` (`reader.py:54-56`), never `settings.sg_prompt_category` (`config.py:52`). Require non-empty `item.asset_type` (null stays `"unknown"` at `candidates.py:649`) and non-empty stripped `item.category_proposed` (`candidates.py:705,708,1305-1312`). Resolve `category_proposed` via `canonical_category` (`expiry_tracker.py:242-250`, using `_CATEGORY_ALIASES` at `201-215` and `CATEGORIES`): keep raw `asset_type` when it resolves to a category other than `"food_beverages"` (e.g., `"medicine"`, `"cosmetics"`, `"non-perishable"`), else write `"food_beverages"`. `opinion`: also keep raw `asset_type` if `item.asset_type` itself resolves to a non-food category in `_CATEGORY_ALIASES`/`CATEGORIES`, catching generic `category_proposed` values on non-food items.

**2. Repair script writes:**
Mirror `backfill_asset_kind.py:46-54,132-151` (dry-run default, `--apply`, `--allow-live`, `/data` and `storagegenie.db` refusal). Skip items where `asset.asset_type` is not `"dairy"` or `"meat"`, or where an accepted `CLASSIFICATION_FIELD` assertion exists (`effective_kind.py:79-82`; `asset_kind.py:43-45`). Per qualifying item in one transaction:
- Set `asset.asset_type = "food_beverages"`.
- Supersede any `review_state="accepted"` assertion for `field_path="asset_type"` (`"superseded"`, matching `assertion_service.py:16-22`) and insert an `asset_type` `Assertion` with `value_json='"food_beverages"'`, `review_state="accepted"`, and a non-`"user"` `source_type` (`opinion`: `"repair"` or `"system"` — accepted enum/DB values are unverified). Never write `CLASSIFICATION_FIELD` (`effective_kind.py:79-82`).
- Record an audit event with actor `"repair-d65"` (`opinion`, vs `"api"` in `assertion_service.py:34`).
- Call `refresh_asset_kind(db, asset)` (`asset_kind.py:30-60`) to write `kind="food_beverages"`, `module="pantry"`.

**3. Tests:**
No test files were provided, so existing tests that move are unverified (`opinion`: candidate/split/commit tests asserting raw food sub-kinds from `candidates.py:705,889,1305` will move). New tests must prove: (a) `extract-food-` + food/open `category_proposed` writes `food_beverages` on candidate, split child, committed `Asset`, and `asset_kind.module=="pantry"` while `proposal["ai_items"]` keeps the raw sub-kind (`candidates.py:733,742`); (b) empty or non-food `category_proposed` and `medicine`/`cosmetics` prompts preserve raw `asset_type`; (c) repair dry-run writes nothing, `--apply` skips non-`dairy`/`meat` and accepted-classification items, sets `source_type != "user"`, and enforces `/data` refusal.

**4. Unsuggested approach (`opinion`):**
Gate `food_beverages` using the already-resolved `google_type_path` (`candidates.py:722-729,741,1280-1328`) instead of open-vocabulary `category_proposed`.

**5. Riskiest unverified premise:**
That negative-matching `category_proposed` against `_CATEGORY_ALIASES` (`expiry_tracker.py:201-215`) isolates food: `extract-food-v4.md:48-51` requests open-vocabulary slugs, so unaliased non-food slugs (e.g., `"supplement"`, `"shampoo"`) will be coerced to `food_beverages` (`opinion`).
