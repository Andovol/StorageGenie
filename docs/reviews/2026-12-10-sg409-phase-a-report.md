ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=29 exit=0 commit=e0d07e5450de2c3dfd09f2d7479fab640d3854b2 excluded=2824 inlined=18 inline_bytes=107758 inline_dropped=0 excerpts=2 excerpt_bytes=8488 denied=0
Extra inlined files read beyond prompt list: `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/api/v1/evidence.py`, `backend/app/services/asset_service.py`, `backend/app/models/assertion.py`, `backend/app/services/effective_kind.py`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`.

**(1) Hand-built crop box (`opinion` — `frontend/package.json` confirms no crop library)**
Render the whole photo (`<img ref={imgRef}>`) inside a relative wrapper with `touch-action: none` (prevents touch scrolling from hijacking drags) and an overlay positioned from normalized `[0,1]` state (`{x,y,w,h} | null`). On `onPointerDown`, call `setPointerCapture(e.pointerId)` and listen for `onPointerUp`/`onPointerCancel` so out-of-bounds releases never stick. Convert client coordinates using live `imgRef.current.getBoundingClientRect()` on each move; storing fractions keeps window resizes invariant. Clamp coordinates to `[0,1]` with a minimum fraction (e.g., `w,h >= 0.05` so `w,h > 0` holds per `docs/plans/2026-12-10-w-c-slicing.md`). Disable drag/handles until `onLoad` (`naturalWidth > 0`). Keyboard: focusable box/handles (`.focus-ring` in `frontend/src/theme/tokens.css`) using `Arrow*` to move/resize (`Shift` adjusts step) plus a Reset button to clear back to `null`.

**(2) EXIF-upright fractions & jsdom proof**
Server thumbnails apply `ImageOps.exif_transpose` (`backend/app/services/evidence_service.py:122`). `Opinion`: browsers apply EXIF orientation by default (`image-orientation: from-image`), matching the server's upright frame. Jsdom (`frontend/vite.config.ts`) has no layout engine (`getBoundingClientRect()` returns zeros unless mocked) and neither decodes images nor applies EXIF (`opinion`), so jsdom only proves clamping, state, and pointer/keyboard logic with mocked rects. Cheapest real proof (`opinion`): one headless-Chromium check loading a rotated-EXIF JPEG via `/v1/evidence/{id}/thumb/512` (`backend/app/api/v1/evidence.py`) and verifying rendered box proportions/coordinates match the transposed image.

**(3) Page states (`opinion` on UI details except cited code)**
- **Probe loading** (`GET /v1/wardrobe/palette`, `backend/app/api/v1/wardrobe.py`): neutral loading text, no premature form or 404.
- **Probe 404** (`wardrobe.py` when `sg_wardrobe_enabled` is false): *not found* page (`2026-12-10-w-c-slicing.md`), no Wardrobe hints.
- **Probe other error** (5xx/network): `role="alert"` with retry (`CapturePage.tsx` pattern).
- **No household**: match `frontend/src/routes/CapturePage.tsx` (`role="alert"` on error; `"No household available — seed the database first."` when empty).
- **Uploading**: disable picker/controls and show uploading status.
- **Upload 413 / 422**: `evidence.py` raises 413 (20 MB cap, `backend/app/config.py`) and 422 (invalid file/household); show `role="alert"` with parsed detail (`parseRfc9457`), clear over-size vs invalid-file message, and retry.
- **Upload done**: upright whole photo + crop box (default `null`), holding `{evidence_id, crop}`.

**(4) Reuse**
Add `/wardrobe/add` to `frontend/src/App.tsx` `<Routes>` only (keep out of `NAV_DESTINATIONS`); reuse `useHouseholdContext`, `PageContainer variant="form"`, `THEMED_CONTROL_CLASS`/`CONTROL_STYLE` (`CapturePage.tsx`); `buildUrl`, `parseRfc9457`, `uploadEvidence` (`frontend/src/api/client.ts:20-200`); `tokens.css` (`--paper`, `--ink`, `--line`, `--primary`, `.focus-ring`, `.sg-paper-control`, `.file-pick:focus-within`, `.page-header`).

**(5) Riskiest unverified premise (`opinion`)**
`apiGet` and `uploadEvidence` (`client.ts:20-200`) throw `Error(message)` without HTTP status, blocking clean `404` vs `5xx` probe handling and `413` vs `422` upload branching unless status is exposed. Also, `config.py` allows `image/heic`/`image/heif`, which `<img>` cannot decode natively—previewing `/v1/evidence/{id}/thumb/512` (`image/jpeg`, `evidence_service.py`) avoids blank images.
