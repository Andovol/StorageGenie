ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=59 exit=0 commit=9e5a1524743200387289ffe40ee9a6c4553ac294 excluded=2851 inlined=25 inline_bytes=149458 inline_dropped=15 excerpts=2 excerpt_bytes=6624 denied=0
**Extra files read (inlined):** `docs/reviews/2026-12-11-sg414-phase-b-prompt.md`, `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/api/v1/users.py`, `backend/app/services/asset_kind.py`, `backend/app/models/assertion.py`, `backend/app/models/relation.py`, `backend/app/services/effective_kind.py`, `backend/app/services/providers/router.py`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `frontend/src/components/wardrobe/CropBox.sg409.test.tsx`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `docs/reviews/2026-11-27-wardrobe-plan-context.md`, `backend/Dockerfile`, `backend/app/models/asset.py`.

### Critique

1. **Gallery + states:** Copying `WardrobeAddPage.tsx:57-149` duplicates household/probe logic. Unchecked: `backend/app/services/wardrobe.py:520-537`, `api/v1/wardrobe.py:75-87`, `tokens.css` (not inlined), and uncalibrated no-paging (`G-A9`, `w-d-slicing.md`). Settled by reading `wardrobe.py:520-537` and measuring garment counts.
2. **Tiles + `cropFrame`:** Links to `/wardrobe/:id` hit an unmatched blank route until `W-d2` (`App.tsx:167-180`). Unchecked: `CropBox.tsx` and whether 512 thumbs reliably report `naturalWidth`/`naturalHeight` on `load`. Settled by reading `CropBox.tsx` and browser checks in `W-e`.
3. **Move `PARTS`:** `PARTS` (`WardrobeAddPage.tsx:18-25`) remains frontend-hardcoded (`asset_kind.py:18-23`). Unchecked: other callers. Settled by `rg PARTS`.
4. ***See your clothes* link:** Compatible with `sg411` T6 (`sg411-wardrobe-add-fields.sg411.test.tsx:249-253`). Unchecked: uninlined `sg409` page tests (`opinion`). Settled by running `sg409`.
5. **Defer I107/I109 to `W-d3` & viewer to `W-d2`:** `w-d-slicing.md` prose says *"viewer first"*, yet its table puts `W-d3` before `W-d2`. Keeping `WardrobeAddPage.tsx:180-199, 266-318` leaves `I107`/`I109` bugs live. Unchecked: `≈650 s` (`UNVERIFIED — my estimate`) vs Muse's `1100 s` timeout (`wardrobe-plan-context.md`). Settled by `SG-414` timing.

### Builder Walk (STOPs)

- **`cropFrame` numbers:** All 3 recomputed values match (`200%/266.6667%/-50%/-83.3333%`; `2000%/2000%/-1900%/-950%`; `100%/133.3333%/0%/-16.6667%`).
- **T2 formula error (STOP):** `cropFrame` rounds `%` to 4 decimals; `2 / 2.666667 = 0.749999906` vs `384/512 = 0.75` (`9.4e-8 > 1e-9`), failing `iw/ih = W/H`. Also `cw·s` is not derivable from returned strings.
- **Scope ceiling:** All goals fit (`tokens.css` grid addition permitted).
- **Authorised runtimes:** `G0` runs `mkdir`/`ls` (only covered implicitly as *"preflight"*).
- **Vacuous / unfailing tests (STOP):** `T9` already passes pre-change, breaking A3 (*"T1–T10 fail before"*); `T1`/`T2` test `cropFrame` alone, leaving tile clipping, `role="img"`, and hidden-until-load unproven (`A6`).
- **jsdom limits (STOP):** `375px`/`600px` grid, `44×44` targets, `aspect-ratio: 1`, and `:focus-visible` are untestable in jsdom. `T5` expects `household_id=hh` against `sg411`'s `h1` mock (`sg411-wardrobe-add-fields.sg411.test.tsx:26`).
- **Bad refs:** `asset_kind.py:19-24` misses `"top"` at line 18 (`18-23`); `wardrobe.py:187-198` omits `return {` at `:186`; `w-d-slicing.md` table contradicts prose order.
- **Broken old tests:** None in `sg411`; `sg409` page tests and `App.household-nav.test.tsx` unverified (not inlined).
