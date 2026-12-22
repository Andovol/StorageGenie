Second opinion, critique + builder walk, for StorageGenie, review SG438-B. Read the packet `docs/packets/SG-438-look5-editor.md`, `frontend/src/routes/WardrobeEditPage.tsx`, `frontend/src/routes/WardrobeAddPage.tsx`, `frontend/src/components/wardrobe/CropBox.tsx`, `frontend/src/components/wardrobe/garmentChanges.ts`, `frontend/src/routes/sg422-wardrobe-editor.sg422.test.tsx`, `frontend/src/routes/sg426-save-lock.sg426.test.tsx`. List every file you read beyond those.

The Architect's pick, verbatim: "The editor takes the add page's look by sharing its bar, colour fields and save button in one new file, not by copying them. The crop stays behind *Edit crop*, so scrolling past the photo never changes a stored crop; the closed view shows the cropped garment in a full-width band. The file label is one element in every state, so a chosen photo is never lost. A garment that has a second colour opens with its swatches showing."

1. Strongest case against the pick, with evidence (file:line, a quote, a measurement). What observation would settle it?
2. **Walk the packet as the builder would** and name every STOP you would hit: two rows that contradict each other, a test that cannot pass or cannot fail, a state with no rule, a file outside the ceiling that must change, an old test not listed that will fail, a listed one that need not change.
3. The band: with crop aspects 0.4, 1 and 3, and a column of 327 px and one of 472 px, what width and height does the inner box get under G3's rules? Does it ever overflow the band, or is the picture ever distorted?
4. G5: is there any state change in which React would still replace the file input? Name the element positions.
5. A person using only the keyboard or a screen reader, and a person on a 375 px phone: what is worse than today?

Label anything without evidence `opinion`. Under 500 words. Do not ask questions back.
