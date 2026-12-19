# SG-426 audit — the crop outline on its photo, the fields locked during a save (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **199 s by the wrapper** (10:19:18Z–10:22:37Z), 160 s to the code commit by the builder's stamps, against ≈350 s expected. Only files inside the ceiling changed.

**Checked by me, beyond the report:**

| Check | Result |
|---|---|
| The code diff of all three files, read whole | as specified; `Save` on the add page also waits for an upload |
| 11 test files that touch `CropBox`, the add page or the editor, run on this computer | 106 passed, 0 failed |
| **The drawn position, in real Chrome** (the component's layout styles copied into a small page; a photo 384, 512 and 200 px wide in a 335 and a 520 px column) | **new: outline at y 0.1625, height 0.6750 — exactly the stored crop; handles within 2 px of every corner (the border's width); photo size unchanged.** Old layout on the same page, as the control: 0.1829 / 0.7596, right and bottom handles 46 px off |

The control agrees with what SG-425 measured in the app (0.1833 / 0.7617). The app itself is photographed again after the look work.

**I121, I121b, I115: resolved in code**; live after the rider. Found while writing the packet and fixed here: on the add page a *Save* pressed while a replacement photo was uploading stored the old photo.

**Deductions (−3, coder):** −2 a report of unbroken paragraphs, several over ten lines · −1 the wrapped JSX was left at its old indentation in all three files.

`slowest_waste`: none. `remaining`: pictures of the corrected crop → the final shots.
