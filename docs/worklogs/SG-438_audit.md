# SG-438 audit — Look 5: the editor in the approved look (Muse Ember 1.1, xhigh)

**Verdict: 96, no flag.** Engine **328 s by the wrapper** (22:48:27Z–22:53:55Z), about 290 s by the builder's stamps, against ≈500 s expected. Gate 111 files, 874 passed, 0 failed. Nothing wrong was found in the editor's behaviour; one small press area (I143) goes into the rider SG-439.

**Checked by me, not taken from the report:**

| Check | Result |
|---|---|
| The editor's diff and `formLook.tsx`, read | as asked; the shared pieces moved, not copied; `CropBox`, `ChoiceGroup`, `garmentChanges` untouched |
| The affected tests, run on this computer | 15 files, 168 passed |
| Browser, 375 px | band 327 × 230, the crop 103.5 × 230 in its middle; the band keeps its height when the crop editing opens and closes; no sideways scroll |
| *Edit crop* | same button, reads *Done*, keeps the keyboard's place; same file input before, during and after |
| A corner dragged with the mouse, saved | on screen 0.26, 0.1, 0.624, 0.645; sent 0.26, 0.1, 0.6245, 0.6449, with only the changed fields and the loaded version |
| *Remove* on the second colour | sent `colour2: null` |
| A failed save, then a conflict | the sentence, the typed name kept; the conflict text, *Reload*, a grey *Save garment* |
| Broken photos, one stored and one new | the sentence, *Change photo* there; the next photo on the same input is uploaded and shown |
| No photo | the dashed *Add a photo* box |
| 1440 and 1024 px, light mode at 1024 | band 472 × 420; a wide crop 472 × 137.7, a tall one 189 × 420, none distorted |
| *Cancel* | keeps the gallery's filter in the address |

**I143 — *Cancel*'s press area is 110 px wide on a phone and 183 px on a wide screen, for a word of about 38 px.** The link fills its grid track, on the add page too. A press on the empty space left of the title leaves the page and loses what was typed. The packet's wording (SG-436 G1), my miss. **Corrected in SG-439.**

**N9, measured:** 1,120 px at 375 px with the second colour open: 1.33 screens of 844 px (approved: 1; before: 2.28).

**Honest limits:** mock clothes on this computer; the mouse, not a finger; the system font; the pictures are drawn.

**Deductions (−4):** −1 packet (I143) · −1 coder: phase seconds overlap and the total is "approx … ~290s", where exact integers were asked · −1 coder: A6's stat was to be quoted in the report · −1 coder: one line with ten checks.

`slowest_waste`: none. `remaining`: the pictures follow all looks, in `STATE.md`'s order.
