# SG-410 audit — deploy rider: W-c2 served switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag.** Engine 318 s by the wrapper (22:25:09Z–22:30:27Z), 197 s by the builder's stamps, against ≈300 s expected. State reached: S1, healthy 15 s after the recreate, no rollback.

**Checked by me, not taken from the report:**
- `git show --stat HEAD` (`96505092`): only `docs/worklogs/SG-410_census.txt`, `_report.md`, `_runtime_diff.txt`.
- Receipt note on `96505092`: `Dispatch-ID: SG-410`, settings from the command (Muse xhigh), `published_head=yes`.
- Runtime diff against my expectation: backend runtime empty; `tests/test_sg409_exif_thumbnail.py` added (the image ships `tests/`, as before); `static/` JS bundle, CSS and `index.html` changed; both `.woff2` identical.

**Measured live:** switch `False`; `/v1/wardrobe/palette` and `/garments` 404 before and after; `/wardrobe/add` 200 (app shell → *Page not found*); bundle carries the page; census 31 names, every count equal (evidence 27, asset 7, reminder 4→4); household count **1** (D74's premise, now measured); 21 stats, facets, catalog count 7, taxonomy 6 equal.

**Deductions:**
- −4 the report restates the packet at length (83 lines; criteria repeated in full) — harder to audit, not wrong.

`slowest_waste`: none.
