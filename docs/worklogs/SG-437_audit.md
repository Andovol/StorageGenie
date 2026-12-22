# SG-437 audit — three corrections, then the add page served with the Wardrobe switched off (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **194 s by the wrapper** (22:40:40Z–22:43:54Z), 155 s by the builder's stamps, against ≈170 s expected. State **S1**, no rollback; restart count 0; healthy in 4 s.

**Checked by me, not taken from the report:**

| Check | Result |
|---|---|
| `git diff 6bb047bf..`, read | the three corrections as asked, in two files, one test file, `docs/worklogs/SG-437_*`; nothing else |
| X12 and X13, read | they fail before for the right reason (no tile; the input gone from the page) |
| The runtime diff file | one JS bundle, one CSS bundle, `index.html`; fonts and every backend file identical |
| **The corrected page in a browser** (I139), 375, 1024 and 1440 px, light mode at 1024 | photo 172.5 × 230 at 375, 315 × 420 at 1024 and 1440, a wide one 306.7 × 230; the band full width; sentence and buttons under it; no sideways scroll |
| A crop drawn and then moved with the mouse, saved | on screen 0.216, 0.203, 0.673, 0.717; sent 0.2164, 0.2032, 0.673, 0.7166 |
| I140 | after a photo that cannot be shown, the same input stays; the next photo is uploaded and shown |
| I141 | the photo starts where the empty box starts (y = 149) |

**N9, measured:** 1,080 px at 375 px with a photo and the second colour closed: 1.28 screens of 844 px (approved: 1; aim ≈1.2; before: 2.06).

**Honest limits:** mock clothes on this computer, never the live app; the mouse, not a finger; the system font.

**Deductions (−3, coder):** −2 report lines of many clauses, one with ten checks · −1 "≈170 s … derived expectation" where the packet gave the number.

`slowest_waste`: none. `remaining`: none.
