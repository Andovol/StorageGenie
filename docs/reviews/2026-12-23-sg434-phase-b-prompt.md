Second opinion, critique + builder walk, for StorageGenie, review SG434-B. Read the packet `docs/packets/SG-434-look3-garment-page.md`, `frontend/src/routes/WardrobeViewerPage.tsx`, `frontend/src/components/wardrobe/GarmentTile.tsx`, `frontend/src/components/wardrobe/cropView.ts`, `frontend/src/routes/WardrobeSection.tsx`, `frontend/src/routes/sg416-wardrobe-viewer.sg416.test.tsx`, `frontend/src/routes/sg432-side-panel.sg432.test.tsx`, `backend/app/services/evidence_service.py`. List every file you read beyond those.

The Architect's pick, verbatim: "The garment's photo is a fixed square with the whole crop centred in it, as on the gallery's card. Under it the name at 32 px, then *Edit* and *Show original photo* side by side, then the facts as a two-column table. The way out moves to the top. *Show original photo* swaps the picture inside the same square, so nothing moves. The 512 px copy shows at once; the stored original is loaded off-screen and takes its place only when it is larger and its shape agrees with the copy's within one pixel. Any failure keeps the copy, silently."

1. Strongest case against the pick, with evidence (file:line, a quote, a measurement). What observation would settle it?
2. **Walk the packet as the builder would** and name every STOP you would hit: two rows that contradict each other, a test that cannot pass or cannot fail, a state with no rule, a file outside the ceiling that must change, an old test outside T7, T8, T9 of `sg416` that will fail, an effect that loops, runs twice or leaks into the next garment.
3. The swap rule: recompute its five worked cases and test it against how `evidence_service.py` makes the copy (rounding, turning upright). Name a real photo it wrongly accepts or refuses.
4. A person using only the keyboard or a screen reader, and a person on a 375 px phone with a mobile connection: what is worse than today?

Label anything without evidence `opinion`. Under 500 words. Do not ask questions back.
