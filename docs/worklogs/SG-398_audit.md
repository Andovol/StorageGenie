# SG-398 audit — deploy rider serving W-a3a (SG-397) (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag** (corrected from 95 after SG-399: the −2 for A9 is withdrawn — a report cannot hold its own commit's hash; packet defect). Engine 325 s (19:35:30Z–19:40:55Z) against ≈250 s expected (builder's own stamps 126 s G0→report). State **S1, no rollback**. Publish verified by me: `origin/automation` = `532aa639`, note `Dispatch-ID: SG-398` present.

**Checked by me, not taken from the report:**
- Commit `532aa639` touches only `docs/worklogs/SG-398*` (4 files, `git diff --stat 134d9905 origin/automation`).
- Runtime diff = the five SG-397 files + the added test, as derived; served hashes equal `HEAD` for all five; `exclude_module` counts 1/2/2/2/2 — consistent with the SG-397 diff I audited.
- Surfaces before = after (status 1 row, opened 0, reminders 4, facet `food_beverages=4, meat=1, medicine=1, unknown=1`); `asset_kind` modules NULL=3, pantry=4 — no clothing live, so the owner sees nothing different, as planned.
- Census: 31 names; G0 = G3; vs SG-395 only `assertion` +3, `audit_event` +3 (SG-396r1).

**Deductions:** −2 A9 again points at "the publish log" instead of quoting the two hashes in the report line, though the packet asked for it in the line itself (same miss as SG-397); −3 engine 325 s vs ≈250 s expected — not the builder's fault alone (126 s of its own work; rest is engine overhead), recorded so the estimate uses the engine window next time. Net 95.

`slowest_waste`: none.
