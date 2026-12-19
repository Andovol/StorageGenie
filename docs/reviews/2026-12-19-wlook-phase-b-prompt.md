Second opinion, Phase B (critique), for StorageGenie, review WLOOK-B. Read `docs/reviews/2026-12-19-wlook-phase-a-prompt.md` (the problem, the measurements and the options), `docs/reviews/2026-12-19-wlook-phase-a-report.md` (your own blind answer), `docs/worklogs/SG-424_audit.md`, `docs/worklogs/SG-425_audit.md`, `frontend/src/routes/WardrobeGalleryPage.tsx`, `frontend/src/routes/WardrobeViewerPage.tsx`, `frontend/src/routes/WardrobeAddPage.tsx`, `frontend/src/routes/WardrobeEditPage.tsx`, `frontend/src/components/wardrobe/CropBox.tsx`, `frontend/src/components/wardrobe/cropFrame.ts`, `frontend/src/components/shell/PageContainer.tsx`, `backend/app/services/wardrobe.py`, `backend/app/api/v1/evidence.py`. List every file you read beyond those.

## New since your blind answer

The add page and the editor were photographed (SG-425). All nine mockup points differ there too: no slim bar, the photo outside the crop is not darkened, no sentence that the original is kept, part buttons of unequal width with the chosen one not filled, labelled colour buttons in place of swatches eight per row, the second colour always open (17 buttons), size and wearer stacked, a 54.5 × 44 px outlined *Save*, and a filled add page 2.06 phone screens long (editor 2.28). Found as well: the crop outline is drawn against a box that includes the button row under the photo, so it hangs 25.87 px below the picture and does not show the area that is saved.

## The Architect's pick, verbatim

"**A: bring all four screens to the approved look before the walk**, in four build slices, each followed by its deploy with the switch off: (1) gallery; (2) the side panel on wide screens plus the garment page; (3) add page; (4) editor. One more set of pictures at the end, measured against the same eighteen rows.
Inside it: the colour filter stays, closed behind one *Colour* button, showing only colours that exist in the wardrobe, with counts. The wearer drop-down becomes the mockup's joined buttons, and falls back to the drop-down above four people. From 1024 px wide a chosen garment opens in a panel beside the grid and its address stays `/wardrobe/:id`; below that it keeps its own page. Tiles show the whole framed garment with the tile colour around it. The garment page shows the 512 px copy at once and swaps in the original file when it has loaded, keeping the 512 px copy if the original cannot be shown; no new photo size is stored.
The crop outline bug and the editor's fields staying open during a save are fixed first, in their own slice, whatever the owner picks.
Alternatives offered to the owner: **B** gallery and garment page only, the add page and editor keep their present layout with the defects fixed; **C** defects and desktop width only, the rest after the walk; **D** walk now on the pages as they are.
Order after the fix: the four look slices, then the switch-off leaks (I101), the index change (I104), the restore drill, the walk."

## What to answer

1. The strongest case against A, with evidence (file:line, a quote, a measurement). Which of B, C, D would you take instead, and what observation would settle it?
2. Each sentence of "Inside it": does it hold in the code? In particular: counts from the list the gallery already loads; `/wardrobe/:id` opening beside the grid without losing scroll place, filters or keyboard focus; swapping the original file in (rotation, a photo format a browser cannot show, size on a phone) while the crop geometry stays right.
3. The order. You put the leaks and the index before the look; the pick puts them after. Name what goes wrong in either order.
4. What is missing: a person who will use these screens, a screen width, or a state (empty, loading, failed photo, one garment, sixty garments) the pick forgets.
5. Is any of the four slices likely to run past 30 minutes, and where would you cut it?

Challenge every premise you could not check. Label anything without evidence `opinion`. Under 600 words. Do not ask questions back.
