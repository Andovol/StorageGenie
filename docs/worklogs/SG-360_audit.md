# SG-360 audit — deploy rider, polish C (Muse 1.3 Contributor, xhigh)

**Verdict: 94, no flag. S1, ≈298 s; `static/` only; served JS equals a local build; strings as expected (*Finish checking this item* 0 → 1, *Review workspace* 1 → 0, *Acceptance is blocked* 2 → 0); census identical before/after within the run; health and routes 200.**

## Issues

| ID | Issue | Status |
|---|---|---|
| I52 | Census lists 29 tables; SG-354 listed 30 — `asset_fts_content` (7 rows at SG-354) absent from SG-360's list both before and after. Within-run equality holds, so the deploy moved nothing; the cause is most likely a different enumeration (`UNVERIFIED — my inference`) | OPEN — next rider enumerates from `sqlite_master` (FTS shadow tables included) and diffs the name list against SG-354's |

Deduction: −6 — I52 not noticed against the previous rider's list.
