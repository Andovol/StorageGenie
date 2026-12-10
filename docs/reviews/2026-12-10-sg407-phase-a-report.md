ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=50 exit=0 commit=d28c234fb505c5a1f57fd5c369870a3547703853 excluded=2813 inlined=21 inline_bytes=149133 inline_dropped=1 excerpts=2 excerpt_bytes=7907 denied=0
**Extra files in snapshot:** `docs/plans/2026-12-10-w-c-slicing.md` and 13 other unrequested files were inlined; none were used.

### 1. Photo & crop storage, API, and pitfalls
- **Accept & store:** Add `evidence_id` and `crop` to `GarmentCreate`/`GarmentPatch` (`backend/app/api/v1/wardrobe.py:28-45`). Link the photo via `asset_evidence` (`backend/app/models/evidence.py:8-14`), as `create_asset` does (`backend/app/services/asset_service.py:79-84`). Store `crop` via `upsert_assertion` (`backend/app/services/assertion_service.py:8-40`) under `plugin:wardrobe/crop`, matching `WARDROBE_FIELDS` (`backend/app/services/wardrobe.py:33-38`), and clear via `_clear_wardrobe_fact` (`backend/app/services/wardrobe.py:163-182`).
- **Return:** Include `evidence_id`, `crop`, and `sources["crop"]` in `_garment_to_dict` (`backend/app/services/wardrobe.py:79-104`).
- **Pitfalls if attached the obvious way:**
  1. Passing `evidence_ids` to `create_asset` invokes `resolve_display_name` (`asset_service.py:16-36,44`), which calls `_deterministic_display_name` when `display_name` is blank/omitted and persists the filename stem—breaking the rule that blank names stay empty (`docs/plans/2026-12-05-p2-wardrobe-design.md` § Fields).
  2. `create_asset` inserts `asset_evidence` (`asset_service.py:79-84`) without checking `Evidence` existence or `household_id`, risking cross-household links or post-flush FK errors instead of validate-first 422 (`services/wardrobe.py:54-76`).
  3. `upload_evidence` (`backend/app/api/v1/evidence.py:74-77`) reuses `Evidence` globally by `sha256` without filtering `household_id`, returning another household's row on identical bytes.

### 2. Validation & edit interaction
- **Photo:** Validate `Evidence` exists and matches `household_id` before writing (`services/wardrobe.py:68-75` pattern). *Opinion:* require `evidence_id` on create, reject `null` on patch, and require `media_type` (`models/evidence.py:25`) starting with `image/`.
- **Crop:** *Opinion:* validate finite non-bool floats with `0<=x<1`, `0<=y<1`, `w>0`, `h>0`, `x+w<=1`, `y+h<=1`; reject crop without a photo.
- **Edits:** *Opinion:* changing `evidence_id` on `PATCH` must clear `plugin:wardrobe/crop` unless a new `crop` is sent; `crop: null` clears the crop assertion; editing `crop` alone requires an existing photo.

### 3. Batching list reads
In `list_garments` (`services/wardrobe.py:319-334`), adding `plugin:wardrobe/crop` to `WARDROBE_FIELDS` batches crops in `_batched_wardrobe_values` (`services/wardrobe.py:107-129`). Fetch photos with one `asset_evidence` query on `asset_evidence.c.asset_id.in_(asset_ids)` (`models/evidence.py:8-14`).

### 4. Riskiest unverified premise
Assuming `POST /v1/evidence` gives a household-owned, crop-ready image: `evidence.py:74-77` reuses `sha256` across households, and *opinion:* neither `GET /v1/evidence/{id}` (truncated at `evidence.py:120`) nor `update_asset` (`asset_service.py` >110) was inspected—image serving, thumbnails, or EXIF rotation mismatch could invalidate stored crop coordinates.
