ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=46 exit=0 commit=b4883cd105eb8d10a3ed8aedbba57bf5aa8b8c28 excluded=2738 inlined=21 inline_bytes=137830 inline_dropped=0 excerpts=4 excerpt_bytes=13061 denied=0
**Extra files read beyond prompt list:** `docs/reviews/2026-12-07-sg394-phase-b-prompt.md`, `AGENTS.md` (full), `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `docs/reviews/2026-12-07-i88-d65-final.md`, `backend/app/services/providers/reader.py`, `backend/app/services/providers/prompts/extract-food-v4.md`, `backend/app/services/effective_kind.py`, `backend/app/services/asset_kind.py`, `docs/reviews/2026-12-07-sg394-phase-a-prompt.md`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `backend/tests/test_sg385_asset_kind.py`, `backend/app/api/v1/candidates.py`.

**1. Strongest case against the pick:**
- **False-positive coercion:** `extract-food-v4.md:30-51` asks for open slugs on `asset_type` and `category_proposed`, while `_CATEGORY_ALIASES` (`expiry_tracker.py:197-213`) covers only 15 aliases across 6 `CATEGORIES`. Any unaliased non-food slug (`"shampoo"`, `"supplement"`, `"pet food"`) under `extract-food-` passes both non-food checks and is written as `food_beverages`.
- **Split truth in repair:** G4 sets `asset.asset_type = "food_beverages"` and calls `refresh_asset_kind` (`asset_kind.py:29-61`), which writes `kind="food_beverages"` and `module="pantry"` (`effective_kind.py` `kind_and_winner` falls back to `asset.asset_type` when no classification is accepted). Yet G4 inserts only a `proposed` `asset_type` assertion (`source_type="repair:d65"`). `opinion`: the catalog/module behaves as repaired while the assertion still claims unreviewed proposal status.

**2. Unverified premises & load-bearing facts:**
- `candidates.py:83-87`, `870-965`, `1411` are missing: we could not verify that commit always writes `asset_type` as `"proposed"`, how `_extraction_value_field`/`_review_state_for` work, or how `split_candidate` forwards `prompt_template_version`.
- `backend/app/models/` (`asset.py`, `assertion.py`, `asset_kind.py`), `expiry_tracker.py:1-184`, `audit_service`, and `backend/tests/` are missing: whether `Asset` uses `TimestampMixin` (`base.py:20-28`), allowed `source_type` values, `CATEGORIES` keys, and which old tests move are unverified.
- Why the 4 live items carry `"dairy"`/`"meat"` (`"meat"` is absent from `extract-food-v4.md`) and whether any `backend/app` reader branches on `source_type` are unverified (`2026-12-07-i88-d65-final.md`).

**3. Builder walk & STOPs:**
- **STOP triggers:** G1(c) stops before G4 if any `source_type` reader shows or counts `"repair:d65"` as owner-confirmed; G1(d) stops/fixes product if an old test fails outside the rule; A8 stops on refused `git push` or `HEAD != origin/automation`.
- **Scope/permissions/scratch/receipt:** Scratch under `output/SG-394-scratch/` obeys `AGENTS.md` (`/tmp` denied, `output/dispatch` untouched); `expiry_tracker.py` is read-only; receipt uses `refs/notes/storagegenie-coder-reports` (`AGENTS.md`, Packet §Report); no live DB is touched (`AGENTS.md` sensitive-area rule respected).
- **Order/ORM hazards:** G0 exports `PYTEST_ADDOPTS=--basetemp=.../output/SG-394-scratch/pytest`, so G5 must run before `rm -rf output/SG-394-scratch` (A6) or pytest recreates scratch. `TimestampMixin` (`base.py:20-28`) auto-bumps `updated_at` on modified `Asset` rows.

**4. Observation that settles disagreement:**
Inspecting `candidates.py:83-87,870-965`, the `rg -n 'source_type' backend/app` output, and the 4 live items' `category_proposed`/`google_type_path`/assertion rows settles commit state, `repair:d65` safety, and real false-positive rates.
