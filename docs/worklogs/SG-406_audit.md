# SG-406 audit — deploy rider serving W-b2 (SG-405), switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** Engine 293 s by the wrapper (20:47:17Z–20:52:10Z) against ≈300 s expected. State **S1, no rollback**; healthy 17 s after the recreate. Publish verified by me: `origin/automation` = `728a6eef`, note `Dispatch-ID: SG-406` present; commit touches only `docs/worklogs/SG-406*`.

**Checked by me, not taken from the report:**
- The four served hashes quoted in G2 (`955990c5`, `4d2a871c`, `f6b28e25`, `0785c4b4`) equal `sha256` of the same files at `HEAD`, recomputed here from `git show HEAD:…`.
- Runtime diff = the derived set exactly (4 app files + 2 tests); `static/` identical; head unchanged; no dependency.
- No `clothing` module pair live (NULL=3, pantry=4), so the new filter hides nothing; catalog count 7, facets, 21 analytics stats and taxonomy (6) identical before and after; Wardrobe GETs 404; switch `False` in the container.

**Deductions:** −3 the phase stamps are approximate (`~`) for G4/report and the report repeats the packet's honest-limit text with "State that." copied literally.

`slowest_waste`: none.
