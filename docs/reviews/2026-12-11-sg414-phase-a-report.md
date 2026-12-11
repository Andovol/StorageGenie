ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=54 exit=0 commit=650ce2edadca1c10c910a4fac0fe2661ec957097 excluded=2851 inlined=23 inline_bytes=132966 inline_dropped=2 excerpts=3 excerpt_bytes=8562 denied=0
Other inlined files read (no `docs/packets/` or `STATE.md`): `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/api/v1/users.py`, `backend/app/services/asset_kind.py`, `backend/app/models/assertion.py`, `backend/app/models/relation.py`, `backend/app/services/effective_kind.py`, `backend/app/services/providers/router.py`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `frontend/src/components/wardrobe/CropBox.sg409.test.tsx`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `docs/reviews/2026-11-27-wardrobe-plan-context.md`.

**1. Slice split & order**
- **Move choice-group extraction out of W-d1** (`docs/plans/2026-12-11-w-d-slicing.md`): W-d1 builds `/wardrobe` (which doesn't use choice groups yet) while refactoring `WardrobeAddPage.tsx` and its tests; `docs/reviews/2026-11-27-wardrobe-plan-context.md` records Muse hitting its 1100 s stop when combining page work with old-test alignment (`SG-271`, `SG-336`). `Opinion:` keep W-d1 to `/wardrobe` + the *Saved* link; extract the shared choice groups right before W-d4.
- `Opinion:` **Order W-d3 (Viewer) before W-d2 (Filters)** so `/wardrobe/:id` tile links from W-d1 stop hitting *Page not found* sooner.

**2. CSS crop formula** (`docs/plans/2026-12-11-w-d-slicing.md`)
- `{x:0.25, y:0.25, w:0.5, h:0.5}` → `background-size: 200% 200%`, `background-position: 50% 50%` (offset `-0.5T`, showing `[0.25, 0.75]` on both axes when tile matches photo ratio).
- `{x:0.95, y:0, w:0.05, h:1}` → `background-size: 2000% 100%`, `background-position: 100% 0%` (X offset `-19T` → `[0.95, 1.0]`; `h=1` fallback `0%` → `[0, 1.0]`).
- **Breaks:** CSS percentage `background-size` scales to the **tile**, not the photo's natural aspect ratio, distorting whenever `tile_aspect != photo_aspect * (w / h)` (e.g., portrait phone photos in square tiles or any non-square crop). `w=0` or `h=0` divides by zero; `background-image` also lacks `onError` and `alt`.

**3. Choice-group keyboard pattern & jsdom**
- `WardrobeAddPage.tsx:266-318` uses `role="radiogroup"` + `<button type="button" role="radio">` with all buttons tabbable and no arrow handlers.
- Target: **roving `tabIndex`** (`0` on selected option, or first when `null`; `-1` on others); `ArrowRight`/`ArrowDown` and `ArrowLeft`/`ArrowUp` wrap focus and select (`preventDefault()`); `Home`/`End` jump first/last; `Space`/`Enter` select via click.
- **Focus:** `.focus-ring:focus-visible` (`tokens.css:291-294`) is overridden by inline `outline` on `chipStyle`/`swatchStyle` (`WardrobeAddPage.tsx:180-199`), masking focus on selected options.
- **jsdom** proves `tabIndex`, `aria-checked`, `activeElement`, and key-driven state changes; it cannot prove native `Tab` order, `:focus-visible` contrast/visibility, or 24×24/44×44 layout hit targets.

**4. Gallery states**
- Household: `householdsIsError`, `!effective` (`WardrobeAddPage.tsx:118-132`).
- Palette probe (`client.ts:207-218`): `loading`, `notFound` (404 → *Page not found*), `error` + retry.
- Garments (`wardrobe.py:75-87`): `loading`, `error` + retry, `empty` (link to `/wardrobe/add`), `populated` tiles.
- Per-item/aux: `fetchHouseholdUsers` failure (non-blocking), `photo: null` or `crop: null` (`services/wardrobe.py:175-195`), broken thumbnail (`opinion`).

**5. Riskiest unverified premise**
Assuming W-d1 (`/wardrobe` + `WardrobeAddPage` refactor + test rewrites) fits a 20–30 min slice (`2026-12-11-w-d-slicing.md`) against Muse's measured 1100 s timeout (`wardrobe-plan-context.md`), alongside the `opinion` that CSS-only percentage `background-size` avoids aspect distortion.
