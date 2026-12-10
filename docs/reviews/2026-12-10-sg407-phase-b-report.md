ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=44 exit=0 commit=7c45e27216a4b009ee2e181f52562ac20b38260e excluded=2813 inlined=20 inline_bytes=129862 inline_dropped=0 excerpts=3 excerpt_bytes=10796 denied=0
**Extra files read:** `backend/app/services/evidence_service.py`, `backend/app/config.py`, `docs/plans/2026-12-05-p2-wardrobe-design.md`.

**1. Strongest case against the pick**
Keeping old `asset_evidence` rows (`backend/app/models/evidence.py`) while storing the active photo in `plugin:wardrobe/photo` creates two diverging sources of truth: `asset_evidence` accumulates multiple linked photos while the assertion picks one (`opinion`: downstream readers of `asset_evidence` may show stale photos). Making `evidence_id` optional conflicts with `docs/plans/2026-12-05-p2-wardrobe-design.md` (§ Fields: Photo required) and forces `PATCH {"crop": ...}` to verify photo presence at runtime. Bypassing `create_asset`'s `evidence_ids` (`backend/app/services/asset_service.py`, `resolve_display_name`) avoids filename-stem naming, but (`opinion`) couples `wardrobe.py` to `asset_evidence` table inserts instead of adding an option to `resolve_display_name`.

**2. Unverified premises challenged**
- **G1(4) `expected: none` (`UNVERIFIED`):** `backend/tests/test_sg405_wardrobe_patch.py` after line 80 and `test_sg403*` are not inlined; any exact response-key or `WARDROBE_FIELDS` assertion outside G1(4) triggers a G4 `STOP`.
- **C3 text-file upload:** `_detect_media_type` (`backend/app/services/evidence_service.py`) rejects `text/plain` with 422 (`media_type_mismatch`); `POST /v1/evidence` only accepts image types and `%PDF` (`application/pdf`).
- **Gate count/budget (`UNVERIFIED`):** 930 tests and ≈600 s are unmeasured for SG-407.

**3. Builder walk & STOPs**
- **Scope/gate:** Within ceiling unless G1(4) misses an affected test, which forces `Verification: STOPPED — gate = <test id>`.
- **C1–C7:** `upload_evidence` (`backend/app/api/v1/evidence.py`) needs a `content_type` matching magic bytes (`image/png`, `_detect_media_type`). `asset_evidence` composite PK (`asset_id`, `evidence_id`) refuses duplicate link rows—safe in C4 (new id), while re-patching the same id needs G3's skip-if-exists guard. **C3 fails/stops** on uploading a text file (must upload `%PDF` or seed `Evidence` directly). C1, C2, C3-I104 (`upload_evidence` global `sha256` reuse), C5 (`_batched_wardrobe_values`), C6 (`_write_patch_facts` three `assert`s), and C7 (`_require_wardrobe_enabled`) hold; C4's `version` increment on crop-only patch relies on `update_asset` (`asset_service.py` >110, uninspected).
- **1100 s / scratch / receipt:** 1100 s stops new work; `rm -rf output/SG-407-scratch` matches `AGENTS.md` (`output/dispatch` untouched); receipt uses `refs/notes/storagegenie-coder-reports` and stops only on a refused `git push`.

**4. Settling observation**
Inspect `test_sg403*`, `test_sg405_wardrobe_patch.py` past line 80, and `update_asset` in `asset_service.py`, and test `POST /v1/evidence` with `%PDF` versus text bytes.
