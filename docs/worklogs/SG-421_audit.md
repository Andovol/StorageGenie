# SG-421 audit — deploy rider: W-d3b served switched off (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **142 s by the wrapper** (12:52:00Z–12:54:22Z), 94 s by the builder's stamps, against ≈200 s expected. State **S1**, no rollback; restart count 0.

**Checked by me, not taken from the report:**
- `git show --stat 52df6dc1`: only `docs/worklogs/SG-421_census.txt`, `SG-421_report.md`, `SG-421_runtime_diff.txt` — inside the ceiling.
- Derived sets I ran before dispatch (backend runtime and `frontend/src/**/*.css` since `release-2026-12-12-sg419`): both empty, equal to the report; CSS and both `.woff2` measured identical.
- Pre-state `1dd7c338` / `974b0cab` matches the SG-419 release record; after `7d47cd7f` / `6b6fc710`, tagged `release-sg421`.
- Served bundle carries *No clothes match these filters*, *Clear filters*, `sg.wardrobe.wearer` and the W-d3a selected mark; switch `False`; the Wardrobe API reads (including `?part=jacket`) 404; 21 stats, facets, catalog 7, taxonomy 6 and the census identical before and after.

**Deductions:** −1 full image ids quoted beside the 12-character forms though the packet asked for 12 only (the full ids are valid 64-digit SHA-256 this time); −2 the bundle greps prove the strings ship, not the filter behaviour (SG-420's tests carry it).

`slowest_waste`: none. `remaining`: none.
