# SG-423 audit — deploy rider: W-d4 served switched off (Muse Ember 1.1, xhigh)

**Verdict: 98, no flag.** Engine **121 s by the wrapper** (09:48:09Z–09:50:10Z), 90 s by the builder's stamps, against ≈200 s expected. State **S1**, no rollback; restart count 0.

**Checked by me, not taken from the report:**
- `git diff --stat 8087528d..ef770ae7`: only `docs/worklogs/SG-423_census.txt`, `SG-423_report.md`, `SG-423_runtime_diff.txt` — inside the ceiling.
- Derived sets I ran before dispatch (backend runtime, CSS, dependency and compose files since `release-2026-12-12-sg421`): all empty, equal to the report.
- Pre-state `7d47cd7f` / `6b6fc710` matches the SG-421 release record; after `3c6737dd` / `d3b96439`, tagged `release-sg423`.
- `diff` of the SG-421 and SG-423 census files: the same 31 names and every count equal; G0 and G3 counts equal.
- The runtime diff file: one JS bundle replaced and `index.html` changed, nothing else.

**Deductions:** −2 the bundle greps prove the strings ship, not the editor's behaviour (SG-422's tests carry it); a limit of the rider's shape.

`slowest_waste`: none. `remaining`: none.
