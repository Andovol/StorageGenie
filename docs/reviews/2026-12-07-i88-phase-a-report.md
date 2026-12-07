ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=52 exit=0 commit=497acacfc7ff7d5e0702adbd92a6eb59f1f07ae3 excluded=2728 inlined=11 inline_bytes=74807 inline_dropped=0 excerpts=2 excerpt_bytes=7862 denied=0
**Additional files read:** `docs/reviews/2026-12-07-i88-phase-a-prompt.md`, `AGENTS.md` (beyond first section), `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/plugins/expiry_tracker.py`.

**1. Which option, and why?**
**O3 (fix at source + repair live rows)** (`opinion`). `extract-food-v4.md:3` declares `category: food_beverages` and `extract-food-v4.md:34-35,49-50` delegates canonical category mapping downstream, yet `candidates.py:705,893` writes raw `item.asset_type` (`"dairy"`, `"meat"`) to `Asset.asset_type` while `candidates.py:961-965` excludes `CLASSIFICATION_FIELD`, causing `refresh_asset_kind` (`asset_kind.py:41-42`) to miss `MODULE_FOR_KIND["food_beverages"]` (`asset_kind.py:18`). O1 repeats the gap on every food import; O2 chases an open vocabulary (`extract-food-v4.md:33-34`) and leaves `kind` non-canonical for `CATEGORIES` (`expiry_tracker.py:167`); O4 hides 4/7 live items permanently under W-a3 (`docs/reviews/2026-12-07-i88-context.md`).

**2. Cost/risk to owner's data:**
- **O1:** Zero DB risk, but burdens the owner on all future food imports (`candidates.py:705`); `classify_asset` (`expiry_tracker.py`) also triggers expiry-date/task resolution.
- **O2:** Risk of slug collisions or missed slugs in `MODULE_FOR_KIND` (`asset_kind.py:17-25`); `kind` (`effective_kind.py:69-99`) stays `"dairy"`/`"meat"`, mismatching `PANTRY_CATEGORY` (`temporaryCategoryModuleMap.ts:14`) (`opinion`).
- **O3:** Modifies the live `app database` (sensitive area in `AGENTS.md`, requiring owner sign-off and backup). Overwriting `Asset.asset_type` loses sub-kind detail unless stored elsewhere; writing `CLASSIFICATION_FIELD` directly bypasses review and must stay consistent with `classify_asset` (`expiry_tracker.py`) (`opinion`).
- **O4:** No write risk; silently excludes 4/7 live items from Pantry and W-a3 surfaces (`docs/reviews/2026-12-07-i88-context.md`).

**3. Prerequisites before W-a3:**
- Food imports resolve to `module="pantry"` at commit (`candidates.py:893,965`; `asset_kind.py:18,42`).
- The 4 live food rows are repaired in `asset_kind` after backup and owner approval (`AGENTS.md`).
- Non-food items (`medicine`, `unknown`) stay `module=None` and garment keys (`asset_kind.py:19-24`) remain isolated.

**4. Unlisted option (O5):**
Derive `module="pantry"` inside `refresh_asset_kind` (`asset_kind.py:28-56`) from extraction provenance (`prompt_template_version` in `candidates.py:640,705`, matching `extract-food-v4.md:3`), keeping `Asset.asset_type` (`"dairy"`, `"meat"`) intact without auto-accepting `CLASSIFICATION_FIELD` (`opinion`). Requires re-running `refresh_asset_kind` on the 4 live rows.

**5. Riskiest unverified premise:**
That W-a3 filters strictly on `asset_kind.module` rather than `effective_kind == "food_beverages"` (`temporaryCategoryModuleMap.ts:14`), AND that the 4 live items originated from `extract-food-v4` rather than manual entry or another prompt (`config.py:48`).
