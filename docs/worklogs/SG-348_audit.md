# SG-348 audit — polish A gate (Muse 1.3 Contributor, xhigh)

**Verdict: 93, no flag. Suite green 588/588 (84 files); the 11 old tests restated, none deleted or skipped, each keeping its property (table in the report); notice shown once, state and query cleared; guard removed.**

| Check | Evidence | Result |
|---|---|---|
| Dispatch | `result=done id=SG-348 exit=0 published_head=yes` | ok |
| Scope | `git diff --stat 71ef8dc4 ab8a8140 -- frontend`: `AssetDetailPage.tsx`, `AssetForm.tsx` (−1 line), 8 old test files, new test | ok |
| Item page change (read by me) | `AssetDetailPage.tsx` +31: `carriedNotice` from `location.state`, `replace` navigation clearing state and `sg347_unsaved` | ok |
| Import dialog still tested | tests 1, 3, 4 open it from `/capture` | ok |

## Issues

| ID | Issue | Status |
|---|---|---|
| A7 | The "did not save" notice uses the success style (`text-success`, green) — it reports a failure | FIX QUEUED → polish B |
| A8 | A build from `frontend/` wrote `frontend/output/` again although the packet said to run from the root (2nd time) | OPEN — packet lesson: give the build command literally |

Deduction: −7 — A7 (design) and A8 (repeat).
