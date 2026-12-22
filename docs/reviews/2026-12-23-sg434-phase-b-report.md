ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=113 exit=0 commit=ce10cb57bbab3d6d88a33a67b337933629aff05a excluded=2998 inlined=15 inline_bytes=149370 inline_dropped=2 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=1 denied=0
**Extra files read:** `frontend/src/theme/tokens.css`, `AGENTS.md`, `backend/app/api/v1/evidence.py`, `frontend/src/routes/CapturePage.tsx`, `CLAUDE.md`, `.review-include`, `backend/app/config.py`.

**1. Case against the pick**
Unconditional `/file` fetch and forced square hurt bandwidth and space:
- `backend/app/config.py:18,27-29` allows 20 MB uploads (`tiff`, `heic`, `heif`); `backend/app/api/v1/evidence.py:135-147` hashes the full file per read. Fetching `/file` on every view wastes up to 20 MB even for `crop: null` in a ≤480 px box or undecodable formats.
- G2 forces `aspectRatio: 1` (`480×480` max; `332–412 px` inside `WardrobeSection.tsx:33` 24 px padding). For a 2:1 crop, `GarmentTile.tsx:31-45` fills 50% vertically, wasting ~240 px vs today's crop-shaped box (`WardrobeViewerPage.tsx`), while G5 shrinks the whole photo inside that square.
- **Settle via:** browser check at 1280 px and 375 px (above-fold height, crop legibility, `/file` bytes on `crop: null` and HEIC).

**2. Builder walk STOPs**
- **Contradiction (G2 vs `Old tests` T7):** G2 demands `"the same inner box as the gallery's card"` (`GarmentTile.tsx:31-45`), which lacks `aspectRatio`, yet T7 reads `aspectRatio` on the inner box.
- **Cannot fail before change (A3):** V3 not-there heading (`ViewerHeading` already uses `page-header`, no inline size), V4 ("B and C have no toggle"), V6 (source inside `dd`), V10 ("copy stays / no alert", unless asserting off-screen request), V12 (unmount).
- **Unruled states:** `data-aspect` target when `photo == null` or `failed`; G1 top way-out order on `notFound` (`"This item is not in your clothes."`); photo-state reset when `effective` or `photo.evidence_id` changes.
- **Ceiling / old tests:** No outside file must change if `WardrobeViewerPage.tsx` adds `aspectRatio` to its inner box. `sg416` T4–T6, T10–T13 and `sg432` P1–P15 pass.
- **Effect hazards:** `WardrobeViewerPage.tsx:234-239` resets only on `[garmentId]`, leaking across household changes and leaving `itemState` stale one render without `key`. Updating `dims` on post-swap `<img>` `load` loops/re-triggers the loader if `dims` is a dependency.

**3. `canReplace(oW, oH, cW, cH)`**
Worked (`max(oW,oH) > max(cW,cH)`, `|cW*oH - cH*oW| <= max(oW,oH)`): `4032×3024, 512×384` (`0<=4032`) true; `1000×333, 512×170` (`496<=1000`) true; `3024×4032, 512×384` (`903168>4032`) false; `400×300, 400×300` (`400>400`) false; any `0` false.
`evidence_service.py:119,153,164` runs `exif_transpose` and `thumbnail((512,512))` (JPEG, EXIF stripped), keeping rounding `<1 px`. **Wrongly accepted:** 180°-rotated (`4032×3024`, EXIF 3) or square 90°-rotated (`3024×3024`, EXIF 6) originals if EXIF is ignored. **Wrongly refused:** none for upright photos (`512×N` rightly false).

**4. Accessibility and 375 px mobile**
- **Keyboard/SR:** `WardrobeSection.tsx:89-94` focuses `ViewerHeading`, now below the way-out link and `role="img"`, forcing Shift+Tab to reach *Close*/*Back to clothes* and putting link+image before `h1`/`h2`. G5 updates the earlier `role="img"` silently with no live region (`opinion`).
- **375 px mobile:** Up to 20 MB `/file` downloads for `crop: null` or undecodable HEIC/TIFF; `343×343` square plus 32 px heading pushes buttons and `112px`-column facts down.
