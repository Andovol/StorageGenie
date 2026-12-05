# SG-384 audit — P2 W-a0 kind-readers inventory (Muse 1.3 Contributor, xhigh)

**Verdict: 91, no flag. A useful, honest inventory in 203 s (engine): 72 rows, 18 exclusion groups, the tie-order question settled from code, the migration facts W-a needs, and a leakage list that finds four real leaks (expiry view without a category, reminders, exports, planning) plus the unfiltered catalog list and facets. Deducted for a completeness proof weaker than the packet asked for.**

## Checked by the Architect (direct reads, 2026-12-05)

| Claim | Check | Result |
|---|---|---|
| `Asset(` built in exactly two places | `rg -n "Asset\(" backend/app` | `asset_service.py:46`, `candidates.py:889` — matches |
| `_active_assertion` orders by `created_at` only | `expiry_tracker.py:355-358` | `.order_by(Assertion.created_at.desc())` — matches; tie order differs from `effective_kind.py:45` |
| `asset_type` Method-1 count 269 | `rg -n asset_type backend/app frontend/src \| wc -l` | 269 — matches |
| Known sites found (A6) | `effective_kind.py:39`, `assets.py:276` | both lines read directly — match |
| Receipt | notes ref `Dispatch-ID: SG-384`, `published_head=yes` | present |
| Files changed | `git show --stat 71e23ceb` | only the two `docs/worklogs/SG-384*` files |

## Issues

| ID | Issue | Status |
|---|---|---|
| I77 | **A3 not met as written:** the packet asked that rows + excluded = hits for each method; the report gives 449 Method-1 hits against 72 rows (many spanning line ranges) and 18 exclusion groups, and proves completeness only by diffing Method 2 against Method 1 — a hit missing from both the table and *Excluded* would not show. Non-test `asset_type` hits alone are 112 (Architect's `rg -c` sum). | OPEN — W-a's packet re-derives its file set from the criterion (PB-1), not from this table |
| I78 | `WORK_HEAD` reported as the BASE commit, not the report commit | RESOLVED — receipt carries `Work-HEAD: 71e23ceb` |

## Below-95 record (`RATING_ISSUE.md`)

1. **Failure class:** prompt gap plus model execution (mixed).
2. **Root cause:** the packet allowed a row to cover a line range but asked for a per-hit equation without saying how a range row counts; the Coder grouped and switched to a method diff.
3. **Correction:** none needed for this slice's purpose — W-a enumerates its own set.
4. **Recurrence guard (lever):** an inventory packet asks for a committed hit map (one line per hit → row ID or exclusion ID) and a mechanical count check over it.
5. **Owner impact:** 203 s elapsed; cost unavailable.

**Technique worth keeping:** two independent search methods (text search and a syntax-tree walk) diffed against each other — cheap, and it caught the `schemas/asset.py` false premise.
