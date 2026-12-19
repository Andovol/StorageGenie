# SG-433 audit — two layout corrections, then the side panel served with the Wardrobe switched off (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **171 s by the wrapper** (11:44:33Z–11:47:24Z), 141 s by the builder's stamps, against ≈170 s expected. State **S1**, no rollback; restart count 0; healthy in 6 s.

**Checked by me, not taken from the report:**
- `git diff 5f9693c0..`: the two product changes are word for word the ones I measured in a browser (I131, I132); one test file; `docs/worklogs/SG-433_*`.
- The new tests' bodies: P13 and P14 failed before the change and pass after; P15 (no page scroll on a wide screen) is the control. 83 tests of the affected files passed on this computer.
- The runtime diff file: one JS bundle and `index.html`; CSS, fonts and every backend file identical.
- The census line compared with SG-431's: 30 counts equal. **The count of the view `asset_fts_content` was not written** (the name is in both lists); the report's "every count" covers one it does not show. The view's own table `asset_fts` is equal at 7.
- Both search strings had a control: 0 on the previous image, 1 on the new one.

**Not checked:** the corrected build itself in a browser. The same two changes were measured there by hand on SG-432's build.

**Deductions (−3, coder):** −2 the unwritten count behind "31 names, every count" · −1 report lines of many clauses.

`slowest_waste`: none. `remaining`: none.
