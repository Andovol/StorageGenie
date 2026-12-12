# SG-417 audit — deploy rider: W-d2 served switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag.** Engine **279 s by the wrapper** (12:07:41Z–12:12:20Z), 159 s by the builder's stamps, against ≈250 s expected. State **S1**, no rollback; recreate-to-healthy 4 s, restart count 0.

**Checked by me, not taken from the report:**
- `git show --stat da73e5a5`: only `docs/worklogs/SG-417_census.txt`, `SG-417_report.md`, `SG-417_runtime_diff.txt` — inside the ceiling.
- The derived sets I ran myself before dispatch: backend runtime and every `frontend/src/**/*.css` since `release-2026-12-11-sg415` — both empty, equal to the report's derivation; the runtime diff shows only the JS bundle and `index.html` changed, CSS and both `.woff2` identical.
- Served bundle carries *Show whole photo*, *This item is not in your clothes*, *Back to clothes*, *Your clothes*; switch `False`; `/wardrobe`, `/wardrobe/add`, `/wardrobe/x` 200 (shell); the three Wardrobe API reads 404; 21 stats, facets, catalog 7 and taxonomy 6 identical before and after; census identical, 31 names, no `clothing` module pair, household 1.

**Deductions:**
- −3 the pre-state image id is quoted as a 66-hex-digit `sha256:cf42d925…f1` — not a valid SHA-256 (64 digits), the second garbled id in two riders, though this packet asked for the first 12 characters as printed. The short forms (`cf42d925…`, container `ac131421…`) match the SG-415 release record, so the pre-state itself holds.
- −2 phase seconds from stamps (159 s) differ from the wrapper by 120 s without a word on the gap (preflight before the first stamp).

`slowest_waste`: none. `remaining`: none.
