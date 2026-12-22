# SG-436 audit — Look 4: the add page (Muse Ember 1.1, xhigh)

**Verdict: 84, no flag.** Engine **478 s by the wrapper** (22:28:21Z–22:36:19Z), 417 s by the builder's stamps, against ≈500 s expected. Gate 110 files, 856 passed, 0 failed. **Two faults that a person would meet were found in a browser; both, and a small one, are corrected in SG-437 before anything is served.**

**Checked by me, not taken from the report:**

| Check | Result |
|---|---|
| The product diff against `7a6e8540`, read | inside the ceiling; the shared components change only through optional props |
| The affected tests, run on this computer | 15 files, 159 passed |
| Browser, 375 px, empty form | bar, 230 px box, six equal parts (103.8 × 44), sixteen swatches 35.7 × 36, *Label size* and *Whose* 157.7 px each; no sideways scroll |
| Browser, choices | filled part, double ring, names in words, *Ready*, *Save garment* turns blue |
| Browser, saving | *Saving…* once, button disabled and grey; the request carries part, both colours, photo and crop |
| Browser, the photo | **wrong: I139** |
| Browser, a photo that cannot be shown | **wrong: I140** |

**I139 — the photo, its sentence and its buttons stand side by side.** `CropBox`'s framed outer element is a flex row with three children. Measured: the photo is 56 × 75 px at 375 px of screen (approved: 230 px tall) and 130 × 174 px at 1440 px (approved: up to 420). With a crop its frame is stretched to 117 px beside a 72 px picture, so the crop drawn is not the crop saved. With the row turned into a column by a style in the browser: 172.5 × 230 and 315 × 420 px, and a corner dragged by the mouse gave the same four numbers on screen and in the request (0.299, 0.297, 0.601, 0.603).

**I140 — a photo chosen after a broken one is lost.** The label's `onClick` clears the error, the page re-renders, and the file input the dialog belongs to is replaced. Measured: the input is no longer in the page and no upload is sent; the control, the same steps on the live input, sends one. Before this slice the same handler was harmless, because the input stood elsewhere.

**I141 — the photo stands 16 px lower than the empty box it replaces.** Two leftover margins.

**Below 95, by `RATING_ISSUE.md`:**

| Item | Finding |
|---|---|
| Failure class | model execution (I139, I140); prompt gap (I139 in part: the packet said *the outer element … the photo centred in it* without saying the sentence and the row stand outside; I141) |
| Root cause | centring put on the element that also holds the text and buttons; an old handler moved onto an element that its own effect unmounts |
| Correction | SG-437 G0a, tests X12 and X13 |
| Recurrence guard | two lines in `docs/packet-lessons.md` |
| Owner impact | about 3 minutes of builder time inside a slice that runs anyway; nothing was served; cost unavailable |

**Deductions (−16):** −8 coder I139 · −4 coder I140 · −3 packet (I139's wording, I141) · −1 coder: report lines of many clauses. No trust flag: the report says plainly that heights, places and the page's length are unproven in jsdom.

**Honest limits:** Instrument Sans is not installed on this computer, so text widths are the system font's. The mock pictures are drawn. The mouse was used, not a finger.

**Known limits, kept:** the page is 1,159 px long at 375 px with both colour lists open and the photo at its right size; a colour's name is in words only once chosen (N5).

`slowest_waste`: none. `remaining`: the pictures follow all looks, in `STATE.md`'s order.
