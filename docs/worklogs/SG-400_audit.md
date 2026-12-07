# SG-400 audit — deploy rider serving W-a3b1 (SG-399) (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** Engine 407 s (20:01:57Z–20:08:44Z) against ≈330 s expected (builder's stamps 301 s). State **S1, no rollback**; healthy 13 s after the recreate. Publish verified by me: `origin/automation` = `52e98787`, note `Dispatch-ID: SG-400` present; commit touches only `docs/worklogs/SG-400*`.

**Checked by me, not taken from the report:**
- Runtime diff = `assets.py`, `exports.py`, `asset_kind.py` + the added test, as derived; served hashes equal `HEAD`; `only_module` counts 1/2 — consistent with the SG-399 diff I audited.
- Before: every `module=` read equalled the plain read (old code ignores it) — the control that the after-reads differ for a reason. After: plain list 7 and plain facets unchanged; `module=pantry` 4 items, facet `food_beverages=4`, equal to the live module pairs (NULL=3, pantry=4); `module=clothing` and `module=garden` 0; export 7 assets, keys 0/0 → 7/7. No export body written or printed.
- Census 31 names, G0 = G3, equal to SG-398's.

**Deductions:** −3 engine 407 s vs ≈330 s. A9 quotes the G0 pair, which is the right reading: before the push `HEAD` is the report commit itself, so only the G0 pair can be quoted (my packet's "pre-push" wording was still imperfect).

`slowest_waste`: none.
