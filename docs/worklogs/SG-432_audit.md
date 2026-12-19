# SG-432 audit — Look 2: the side panel (Muse Ember 1.1, xhigh)

**Verdict: 93, no flag.** 273 s by the builder's stamps against ≈600 s expected. Gate 108 files, 818 passed, 0 failed. The behaviour is right; two layout faults were found in a real browser and are corrected in the rider SG-433 before anything is served.

**Checked by me, not taken from the report:**

| Check | Result |
|---|---|
| The whole product diff against `c59f7a6c`, read | inside the ceiling; the gallery and the garment page keep today's defaults when mounted alone; the editor carries the query on its ways out |
| The new tests' assertions, read; 13 affected files run on this computer | they drive the real app routes; 144 passed |
| Real browser, 1440 px, mock clothes | choosing and closing never scroll the page; focus goes to the garment's heading and back to its card; one `<h1>` |
| 1024 px | three columns of cards beside the panel, no sideways scroll |
| 375 px | garment opens from the top; *Back to clothes* and the browser's Back both return to scroll 299, the same filter and the same card, with one list request in all |

**I131 — the panel did not stick.** With the page at scroll 500 the panel's top was at −169 px, so a garment chosen lower down opened partly off the screen. Cause: the grid's `align-items: start` made the panel's column only as tall as the panel, which leaves `position: sticky` no room. With `stretch` the panel's top stays at 16 px at scroll 500 and 900. **Corrected in SG-433.**

**I132 — the chosen card's outline showed only on its lower half.** An inset shadow is painted under the card's photo. The packet itself asked for the inset shadow: my miss. An overlay border shows whole. **Corrected in SG-433.**

**Below-95 record.** *Class:* model execution (I131), prompt gap (I132). *Root cause:* layout that jsdom cannot show; the report says so. *Correction:* SG-433 G0a, two small changes with tests. *Recurrence guard:* a line in `docs/packet-lessons.md`. *Owner impact:* none live; cost unavailable.

**Deductions (−7):** −4 coder (I131) · −2 packet (I132) · −1 coder: no assertion that a wide screen never calls `scrollTo`, named by the builder itself; proved here in the browser.

`slowest_waste`: none. `remaining`: look 3 restyles the garment page and photo, pictures follow all looks — both in `STATE.md`'s order.
