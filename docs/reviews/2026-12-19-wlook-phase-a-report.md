ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=45 exit=0 commit=409a4f6f956231e2296b0792d6ae0c114fbfa20e excluded=2928 inlined=19 inline_bytes=144300 inline_dropped=2 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=1 denied=0
**Extra files read:** `docs/reviews/2026-12-19-wlook-phase-a-prompt.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `docs/reviews/2026-11-27-wardrobe-plan-context.md`, `frontend/src/theme/tokens.css`, `frontend/src/routes/CapturePage.tsx`, `backend/app/models/assertion.py`, `backend/app/models/relation.py`, `backend/app/services/effective_kind.py`, `backend/app/services/asset_service.py`, `backend/app/services/providers/router.py`.

**Q1 — Pick: L1.**
The owner gates the switch on walking all four mock-cloth screens (*"hold every screen to that"*, `docs/plans/2026-12-05-p2-wardrobe-design.md`). `WardrobeAddPage.tsx` diverges sharply from D57 (17 open second-colour buttons, stacked fields, small `Save`), and the editor drops text typed mid-save. Fixing only gallery/viewer (L2), defects (L3), or walking now (L4) risks failing the walk and repeating 2–14 min deploys (`opinion`).
- *Missed:* L1a—fix gallery/viewer first, then add/editor once their pending screenshots arrive.
- *Riskiest unverified premise:* D57's mockup, the editor file, and add/editor screenshots were not provided, so edit-screen gaps beyond the prompt are unverified.

**Q2 — Pick: C1.**
`WardrobeGalleryPage.tsx` renders 17 `ChoiceGroup` colour buttons, pushing the first garment 614 px down at 1440 and 718 px at 375. D57 omits colour filtering while `docs/plans/2026-12-05-p2-wardrobe-design.md` asks for *"filter chips for part, colour and wearer"*. C1 preserves D57 at rest and keeps the feature (`opinion`). C2 breaks chip grammar; C3 alone still overflows vertically; C4 drops a designed filter.
- *Missed:* C1+C3—one closed Colour button revealing only colours present in the wardrobe (with counts).
- *Riskiest unverified premise:* Whether the owner prefers removing the colour filter outright (C4) given D57 omitted it.

**Q3 — Pick: P1.**
`WardrobeGalleryPage.tsx` and `WardrobeViewerPage.tsx` both use `PageContainer variant="form"` (`FORM_MAX_WIDTH = 520`, `frontend/src/components/shell/PageContainer.tsx:8-9`), leaving 920 px empty at 1440. `PAGE_MAX_WIDTH = 1100` (`PageContainer.tsx:8`) fits a left grid plus D57's 380–460 px panel without extra navigation (`opinion`), keeping `/wardrobe/:id` for phones and direct links.
- *Missed:* Opening `/wardrobe/:id` directly on desktop renders the gallery with that garment selected in the panel.
- *Riskiest unverified premise:* How `PageContainer` and the sticky header behave at intermediate widths (768–1024 px).

**Q4 — Pick: T1.**
`frontend/src/components/wardrobe/cropFrame.ts:28` scales by `1 / Math.min(cw, ch)` (cover), clipping tall garments even though P2 includes `one-piece` (`2026-12-05-p2-wardrobe-design.md`) and `GarmentTile` uses `hsl(var(--tile))` (`tokens.css`: *"the photo tile behind a cut-out"*). Switching to `Math.max(cw, ch)` (contain) frames whole garments cleanly (`opinion`); T2 forces awkward square crops for dresses and coats.
- *Missed:* T1 paired with a subtle `--line` border on tiles, or non-square aspect cards.
- *Riskiest unverified premise:* Whether `CropBox` enforces aspect constraints that mitigate clipping (`CropBox` was not provided).

**Q5 — Slices and order:**
1. Close switch-off leaks first (dormancy invariant, `docs/plans/2026-11-27-wardrobe-phased-plan.md`).
2. Owner applies the database index change.
3. Gallery look (`WardrobeGalleryPage.tsx`): `PageContainer` `"page"`, 44 px heading + count, filled Add button, joined wearer control, part counts, C1+C3 colour filter, part grouping, bordered cards, visible swatch border, T1 `cropFrame.ts`.
4. Desktop P1 panel + Viewer look (`WardrobeViewerPage.tsx`): 32 px name, 2-column facts with rules/sources, filled `Edit` beside `Show original photo`, drop `LINK_STYLE` 12 px horizontal padding (`WardrobeViewerPage.tsx:27`), serve `/v1/evidence/{evidence_id}/file` (`backend/app/api/v1/evidence.py`) instead of `/thumb/512` (`backend/app/config.py:21` caps thumbnails at 512 px).
5. Add + Editor D57 alignment and save-lock fix (after checking pending screenshots).
6. Batch deploy (`opinion`: saves 2–14 min/run), 375/1440 light/dark shots, restore drill (`2026-12-05-p2-wardrobe-design.md`), then owner walk.
- *Missed:* Split the 375 px top-bar *"Add item"* edge fix into a shell-wide slice.
- *Riskiest unverified premise:* Serving full `/file` originals in the viewer may load multi-MB photos on mobile (`max_upload_bytes = 20 * 1024 * 1024`, `backend/app/config.py:17`).
