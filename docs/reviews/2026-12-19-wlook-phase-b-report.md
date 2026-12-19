ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=41 exit=0 commit=086f3656da6bf02c3ea14a59d3a8c795c23034ff excluded=2944 inlined=16 inline_bytes=149450 inline_dropped=20 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=3 denied=0
Extra files read: `docs/plans/2026-12-05-p2-wardrobe-design.md`, `frontend/src/components/wardrobe/ChoiceGroup.tsx`, `frontend/src/components/wardrobe/cropView.ts`, `backend/app/config.py`, `frontend/src/routes/CapturePage.tsx`. (Omitted from snapshot: `SG-424_audit.md`, `SG-425_audit.md`, D57 mockup, add/editor screenshots.)

**1. Against A & pick**
Unverified premise: D57's mockup, `SG-424`/`SG-425` audits, and add/editor screenshots are absent, so aligning all four screens risks missing visual specs (`opinion`). A requires four look slices (~8 deploy runs × 2–14 min per `phase-a-prompt.md`, `opinion`) before the owner walk, though `WardrobeAddPage.tsx` and `WardrobeEditPage.tsx` already function. Note `WardrobeEditPage.tsx:161,191-196` already guards concurrent saves via `saveInFlightRef`; the missing lock is `disabled={savePending}` on inputs (`WardrobeEditPage.tsx:303-391`).
Take **B** (fix defects, then align gallery and viewer only) (`opinion`). Settling observation: whether the owner rejects `SG-425` add/editor screenshots against D57.

**2. "Inside it" in code**
- *Colour counts from loaded list:* Fails as written. `WardrobeGalleryPage.tsx:218-228` passes `part`/`colour`/`wearer` to `fetchGarments`, so `garments` only holds filtered items; colour and part counts would shrink once any filter is active. Must fetch unfiltered garments once and filter client-side (matching `wardrobe.py:390-394`, checking both `colour` and `colour2`).
- *Wearer buttons, >4 fallback:* `ChoiceGroup.tsx:58` renders wrapping `gap: 8` buttons, not joined buttons, requiring a new control/variant. `fetchHouseholdUsers` failure leaves `users = []` (`WardrobeGalleryPage.tsx:180`).
- *≥1024 px panel at `/wardrobe/:id` keeping scroll, filters, focus:* Fails today. Tiles link to `/wardrobe/${garment.id}` (`WardrobeGalleryPage.tsx:53`), dropping `?part=&colour=&wearer=` and unmounting `WardrobeGalleryPage.tsx`. Needs a shared desktop layout route preserving `searchParams`, list state, and focus.
- *Whole framed garment in tile:* `cropFrame.ts:25` scales by `1 / Math.min(cw, ch)` (cover). Changing to `Math.max(cw, ch)` (contain) reveals `hsl(var(--tile))` (`WardrobeGalleryPage.tsx:69`), but `cropFrame.ts:29-30` clamps `[0, iw - 1]`, which breaks when `iw < 1` or `ih < 1`; centering must replace clamping.
- *512 px → original `/file` swap:* `CropBox.tsx:7` relies on EXIF-transposed `/thumb/512`, whereas `evidence.py:139` streams raw bytes. If a browser's `naturalWidth`/`naturalHeight` ignores EXIF orientation or differs from thumbnail dimensions, `cropView.ts:32-44` mis-frames the crop. `config.py:22-27` allows `image/tiff`, `image/heic`, `image/heif` (unrenderable in many browsers), requiring offscreen preload before swapping to keep `/thumb/512` on error. Also `config.py:17` allows 20 MB uploads and `evidence.py:124` hashes the full file per GET—heavy on mobile (`opinion`).

**3. Order**
Look-first avoids stalling on owner-gated I104 while `sg_wardrobe_enabled` (`config.py:66`) stays off, but leaves switch-off leaks (I101) open across extra deploys and tests gallery behavior without I104 (`opinion`). I101/I104-first closes leaks and settles query behavior before look deploys, at the cost of waiting on the owner for I104 (`opinion`).

**4. Missing**
- *Person:* Wearer absent from household list (`WardrobeEditPage.tsx:203,352-357`) lacks a button in joined wearer controls; `users = []` when `fetchHouseholdUsers` fails.
- *Width:* 521–1023 px tablet range between `FORM_MAX_WIDTH` (520, `PageContainer.tsx:9`) and the 1024 px panel.
- *States:* 60 garments have no pagination (`wardrobe.py:403-413`); 1 garment needs empty part groups hidden; viewer needs distinct `/thumb/512` failure vs `/file` fallback.

**5. Slices > 30 min & cuts**
Slices (1) and (2) both risk exceeding 30 min (`opinion`). Cut (1) into `cropFrame.ts` + tile/grouping vs collapsible Colour + joined Wearer filters. Cut (2) into shared `/wardrobe/:id` panel routing vs `WardrobeViewerPage` look + `/file` swap. Fix `CropBox.tsx:207-273` by moving the button row outside the `position: relative` image wrapper.
