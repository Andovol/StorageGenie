# SG-435 audit — two finishing touches, then the garment page served with the Wardrobe switched off (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **161 s by the wrapper** (22:22:30Z–22:25:11Z), 128 s by the builder's stamps, against ≈170 s expected. State **S1**, no rollback; restart count 0; healthy in 7 s.

**Checked by me, not taken from the report:**
- `git diff fa662386..`: the two product changes carry the values I tried in a browser (I133, I134); two test files; `docs/worklogs/SG-435_*`.
- The new tests' bodies: V14 and P16 failed before the change and pass after. 47 tests of the affected files passed on this computer.
- The runtime diff file: one JS bundle and `index.html`; CSS, fonts and every backend file identical.
- The two census files compared: all 30 counts written last time are equal, and `asset_fts_content` (7) is now written too, which closes SG-433's gap.
- Both search strings had a control: 0 on the previous image, 1 on the new one.

**Not checked:** the corrected build itself in a browser. The same two changes were tried there by hand on SG-434's build.

**Deductions (−3, coder):** −1 its test run left a folder under `frontend/output/`, outside the named scratch (it found, removed and reported it) · −1 "health x6 quoted in engine log", where the packet asked for each in the report · −1 report lines of many clauses.

`slowest_waste`: none. `remaining`: none.
