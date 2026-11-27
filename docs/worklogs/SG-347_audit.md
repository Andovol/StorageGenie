# SG-347 audit — polish A: the add-item flow (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag. G1, G2, G4, G5 and G3's calls done and proven; 12 new tests FAIL → PASS twice; 11 old failures, each the old behaviour by its own first assertion. ≈800 s. Its `Verification: FAIL` is honest and is my packet's defect: the plain "did not save" notice must show on the item page, which the scope ceiling left out.**

| Check | Evidence | Result |
|---|---|---|
| Dispatch | `result=done id=SG-347 exit=0 published_head=yes` | ok |
| Scope | `git diff --stat d3d335d7 67483944`: `AssetForm.tsx`, `CapturePage.tsx`, `AppHeader.tsx`, `App.tsx`, `theme/tokens.css` (CSS the header already uses), new test, logs | ok |
| Order create → classify → date | T-G3a via `invocationCallOrder` | proved |
| One key per draft | T-G3d retry test | proved |
| `If-Match` | read from `plugins.py:64-66, 135, 189`: optional; none sent on a fresh item | ok |
| Gate | eslint 1 known; tsc 0; build rc 0; suite 574/585, 11 listed | ok, 11 → SG-348 |

## Issues

| ID | Issue | Status |
|---|---|---|
| A3 | The item page does not show the carried notice (`location.state.notice`) — scope gap in my packet | FIX QUEUED → SG-348 |
| A4 | `AssetForm.tsx:78` guards `typeof apiGet !== "function"` so old module mocks keep rendering — product code bent for tests | FIX QUEUED → SG-348 (remove; fix the mocks) |
| A5 | "Date-capable" read as taxonomy `notification !== "none"` (no `has_expiry` field served) — reasonable; true for every category today | OPEN — note for Wardrobe, whose kinds have no dates |
| A6 | An early build wrote `frontend/output/` (relative `$PWD`), removed and re-run | no action |

Deduction: −5 — A4 and A6.

`slowest_waste`: none material.
