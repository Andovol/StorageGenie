# SG-408 audit — deploy rider serving W-c1 (SG-407), switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** Engine 265 s by the wrapper (21:20:44Z–21:25:09Z) against ≈300 s expected. State **S1, no rollback**; healthy 12 s after the recreate. Publish verified by me: `origin/automation` = local HEAD, note `Dispatch-ID: SG-408` present; commit touches only `docs/worklogs/SG-408*`.

**Checked by me, not taken from the report:**
- The two served hashes (`96d027d2`, `2f448172`) equal `sha256` of the same files at `HEAD`, recomputed here from `git show HEAD:…`.
- Runtime diff = the derived set exactly (2 app files + 1 test); head unchanged; no clothing module live (NULL=3, pantry=4).
- Catalog count 7, facets, 21 analytics stats, taxonomy (6) and census identical; Wardrobe GETs 404; switch `False` in the container.

**Deductions:** −3 report mostly restates the packet's own wording (A-lines) rather than adding observations; otherwise complete.

`slowest_waste`: none.
