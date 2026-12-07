# SG-397 audit — W-a3a: expiry, reminders and planning never show a clothing item (Muse 1.3 Contributor, xhigh)

**Verdict: 94, no flag** (corrected from 92 after SG-399: the −2 for A8 is withdrawn — a report cannot hold its own commit's hash; the receipt note carries it; packet defect). Engine 482 s (19:25:21Z–19:33:23Z) against ≈700 s expected; well under the 1,100 s stop. Gate **902 passed, 0 failed, 2 deselected** = 896 + 6 new, exact. `ruff` clean. Publish verified by me: `HEAD` = `origin/automation` = `fc911f0a`, note `Dispatch-ID: SG-397` present on `refs/notes/storagegenie-coder-reports`.

**Checked by me, not taken from the report:**
- **Product diff** (`git diff -U0 47a55eb6..HEAD -- backend/app`): one helper `exclude_module` in `asset_kind.py` (correlated `NOT EXISTS` on `asset_kind` with `module = 'clothing'`, so a NULL module or a missing row is kept — the SG397-A shape) and its call at four sites: `expiry_engine.compute_status`, `opened_countdown.compute_opened_countdown`, `reminders.list_reminders`, `planning/service.build_catalog`. Nothing else under `backend/app`. `record_due` is covered through `compute_status` (it reads its rows) — accepted; M2 proves it.
- **Tests** (`backend/tests/test_sg397_module_filter.py`): g2 (accepted `food_beverages`, module hand-set to `clothing`) is the discriminating case on expiry status, reminder creation and the reminder list; g1 on planning; M4 proves the filter reads the table (module back to NULL → reappears). FAIL log shows 4 assertion failures before G3.

**Deductions:**
- −3 **the opened-countdown test cannot fail** (`:195-208`): no fixture tracks an opened date, so every item is absent before and after; it asserts only absences. The site change is correct by reading, but unproven by a test. Shared with the packet, which put the countdown inside M1 without naming a tracked fixture. Carried into W-a3b.
- −2 report A7 claims medicine and the no-row item stay present "in all three surfaces"; the reminders-list test asserts only the food control present (`:262-263`).
- −2 report A8 says the hashes are "in the session log below" and quotes none; verified by me instead.
- −1 gate log keeps 40 lines including warnings, not the failure list and summary only.

**Host note:** the report's scratch check lists `output/SG-324-scratch` left on the host by an old slice (not this one). Housekeeping, not a defect of SG-397.

`slowest_waste`: none.
