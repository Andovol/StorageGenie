# SG-425 audit — W-e2 shots: add page and editor against the approved mockup (Muse Ember 1.1, xhigh)

**Verdict: 95, no flag.** Engine **304 s by the wrapper** (10:10:12Z–10:15:16Z), 245 s by the builder's stamps, against ≈600 s expected. Twelve shots, twelve distinct hashes, only `docs/worklogs/SG-425*` written. **The Architect opened all twelve images.**

**Checked by me:** the diff's file list; every PNG's size; every image; the cause of I121 in `frontend/src/components/wardrobe/CropBox.tsx`.

## The mockup table holds: nine of nine differ (I117)

N1 slim bar with *Cancel* · N2 darkened photo outside the crop · N3 the sentence that the original is kept · N4 six equal part buttons, chosen one filled · N5 swatch grid, eight per row · N6 second colour closed until asked for · N7 size and wearer side by side · N8 filled full-width *Save* · N9 one phone screen (built: 1738 px = 2.06 screens; editor 1925 px = 2.28).

## Defects

| ID | Finding (shot) | Named by the builder? | Status |
|---|---|---|---|
| **I121** | **The crop outline is drawn in the wrong place.** It hangs 25.87 px below the photo at 375 (02–05, 10). Cause: the outline is positioned in percent of a box that also holds the *Use whole photo* button row, while a drag is measured against the photo alone (`CropBox.tsx`: the `position: relative` wrapper contains both the `<img>` and the button `<div>`; `toFraction` uses the `<img>`). So what a person frames is not what is saved: a stored crop starting at 0.1625 and 0.675 tall shows at 0.1833 and 0.7617 | Yes, measured | OPEN — a bug, to be fixed whatever the look plan decides |
| **I121b** | The right and bottom corner handles sit about 24 px inside the outline's corners (02–05, 10): `right: 0` / `bottom: 0` with `translate(-50%, -50%)` centres only the top-left one | No | OPEN, with I121 |
| **I122** | The browser's own *Choose File* control, 23 px tall, under a label that says the same thing (01–12) | Yes | OPEN → the look plan |
| I120 | *Cancel* sits 12 px right of the text edge (06–12); *Add item* touches the screen edge at 375 | Partly | OPEN → the look plan |

**Deductions (−5, coder):** −3 I121b is plain in five of its images and unnamed · −2 the report's paragraphs run far past the three lines asked for, and the receipt carries a short hash.

`slowest_waste`: none. `remaining`: seed shapes are stand-ins → the mock-clothes walk.
