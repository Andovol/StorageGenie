# SG-412 audit — deploy rider: W-c3 served switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag.** Engine 231 s by the wrapper (16:34:42Z–16:38:33Z), 119 s by the builder's stamps, against ≈320 s expected. State reached: S1, healthy ≈10 s after the recreate, no rollback.

**Checked by me, not taken from the report:**
- Receipt note on `507e71f3` names SG-412 and its report; `git show --stat HEAD` holds only `docs/worklogs/SG-412_census.txt`, `_report.md`, `_runtime_diff.txt`.
- The derived backend runtime set is empty on this checkout too (`git diff --name-only release-2026-12-11-sg410..a4363fce -- backend/ ':!backend/alembic' ':!backend/tests'` → empty), and `tokens.css` is unchanged — so the CSS hash staying equal and only the JS bundle and `index.html` changing is what the derivation predicts.
- Stats (21), facets, catalog count 7, taxonomy 6, census 31 names, household 1, module pairs NULL=3/pantry=4 — equal to SG-410's measured values in `docs/releases/2026-12-11-sg410.md`.

**Deductions:**
- −2 report restates the packet at length (A-lines repeat G-sections).
- −2 recreate-to-healthy given as "≈10 s" from log times rather than from stamps.
