# SG-396 audit — live D65 repair: STOPPED in S0 as designed (Muse 1.3 Contributor, xhigh)

**Verdict: 97 for the builder, no flag; the defect is the packet's expectation (Architect).** The rehearsal on a backup-API copy found `selected=3 skipped_owner_confirmed=1` (by old kind `dairy=2, meat=1`) against the packet's `UNVERIFIED` expectation of 4/0. The builder stopped in S0 exactly as the packet says: no stop, backup, dry run or apply on the live file. Container and image unchanged (`9d3db10f…`/`de005222…`), catalog and census unchanged, health and routes 200. The served script hash equals the repo's (`07d759a0…`). Engine ≈375 s (dispatch window).

**What the rehearsal proved on scratch (useful for the re-run):** apply repaired 3, second apply 0; non-target hashes equal; +3 assertions, +3 audit events, 0 classifications; kinds after `food_beverages=4, meat=1, medicine=1, unknown=1`; restore proven; check script caught both planted changes.

**Finding (I97):** one live `meat` item carries an **accepted** `asset_type` fact (plus a proposed one). The script skips it by design (an accepted fact is treated as the owner's confirmed kind). Where that accepted fact came from (the owner in the app, or an earlier test slice through the API) is not measured: the report gives no `source_type` or audit actor for it. My expectation came from the kind facet (`meat=2`), which cannot see accepted vs proposed — a proxy (G-A4).

**Packet defect (Architect):** an exact-count expectation for a live write was not measured before the packet; the counts could have been read in a read-only step first.

`slowest_waste`: none.
