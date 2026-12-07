# SG-390 audit — `test_sg369` g/h fixtures run the writer; green gate (Muse 1.3 Contributor, xhigh)

**Verdict: 94, no flag. Deductions: coder.** Only the two named tests changed (12+, 0-): each runs `refresh_asset_kind` after its hand-made rows, with rows, ids and expected kinds unchanged. Before: 2 failed, 10 passed. After: 12 passed, twice. Can-fail: `assert 'food_beverages' == 'medicine_pharma'`. Gate: **857 passed, 0 failed, 2 deselected** (118 s). Lint clean. Receipt `Dispatch-ID: SG-390` on `5565a7cc`, `published_head=yes`. Engine time was 626 s (13:32:04Z–13:42:30Z) against ≈350 s expected.

## Checked by the Architect (direct reads, 2026-12-07)

The diff `0c3f0743..5565a7cc -- backend/` is quoted in the session. The before, after, can-fail and gate summary lines were read from the committed logs.

## Below-95 record (`RATING_ISSUE.md`)

1. **Failure class:** model execution.
2. **Root cause:** the Coder ran the 118 s suite under a 120 s tool timeout twice. Both runs were killed, which lost about 240 s, before it ran the suite with a 600 s timeout. The packet's hang bound for the suite was 900 s.
3. **Exact correction:** none needed. The third run was valid.
4. **Recurrence guard:** gate packets say: *"run the full suite with the tool timeout set to its hang bound (900 s), never the tool's default."*
5. **Owner impact:** about 4 minutes of engine time. Cost: unavailable.

`slowest_waste`: 240s gate runs killed by the 120 s tool timeout.
