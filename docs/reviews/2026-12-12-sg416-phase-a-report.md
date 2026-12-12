ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=50 exit=0 commit=7f88cf52ddc22492fc1ecbadb7de66208a702ee2 excluded=2863 inlined=26 inline_bytes=146036 inline_dropped=2 excerpts=4 excerpt_bytes=8087 denied=0
Extra inlined files read: `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/api/v1/users.py`, `backend/app/models/assertion.py`, `backend/app/models/relation.py`, `backend/app/services/asset_kind.py`, `backend/app/services/effective_kind.py`, `backend/app/services/providers/router.py`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `docs/reviews/2026-11-27-wardrobe-plan-context.md`, `frontend/src/components/wardrobe/CropBox.sg409.test.tsx`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/routes/WardrobeAddPage.tsx`, `frontend/src/theme/tokens.css`.

**(1) Large crop without distortion**
`cropFrame` (`cropFrame.ts:18-49`) forces a 1:1 square (`WardrobeGalleryPage.tsx:68`) and scales by `1/Math.min(cw, ch)`, clipping non-square crops. Use a crop-shaped box instead: for `c = crop ?? {x:0,y:0,w:1,h:1}` and natural `W×H`, set container `aspectRatio = (c.w*W)/(c.h*H)`, `overflow: hidden`, and `<img>` `width: (1/c.w)*100%`, `height: (1/c.h)*100%`, `left: -(c.x/c.w)*100%`, `top: -(c.y/c.h)*100%`.
- `{x:0.25,y:0.25,w:0.5,h:0.5}` at `384×512`: box aspect `(0.5*384)/(0.5*512)=0.75` (3:4); `width:200%`, `height:200%`, `left:-50%`, `top:-50%` (`cropFrame` clips top/bottom at `ih=266.67%`).
- `{x:0.95,y:0,w:0.05,h:1}` at `512×512`: box aspect `0.05` (1:20); `width:2000%`, `height:100%`, `left:-1900%`, `top:0%`.
- Bounds (`opinion`): apply `maxWidth:100%` and `maxHeight:70vh` to shrink tall crops undistorted; for extreme strips (1:20), clamp box aspect (e.g. `0.4–2.5`) and use cover-fit (`cropFrame`-style) so the image never stretches.

**(2) 404 cases & client helpers**
- Switch off (`backend/app/api/v1/wardrobe.py:21-24`, `404 "Not Found"`) → *Page not found* + *Back to catalog* (`opinion`).
- Unknown id, other household, or non-clothing (`services/wardrobe.py:545-551`, `api/v1/wardrobe.py:96-97`, `404 "Garment not found"`) → *Page not found* + *Back to clothes*.
- Household missing (`services/wardrobe.py:542-543`, `404 "Household not found"`) → *Page not found* (`opinion`).
`fetchWardrobePalette` (`client.ts:211-220`) detects switch-off via `r.status===404`. `apiGet` (`client.ts:43-50`) drops `r.status` and throws only `detail`; add a `fetchGarment` checking `r.status===404`. Unknown id vs other household are indistinguishable by design.

**(3) Fields & sources**
Show `part`, `colour` (with `paletteFill` swatch, `palette.ts:32`), `colour2`, `size`, `wearer_id`, `display_name`, `photo`.
- Unset optional (`colour2`, `size`, `display_name`) → *None* (`opinion`); `wearer_id:null` → *Unassigned* (`docs/plans/2026-12-05-p2-wardrobe-design.md`, `WardrobeAddPage.tsx`).
- `wearer_id` missing from `users` → *Unknown wearer* (`opinion`), never raw id; if `fetchHouseholdUsers` fails, hide/show *Unavailable* without alert (`WardrobeGalleryPage.tsx:6-7`).
- `sources`: `"user"` → *You entered* (`docs/plans/2026-12-11-w-d-slicing.md:27`); other `source_type` values → fallback label e.g. *From record* (`opinion`). `part` and `display_name` have no `sources` keys (`services/wardrobe.py:170-191`) — omit source or label *You entered* (`opinion`).

**(4) States**
Household error or empty (`!effective`); probe `loading`/`notFound`/`error` (+ retry); garment `loading`/`404`/`error` (+ retry); `ok` with cropped vs *Show whole photo* (hide toggle when `crop===null`, `opinion`), missing/failed image fallback (`WardrobeGalleryPage.tsx:86-102`), non-fatal people failure.

**(5) Share with gallery**
Extract the household + probe wrapper (`WardrobeGalleryPage.tsx:167-215`, fixing its `"Add clothing"` heading typo at `:170,178`), `garmentCaption` (`:24-29`), `WardrobeGarment` (`client.ts:283-291`, adding `sources`, `version`), `parts.ts`, `palette.ts`, and image/crop fallback.

**(6) Riskiest unverified premise**
The plan expects a source for every field (`docs/plans/2026-12-11-w-d-slicing.md:27`), yet `_garment_to_dict` (`services/wardrobe.py:170-191`) emits no `sources` entries for `part` or `display_name`. Also `crop` `w`/`h` of `0` divides by zero, and *Edit* has no `/wardrobe/:id/edit` route until W-d4 (`App.tsx`).
