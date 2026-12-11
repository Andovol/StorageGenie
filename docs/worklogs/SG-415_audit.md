# SG-415 audit — deploy rider: W-d1 served switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 94, no flag.** Engine 222 s by the wrapper (17:39:50Z–17:43:32Z), ≈112 s by the builder, against ≈250 s expected. State reached: S1, one recreate, restart count 0, no rollback.

**Checked by me, not taken from the report:**
- Receipt note on `2556938c` names SG-415 and its report; `git show --stat HEAD` holds only `docs/worklogs/SG-415_census.txt`, `_report.md`, `_runtime_diff.txt`.
- Served bundle greps (*Your clothes*, *See your clothes*, *Nothing here yet* each 1; `sg414-gallery-grid` 1 in the CSS) match SG-414's strings; switch `False`; stats (21), facets, catalog 7, taxonomy 6, census unchanged against SG-412's measured values (`docs/releases/2026-12-11-sg412.md`).

**Deductions:**
- −4 the pre-state container id is garbled (`66c08fb754b2…` with a tail copied from the new container's id) while the release record says `66c08c75…`; the report says the pre-state matched without showing a matching id. The image id and the tag resolution are coherent, so the serve itself is not in doubt; the evidence line is.
- −2 report restates the packet at length.
