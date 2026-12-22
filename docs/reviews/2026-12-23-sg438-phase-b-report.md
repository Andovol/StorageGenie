ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=124 exit=0 commit=09157a8915d1c1bdc32482aeefc70ae5836170e2 excluded=3026 inlined=12 inline_bytes=146439 inline_dropped=4 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=2 denied=0
**Files read beyond the prompt's list:** `docs/reviews/2026-12-23-sg438-phase-b-prompt.md`, `frontend/src/theme/tokens.css`, `frontend/src/routes/CapturePage.tsx`, `CLAUDE.md`, `.review-include`, `backend/app/config.py` (`sg432-side-panel` and `ChoiceGroup.tsx` not provided).

**1. Strongest case against the pick**
On a 375 px phone, the pick forces a 230 px band (`G3`) while keeping `CropBox` behind *Edit crop*, leaving N9 *"not fully"* met (`Why this exists`). It also turns `Add a photo` into a 230 px box (`WardrobeAddPage.tsx:318-323`) and hides empty `Second colour` swatches behind an `Add` button (`:410-444`), trading compactness and single-tap swatch clearing for add-page parity. *Opinion:* keeping `Add a photo` compact and `Second colour` inline would suit editing better; measuring rendered phone height and tap counts against `SG-425_report.md` in a browser would settle it.

**2. Builder walk — STOPs**
- **Contradictions:** Minor only: `N2` cites `230 px` without `G3`'s `420 px` at `>=640 px`; `G5` puts `Add a photo` inside a `margin-top: 12 px` row with no band above it.
- **Cannot pass / cannot fail:** Layout checks (`Y2` band heights, `Y5` `230 px` box, `Y8` 375 px two-column fit, `D-h`) cannot be verified in jsdom (`A7`). `Y1–Y9` all fail on BASE overall, though `Y4` (same input across *Edit crop*/*Done*, no `capture`) and `Y5` (error sentence + *Change photo*) already pass on BASE (`WardrobeEditPage.tsx:221-238,292-296`).
- **States with no rule:** (a) New upload sets `cropEditing=true` (`WardrobeEditPage.tsx:176`), then `onError` sets `photoError=true`: line 242 shows `CropBox` alongside the error, clashing with `D-d` ("no *Edit crop*") and `G5`. (b) Whether `uploading` disables `Edit crop`/`Done`/`Keep the old photo` (`:235` only disables input). (c) Placement of `Uploading…`/errors when `!evidenceId` (`D-e`).
- **Ceiling / old tests:** No inlined file outside the ceiling must change. In `sg422`, the 4 `"Edit clothing"` assertions (`:141,380,459,476`), `"Save"`, `"Wearer"`, and T3 (`:228`) must update; the T12 title (`:378`) need not change to pass. Uninlined tests (`sg432-side-panel`) cannot be checked.

**3. Band inner-box sizes (`width = min(col, bandH * aspect)`, `height = width / aspect`)**
- **327 px column (230 px band):** `0.4` → **92 × 230 px**; `1` → **230 × 230 px**; `3` → **327 × 109 px**.
- **472 px column (420 px band):** `0.4` → **168 × 420 px**; `1` → **420 × 420 px**; `3` → **472 × 157.33 px**.
Never overflows (`width <= col`, `height <= bandH`) and never distorts (`aspectRatio` matches `cropView` percentages, `sg422:495-499`).

**4. G5 file input stability**
If `<fieldset>` keeps fixed slots (`[0]` band/`CropBox`/photoError/`null`, `[1]` uploading, `[2]` uploadError, `[3]` photo-row `<div>`) and the row keeps `<label>` at child `0` with `<input>` at child `1`, React never replaces `<input>` across form states. It replaces only when `GarmentEditForm` remounts (`key` on Reload/loading/gone, `WardrobeEditPage.tsx:492`).

**5. Worse than today**
- **Keyboard / screen reader:** Toggle button's accessible name is just `"Add"`/`"Remove"` without `"Second colour"` (`WardrobeAddPage.tsx:420-430`); clearing `colour2` leaves the radiogroup; hidden swatches add an extra step.
- **375 px phone:** `Add a photo` grows from 44 px to 230 px (`WardrobeEditPage.tsx:224`); a `3:1` crop reserves 230 px for a 109 px image; `Cancel` moves from bottom (`:424`) to top, adding scroll-back on >1-screen forms (`N9`). *Opinion:* `columns={8}` swatches at 327 px tighten touch targets.
