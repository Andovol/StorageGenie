ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=62 exit=0 commit=45566915edd72d7af05ee8990061349765c9e8cc excluded=2712 inlined=19 inline_bytes=145241 inline_dropped=3 excerpts=4 excerpt_bytes=12422 denied=0
**Files read beyond prompt:** `AGENTS.md` (beyond first section), `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/models/assertion.py`, `backend/app/services/analytics/service.py`, `backend/app/services/chat/service.py`, `backend/app/services/planning/service.py`, `backend/app/services/expiry_engine.py`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `frontend/src/modules/temporaryCategoryModuleMap.ts`.

**1. Case against the pick**
- `_category_asset_ids` (`assets.py:376-411`) stays on `Assertion` with no ordering or newest-only rule: it reads all `accepted` classifications and matches any row with `category == category`. Reclassifying an item from `food_beverages` to `medicine_pharma` leaves it matching `?category=food_beverages` while `kind` and `?kind=` show `medicine_pharma`; SG-391's 7-file list omits `assets.py`, leaving this unfixed.
- `expiry_engine.py:185-196,225` reads `accepted` classifications directly, keeping a second `accepted` reader that can diverge from `asset_kind`.
- Keeping `analytics`/`chat`/`planning` on `proposed` classifications preserves catalog-vs-stats disagreement (`2026-12-06-w-a2-slicing.md`). *Opinion:* narrowing D58 before D64 owner sign-off risks unapproved scope drift.

**2. Unverified premises challenged**
- **Writers:** `SG-384_inventory.md`, `asset_service.py`, `candidates.py`, and `expiry_tracker.py` were not inlined; SG-389 marks `asset_service.py:86,128`, `candidates.py:968`, `expiry_tracker.py:650` `UNVERIFIED`.
- **Missing code:** `assets.py:1-195,213-269,346-373` were not inlined, leaving `_asset_to_dict`'s signature (whether it takes `db`), unused imports after removing `kind_from_assertions`, and `asset_facets` routing unverified.
- **State & tests:** SG-388's "7 rows, parity 0", the ≥849 gate baseline, `opened_countdown.py`, and whether any old test asserts `json_extract` in `effective_kind_expression()` could not be checked.

**3. Builder walk of SG-389 & STOPs**
- **Permissions & scratch:** Contract folder and `/tmp` are denied (`AGENTS.md`); G0 routes scratch/DB/pytest to `output/SG-389-scratch/`. Scope ceiling omits `git add`/`commit` from "Authorised runtimes" despite requiring commits.
- **G1 STOP:** Any kind-changing hit lacking `refresh_asset_kind` stops G2; G1 is labelled "read-only" yet writes `docs/worklogs/SG-389_writers.md`.
- **G2(e) contradiction:** Deleting `asset_kind` on an item with an accepted classification fails before G3 (assertion wins over `asset_type`), yet G2 requires `(e)` to pass before G3—forcing `(e)` onto an unclassified item only.
- **G4/A4 conflict (*opinion*):** If an old test asserts `json_extract` (`assets.py:307`), A4 forbids `json_extract` while G4 forbids editing old tests.
- **Receipt & A8 paradox:** `AGENTS.md` `{{RECEIPT_CMD}}` requires reading the note back from the server; SG-389's `Publish` never reads it back after `git notes add`. Worse, A8 requires quoting `HEAD == origin/automation` post-push and ending with `Verification: PASS`, impossible inside a pre-push report commit without re-committing and breaking `HEAD == origin/automation`.

**4. Settling observation**
Owner's D64 decision on `proposed`/Pantry, running G1's writer `rg`, reading `SG-384_inventory.md` and full `assets.py`, and testing reclassified items on `?category=`.
