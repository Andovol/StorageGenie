# SG-396r1 audit — D65 live repair of 3 items (D68 O1) (Muse 1.3 Contributor, xhigh)

**Verdict: 92, no flag. PASS, state S3.** One stop, retained backup `data/db/SG-396r1-backup-20261207-174534.db` (restore proven on scratch), dry run 3/1, `APPLIED repaired=3`, second dry run 0, one start. Live kind facet `dairy=2, food_beverages=1, meat=2, medicine=1, unknown=1` → `food_beverages=4, meat=1, medicine=1, unknown=1`; food category count 1 → 1 (accepted categories only, as decided). Census: only `assertion` 41→44 and `audit_event` 106→109. Non-target hashes equal, 0 classifications added, container and image unchanged (`9d3db10f…`/`de005222…`), health and routes 200.

**Skipped item (information):** its accepted `meat` fact has source `user`, written through the API after the item's import, dated 2026-10-12. The owner said every live item is a test item (D68), so it stays.

**Deductions:** −5 two script-bug fix cycles in G1/G2 and one quoting-bug retry on the backup command (no live effect); −3 downtime ≈116 s against ≈80 s expected, from that retry while stopped.

`slowest_waste`: the backup-command quoting retry inside S1 (app down).
