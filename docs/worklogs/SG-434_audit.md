# SG-434 audit — Look 3: the garment page and its sharp photo (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **365 s by the wrapper** (22:12:31Z–22:18:36Z), 321 s by the builder's stamps, against ≈300 s expected. Gate 109 files, 835 passed, 0 failed. Nothing wrong was found in a browser; two small finishing touches go into the rider SG-435 before anything is served.

**Checked by me, not taken from the report:**

| Check | Result |
|---|---|
| The whole product diff against `169238cc`, read | inside the ceiling; the photo's state is keyed by garment, household and photo, so one garment's picture cannot reach another |
| The new tests' bodies and the three changed old tests, read; five test groups run on this computer | they drive the real component; 8 files, 110 passed |
| Real browser, 1440 px, panel, mock clothes | box 395 × 395, the crop 178 × 395 centred and whole; name 32 px / 600; way out, photo, name, *Edit* and facts all start at x = 965.3 |
| The toggle | the whole picture in the same square, one image, no new request, the button stays at y = 891.3 |
| The photo, five kinds | phone photo with a turn mark: swapped in, upright (3024 × 4032); wide crop: swapped, centred; no crop: swapped; HEIC bytes: the copy stays; an original lying sideways: the copy stays. The picture's place is identical before and after each swap; one request each; no alert |
| 1024 and 375 px, a 50-letter name | no sideways scroll at 375 px (375 of 375); the name wraps inside its column; buttons 44 px high, side by side |
| Light mode at 375 px, and the not-there page | both right |

**Honest limit:** Instrument Sans is not installed on this computer, so text widths were measured in the system font. The mock pictures are drawn, not photographed.

**I133 — the pressed *Show original photo* looks the same as the unpressed one.** Only a screen reader is told. The packet gave no look for the pressed state: my miss. **Corrected in SG-435.**

**I134 — the panel's scrollbar is white on the dark page** (Windows). **Corrected in SG-435** for the panel; the page's own scrollbar is shell-wide and stays.

**Deductions (−3):** −1 packet (I133) · −1 coder: the file's header comment still says *Show whole photo* · −1 coder: report lines of many clauses.

`slowest_waste`: none. `remaining`: the pictures follow all looks, in `STATE.md`'s order.
