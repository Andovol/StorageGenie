# SG-401 audit — W-a3b2: analytics leaves clothing out of the expiry-tracker stats; countdown test can fail (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** Engine 455 s (20:14:36Z–20:22:11Z) against ≈600 s expected. Gate **910 passed, 0 failed, 2 deselected** = 907 + 3 new, exact; gate log is the summary only. `ruff` clean. Publish verified by me: `origin/automation` = `3af90eca`, note `Dispatch-ID: SG-401` present.

**Checked by me, not taken from the report:**
- **Product diff** (`git diff -U0 539f2dee..HEAD -- backend/app`): only `compute_stats` — the existing `active` list filtered to ids an `exclude_module` query keeps (one activity rule kept, SG401-B), passed to `_aggregate_assets`; total/active/by_status unchanged; the four filtered stats' `source` text says clothing is left out. Batch readers untouched (W15).
- **Countdown test** (`test_sg397_module_filter.py`): control c1 (`cosmetics_personal_care`, module NULL) asserted present, g3 (same category, hand-set clothing row) asserted absent — the test can now fail (I91 closed).
- **FAIL log:** N1–N3 fail on garment assertions (`2 == 1`) before G3, including N3's g1-absent-first assertion.
- **Readers:** no reader assumes active = categories + uncategorized (builder's search incl. the insight prompt; frontend shows sections without arithmetic). Plausible; not re-run.

**Deductions:** −3 none major; report long (111 lines) for a one-function change.

`slowest_waste`: none.
