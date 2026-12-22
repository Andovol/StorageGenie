# SG-439 audit — one correction, then the editor served with the Wardrobe switched off (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **199 s by the wrapper** (22:56:36Z–22:59:55Z), 161 s by the builder's stamps, against ≈170 s expected. State **S1**, no rollback; restart count 0; healthy in 3 s.

**Checked by me, not taken from the report:**
- `git diff d86e3d4a..`: one style word in `formLook.tsx`, Y11, one replacement in `stripNewAttrs`, `docs/worklogs/SG-439_*`; nothing else.
- **The corrected bar in a browser** at 375 px: *Cancel* is 38 × 44 px on the editor and on the add page (before: 110 px); the title did not move.
- The runtime diff file: one JS bundle, one CSS bundle, `index.html`; no other path; both fonts identical.
- The served file: both new strings 0 on the previous image, 1 on the new one; the switch `False`; the palette 404.

**Taken from the report:** the census and the surfaces, equal before and after.

**Deductions (−3, coder):** −1 its first check for an existing tag misread an exit code (it noticed, proved the tag absent, then tagged) · −1 A3's "served tree equals worktree" is inferred from equal image hashes and an empty git diff · −1 report lines of many clauses.

`slowest_waste`: none. `remaining`: none.
