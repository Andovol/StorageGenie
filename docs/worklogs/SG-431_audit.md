# SG-431 audit — the grid line, then the gallery served with the Wardrobe switched off (Muse Ember 1.1, xhigh)

**Verdict: 98, no flag.** Engine **141 s by the wrapper** (11:32:42Z–11:35:03Z), 114 s by the builder's stamps, against ≈200 s expected. State **S1**, no rollback; restart count 0; healthy in 4 s.

**Checked by me, not taken from the report:**
- `git diff 8e044a58..` before my own commit: one line of `tokens.css`, one test, `docs/worklogs/SG-431_*` — inside the ceiling.
- The line is the one I measured in a browser (I127: 521 px before, 375 px after). Its test reads the base rule; the fail log shows the old text, the pass log 19 passed; named gate 204 passed, 0 failed.
- The derived sets, run here before the dispatch: no backend runtime file; the frontend files and `tokens.css`.
- `SG-429_census.txt` and `SG-431_census.txt` compared line by line: every count equal; the differences are the order of one view and which surfaces each rider read.
- Both search strings and the grid rule had a control: 0 on the previous image, 1 on the new one.

**Deductions (−2, coder):** a report of dense paragraphs; `SG-431_named-gate.log` and `SG-431_build.log` are full logs, not summaries.

`slowest_waste`: none. `remaining`: none.
