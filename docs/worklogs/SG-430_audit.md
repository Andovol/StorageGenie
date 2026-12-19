# SG-430 audit — Look 1: the Wardrobe gallery in the approved look (Muse Ember 1.1, xhigh)

**Verdict: 94, no flag.** Engine **491 s by the wrapper** (11:21:15Z–11:29:26Z), 443 s by the builder's stamps, against ≈700 s expected. All ten look rows are built; one layout defect was found in a real browser and is corrected in the rider SG-431 before anything is served.

**Checked by me, not taken from the report:**

| Check | Result |
|---|---|
| The whole diff against `d44eead7`, read | one unfiltered request; filters, counts and groups in the page; no ref read during render; `ChoiceGroup` defaults unchanged |
| Scope | inside the ceiling but for one disclosed edit: `sg416-wardrobe-viewer.sg416.test.tsx` T12, the gallery's heading only (I126, below) |
| The new tests' bodies | they drive the page with the API's real shape; the seven-garment counts match the ones I worked out by hand |
| The nine affected test files, run on this computer | 106 passed, 0 failed |
| The built page in a real browser, mock garments, 1440 and 375 px, dark and light (`UNVERIFIED` for exact text widths: Instrument Sans is not installed here, a system font stood in) | wide page, heading 44 px and 32 px, joined buttons still joined on a second line, whole garment in every tile |

**I126 — the packet's miss.** `sg416` T12 pins the gallery heading the packet changed and was not in the packet's list of editable tests, while the gate asked for 0 failures in that file. The builder changed the three heading lines and said so with the first failing assertion. Accepted.

**I127 — a long unbroken name widens the phone page.** At 375 px a garment named with one 50-letter word made its column 392.8 px wide and the page 521 px. Control: the groups with ordinary names kept 155.7 px tiles. Cause: `repeat(2, 1fr)`; a bare `1fr` never shrinks below its content. With `repeat(2, minmax(0, 1fr))` injected, the page is 375 px and all eight tiles 155.7 px. **Corrected in SG-431.**

**Below-95 record.** *Class:* model execution. *Root cause:* the packet said "a long name wraps, never overflows" and "nothing scrolls sideways at 375 px"; the builder set `overflow-wrap` on the name, kept the old grid track, and jsdom cannot show the result. *Correction:* one CSS line and its test, SG-431 G0a. *Recurrence guard:* a line in `docs/packet-lessons.md`. *Owner impact:* none live; the rider's extra minute; cost unavailable.

**Open, small:**
- **I128** — on the narrowest tiles the colour line can break after the dot (*White ·* / *Unassigned*), seen with the stand-in font. Judged in the final pictures, with the real font.
- **I129** — the shell's phone *Menu*, when open at 375 px, widened the page to 452 px in the same mock run. Not touched by this slice; `UNVERIFIED` on the live app.

**Deductions (−6):** −4 coder (I127, two explicit packet lines) · −1 coder (report lines of many clauses) · −1 packet (I126).

`slowest_waste`: none. `remaining`: none.
