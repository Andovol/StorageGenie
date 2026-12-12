# SG-419 audit — deploy rider: W-d3a served switched off (Muse Ember 1.1, xhigh)

**Verdict: 98, no flag.** Engine **152 s by the wrapper** (12:28:42Z–12:31:14Z), 108 s by the builder's stamps (the gap named: intake before the first stamp, publish after the last), against ≈280 s expected. State **S1**, no rollback; recreate-to-healthy 17 s, restart count 0.

**Checked by me, not taken from the report:**
- `git show --stat 3ff5d544`: only `docs/worklogs/SG-419_census.txt`, `SG-419_report.md`, `SG-419_runtime_diff.txt` — inside the ceiling.
- The derived sets I ran before dispatch (backend runtime and `frontend/src/**/*.css` since `release-2026-12-12-sg417`): both empty, equal to the report; the runtime diff shows only the JS bundle and `index.html`.
- Ids quoted as 12 characters and consistent with the SG-417 release record (`6460da2f`, `bf505ebe`) — the garbled-id fault of SG-415/SG-417 did not recur.
- Served bundle carries the inset selected mark and *Show whole photo*; switch `False`; three page routes 200; three Wardrobe API reads 404; 21 stats, facets, catalog 7, taxonomy 6 and the census identical before and after.

**Deductions:** −2 the bundle grep proves the selected-mark string ships, not the swatch span or the keyboard handler (an honest limit of a string grep; SG-418's tests carry them).

`slowest_waste`: none. `remaining`: none.
