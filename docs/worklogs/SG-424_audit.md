# SG-424 audit — W-e1 shots: gallery and viewer against the approved mockup (Muse Ember 1.1, xhigh)

**Verdict: 91, no flag.** Engine **613 s by the wrapper** (09:55:08Z–10:05:21Z), 554 s by the builder's stamps, against ≈700 s expected. Ten shots, ten distinct hashes, inside the ceiling (`docs/worklogs/SG-424*` only). **The Architect opened all ten images.**

**Checked by me, not taken from the report:** `git diff --stat 12a16902..861d7a64` (13 files, all `SG-424*`); every PNG's hash and pixel size; every image read; `proofs.json` sampled for the photo sizes and the *Edit* / *Add item* controls; the tile crop rule in `frontend/src/components/wardrobe/cropFrame.ts`.

## The mockup table holds: nine of nine differ (I117)

M1 title and count · M2 wide page with a side panel (built: a 520 px column at 1440) · M3 filled *Add* button (built: a 20 px text link) · M4 joined wearer buttons (built: a select) · M5 counts on part buttons, no colour filter (built: no counts, 17 colour buttons) · M6 grouped by part (built: one grid) · M7 bordered cards with colour · wearer (built: no border, no colour square) · M8 square photo, 32 px name, two-column facts · M9 filled *Edit* beside the photo button (built: a text link at the bottom). Measured numbers: the report's table.

## Defects in the images

| ID | Finding (shot) | Named by the builder? | Status |
|---|---|---|---|
| **I118** | **Tall garments are cut off in the gallery tiles** (01–04: *Breton tee*, *Straight jeans*, *Wrap dress*, *Canvas tote* lose top and bottom). Their crops framed the whole shape; `cropFrame` scales the crop to **cover** the square | No | OPEN → the look plan |
| **I119** | The viewer enlarges the 512 px thumbnail: a crop of 48 % width is drawn from a picture stretched to 983 px, so the edge is soft (05, 06) | No | OPEN → the look plan |
| **I120** | Small layout faults: *Edit* and *Back to clothes* sit 12 px right of the text above (05–08); the top bar's *Add item* touches the right screen edge at 375 (03, 04, 07–09); the navy square nearly disappears on dark (06, 08) | Only the navy square | OPEN → the look plan |
| — | First garment 614 px down at 1440, 718 px at 375, under the filters (01–04) | Yes | part of I117 |

## Rating issue (below 95)

- **Failure class:** model execution (class 14, facts present but the inference unmade), with some environment.
- **Root cause:** the design notes checked a list of words per shot; the crop check ran on one wide garment in the viewer only, so no step compared a tile with the crop it was given.
- **Exact correction:** I118–I120 above.
- **Recurrence guard:** SG-425 asks, for every picture on screen, whether the whole framed garment is visible, and for every row of controls, whether its left and right edges line up with the text above.
- **Owner impact:** 613 s elapsed; cost unavailable.

**Deductions (−9, mixed):** −7 I118, I119 and two of the three in I120 are plain in its own images and unnamed · −2 time: the first backend start ran from the wrong folder though the packet named it, and the frontend died with the tool call that launched it (188 s).

`slowest_waste`: 188 s dead frontend, launched inside a tool call that timed out. Next packet: start servers with `setsid`.
`remaining`: the seed shapes are stand-ins, not photography → judged at the mock-clothes walk.
