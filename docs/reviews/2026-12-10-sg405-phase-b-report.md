ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=69 exit=0 commit=bf05f2f616ed066a60806abb4c3c6bc7c0e4335a excluded=2803 inlined=21 inline_bytes=143485 inline_dropped=0 excerpts=2 excerpt_bytes=20105 denied=0
Extra files read: `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/api/v1/locations.py`, `backend/app/models/assertion.py`, `backend/app/services/effective_kind.py`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `frontend/src/theme/tokens.css`.

**(1) Case against the pick**
Filtering only `_apply_asset_filters` (`assets.py:252-298`) leaves `POST /v1/assets`, `GET /v1/assets/{id}` (`assets.py:608-610`), and `/v1/export` (`test_sg399_module_param.py` `test_e1`) open: creating `asset_type="top"` via `POST /v1/assets` hides it from list/facets immediately while keeping it readable by ID. Also, `PATCH /v1/wardrobe/garments/{id}` omits optimistic concurrency (`asset_service.py:117` delegates it to the API layer; `api/v1/wardrobe.py` checks no version).

**(2) Unverified premises, challenged**
- **Phase A (4):** SG-402's live counts (`NULL=3, pantry=4`) are unverified (`.review-exclude` hides `docs/worklogs/SG-*`). Even with zero live clothing rows, `POST /v1/assets` and unshown routes remain unguarded. `opinion`: leaving `GET /v1/assets/{id}` open is harmless only while `sg_wardrobe_enabled=False`, assuming no `POST /v1/assets` clothing items.
- **Unseen tests & `audit_service`:** Only `sg399`/`sg403` tests are visible; `test_sg369_effective_kind.py` (cited in `test_sg399_module_param.py`), the ~919-test gate, `assets.py:1-251`, and `audit_service.record` (must not commit) are unverified.

**(3) Builder walk of SG-405 & STOPs**
- **Goal vs. scope ceiling:** Edits are capped at 4 product files (`_apply_asset_filters` only in `assets.py`), `test_sg405_wardrobe_patch.py`, and G1(4) tests. Any unexpected G4 failure outside G1(4) cannot be edited under G3 and forces a STOP.
- **P1–P10:** Pre-G3, P1 hits `405` (`GET`-only `read_garment` path in `api/v1/wardrobe.py` skips the router dependency) and P8 raises `AttributeError` (`update_garment` missing, not an assertion/404/405 failure). Post-G3, P1–P10 hold if `audit_service.record` only flushes.
- **Fixtures:** In `test_sg399_module_param.py`, `test_c1`–`test_c3` break with the switch off and need `sg_wardrobe_enabled=True`; `test_c4` (`module=None`) and `test_e1` (`/v1/export`) already pass.
- **1100 s stop:** `opinion`: tight; four pytest runs (fail, pass twice, 919-test gate with 900 s hang bound) risk hitting 1100 s before G4 finishes.
- **Scratch & receipt:** `output/SG-405-scratch/` avoids `/tmp` (SG-263) and requires exact `rm -rf output/SG-405-scratch` before clean `git status`. Receipt assumes fresh report `HEAD` has no prior note and `origin/automation` pushes cleanly.

**(4) Settling observation**
Inspecting `audit_service.py` (no commit) plus running G1(4)'s `rg` across `backend/tests` and the 919-test gate with `_apply_asset_filters` active settles all disagreement.
