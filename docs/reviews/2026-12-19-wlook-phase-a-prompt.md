Second opinion, Phase A (blind), for StorageGenie, review WLOOK-A. You are asked for your own pick; nobody's pick is shown to you. Read `docs/plans/2026-12-05-p2-wardrobe-design.md`, `frontend/src/routes/WardrobeGalleryPage.tsx`, `frontend/src/routes/WardrobeViewerPage.tsx`, `frontend/src/routes/WardrobeAddPage.tsx`, `frontend/src/components/wardrobe/ChoiceGroup.tsx`, `frontend/src/components/wardrobe/cropFrame.ts`, `frontend/src/components/wardrobe/cropView.ts`, `frontend/src/components/shell/PageContainer.tsx`, `backend/app/api/v1/evidence.py`, `backend/app/config.py`. List every file you read beyond those.

## The problem in plain words

The hidden Wardrobe (add page, gallery, viewer, editor) works and is deployed switched off. On 2026-12-05 the owner approved one look for it (D57: *"D57 approved"*, read as: the mockup is approved, screen packets follow it). The build packets did not carry most of that look over. Pictures taken on 2026-12-19 show it. The switch is turned on only by the owner, after a walk through the pages on mock clothes. The owner's standing words: *"design, look and feel are very important, so hold every screen to that"*.

## The evidence

Measured on pictures at 375 and 1440 CSS px (SG-424), approved look → built:

1. Heading *Wardrobe* 44 px with *N of 11 garments shown* → *Your clothes* 24 px, no count.
2. Wide page at 1440, garments left and the chosen garment in a 380–460 px panel at the right → one 520 px column in the middle of the screen.
3. *Add garment* a filled 44 px button beside the heading → a 20 px text link.
4. Whose clothes: joined buttons (*Everyone*, each person, *Unassigned*) → a drop-down (built on purpose, SG-420).
5. Part buttons with counts, **no colour filter** → no counts, and a colour filter of 17 buttons (built on purpose, SG-420; the design text asks for "filter chips for part, colour and wearer").
6. Garments grouped by part, each group with heading and count → one grid, newest first.
7. Bordered cards: square photo, name at weight 600, small colour square with *colour · wearer* → no border, name at normal weight, wearer below, no colour square.
8. Garment page: square photo, name 32 px, facts in two columns with a line above each row and the source under each → photo in the crop's shape, name 24 px, facts stacked in one column.
9. *Edit* filled beside *Show original photo* → *Edit* a text link at the bottom.

Because of the filters the first garment starts 614 px down at 1440 and 718 px down at 375.

Defects seen in the pictures: gallery tiles cut the top and bottom off tall garments even when the crop frames them whole (`cropFrame` scales the crop to cover the square); the garment page draws a 512 px copy of the photo at up to 983 px, so a tight crop looks soft; the *Edit* link row sits 12 px right of the text above; the top bar's *Add item* touches the right screen edge at 375; a navy colour square nearly disappears on the dark page. The editor keeps its fields open while a save runs, and text typed then is lost.

The add page in the approved look (a dark phone, 390 × 844): everything on one screen — a slim bar with *Cancel*; the photo with the area outside the crop darkened; a sentence saying the original photo is kept; six equal part buttons in two rows, the chosen one filled; sixteen colour swatches, eight per row, with the chosen name beside the label; second colour closed behind *Add*; size and wearer side by side; a filled full-width *Save garment*. The code today: wrapping outlined buttons, sixteen labelled colour buttons, seventeen more always open for the second colour, stacked full-width fields, a small outlined *Save*. Pictures of the add page and the editor are being taken now.

A build-and-deploy pair takes about two runs; recent runs took 2 to 14 minutes each. Still to do before the owner's walk, apart from the look: closing places where clothing shows with the switch off; a database index change (needs the owner); a restore drill.

## What binds it

The approved mockup (D57), the palette *Midnight*, Instrument Sans, square corners, text at least 13 px, controls at least 44 px tall on a phone, no new dependency. A slice aims at 20 to 30 minutes at most. Nothing here may touch live data.

## The questions

**Q1 — how far to go before the walk:**
- L1: bring all four screens to the approved look, defects included.
- L2: bring the gallery and the garment page to it; on the add page and editor change only the largest gaps.
- L3: fix the defects and the desktop width only; leave the rest of the look for after the walk.
- L4: walk first on the pages as they are, then decide.

**Q2 — the colour filter, which the approved look does not have but the design text asks for:**
- C1 keep it, closed behind one button until asked for; C2 keep only as a drop-down; C3 show only colours that exist in the wardrobe; C4 remove it.

**Q3 — the side panel at desktop width:** P1 choosing a garment opens it in the panel beside the grid, the phone keeps its own page; P2 keep a separate page at every width, made wide.

**Q4 — tall garments in square tiles:** T1 show the whole framed garment inside the square with the tile colour around it; T2 keep filling the square and let people frame a square crop.

**Q5 — how to cut the work into slices, and in what order against the other open work.**

For each question: your pick and why, with evidence (file:line, a quote, a measurement); any option this list misses; the riskiest premise you could not verify. Label anything without evidence `opinion`. Under 600 words. Do not ask questions back.
