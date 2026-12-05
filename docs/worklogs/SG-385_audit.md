# SG-385 audit — P2 W-a1 `asset_kind` table, writers, backfill (Muse 1.3 Contributor, xhigh)

**Verdict: 93, no flag. Every goal done, readers untouched, an honest `Verification: FAIL` for exactly the right reason: two old tests pin the previous Alembic head, and the packet forbade both editing them and dropping the migration. 1036 s engine, under the 1100 s stop. The deduction is the packet's: `PG-SC-11` (an append to an ordered sequence updates every assertion written against its end) was in SG-279's packet and missing from this one.**

## Checked by the Architect (direct reads, 2026-12-05)

| Claim | Check | Result |
|---|---|---|
| Migration is schema only | `20261205_sg385_asset_kind.py:27-57` | `create_table`, `create_index`, `has_table` guard; no insert or execute — matches |
| `update_asset` recomputes, never copies | `asset_service.py:120-128` | `refresh_asset_kind` after the setattr loop when `asset_type` changes — matches (WA-B parity bug avoided) |
| Four writer calls | `rg refresh_asset_kind backend/app` | `asset_service.py:86,128`, `candidates.py:968`, `expiry_tracker.py:650` — matches the hit map |
| The two failures are head pins | `test_sg279_rehearsal.py:120`, `test_backup_drill.py:433` | both assert the literal `20261102_sg279_candidate_state` — matches |
| Commits per goal, receipt | `git log 2a6bc285..`; notes ref | G1–G4 + report; `Dispatch-ID: SG-385`, `published_head=yes` |

## Issues

| ID | Issue | Status |
|---|---|---|
| I81 | Two old tests pin the pre-slice Alembic head; the gate is 847 passed / 2 failed | FIX QUEUED — the deploy rider updates both pins first (named, expected) and reruns the full gate |
| I82 | `ruff` reports 18 errors in untouched files; `mypy app` not run (pre-existing, parked) | OPEN (parked list) |

## Below-95 record (`RATING_ISSUE.md`)

1. **Failure class:** prompt gap (packet).
2. **Root cause:** the packet added a migration but did not carry `PG-SC-11`'s head-pin search, which SG-279's packet had.
3. **Correction:** the rider updates the two pins and reruns the gate.
4. **Recurrence guard (lever):** every packet that adds a migration carries the `PG-SC-11` line (grep `backend/` for the old head literal, `head`, `[-1]`, `latest`; update what the append makes false) — added to `STATE.md` packet rules.
5. **Owner impact:** 1036 s elapsed; one extra step in the rider; cost unavailable.
