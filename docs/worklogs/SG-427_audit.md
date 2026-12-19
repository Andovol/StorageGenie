# SG-427 audit — deploy rider: the crop fix served, Wardrobe switched off (Muse Ember 1.1, xhigh)

**Verdict: 98, no flag.** Engine **137 s by the wrapper** (10:24:44Z–10:27:01Z), 101 s by the builder's stamps, against ≈150 s expected. State **S1**, no rollback; restart count 0.

**Checked by me, not taken from the report:**
- `git diff --stat a248b472..HEAD`: only `SG-427_census.txt`, `SG-427_report.md`, `SG-427_runtime_diff.txt` — inside the ceiling.
- `git diff --name-only release-2026-12-19-sg423..` before the dispatch: five frontend files, no backend, no CSS — equal to the derived sets.
- Pre-state `3c6737dd` / `d3b96439` matches the SG-423 release record; after `75c12edfdb4d` / `c1aae7689bf0`, tagged `release-sg427`.
- The SG-423 and SG-427 census files: the counts of the main tables compared side by side, equal; facet pairs, catalog count and taxonomy count equal.
- The runtime diff file: one JS bundle replaced and `index.html` changed, nothing else.

The bundle greps had a control this time: both new strings counted 0 on the previous image and 1 on the new one.

**Deductions (−2, coder):** a report of dense paragraphs; A9 says the wrapper gap is "accounted for" without giving its seconds.

`slowest_waste`: none. `remaining`: none.
