# SG-364 audit — stage C tail I44–I51 (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag. G1–G8 done, tests 9 FAIL → 9 PASS twice, suite 614/618 with 4 old failures all named `expected` (G5, G6); ≈856 s, inside the 1100 s stop. Model and effort read from `DISPATCH_MODEL`/`DISPATCH_EFFORT` (engine v0.70.0, first run with them).**

| Check | Evidence | Result |
|---|---|---|
| Dispatch | `result=done id=SG-364 exit=0 published_head=yes`, receipt note on `e954652b` | ok |
| Premises | I44 corrected: the non-catalog header is the legacy nav `App.tsx:153-175`, not `AppHeader` (catalog only); both fixed | ok, wrong premise named |
| Diff read (Architect) | `ProductGrid.tsx` cue + `tabIndex={0}`; `AssetDetailPage.tsx` 12→13 px, `Use it up` heading and region label gone, source word only when `source_type !== "user"` | ok |
| Contrast | link 12.74 : 1 light, 10.90 : 1 dark (reported, computed from `tokens.css`) | ok, not re-derived |
| Scope | frontend files named in the ceiling + new test + logs; scratch removed | ok |

## Issues

| ID | Issue | Status |
|---|---|---|
| I49 | **Half fixed:** *You entered* is gone, but `ProvenanceBadge` still prints *Kept* (`accepted`) under every user line (`AssetDetailPage.tsx:~1827`, `ProvenanceBadge.tsx:2`). The packet's G6 test checked only *You entered* — an Architect packet defect, not the builder's | FIX QUEUED → SG-365 |
| I54 | The List cue's effect runs once at mount (`ProductGrid.tsx`, deps `[]`), so it re-measures only on scroll or resize, not when rows change width (e.g. a long name after *Load more*) | FIX QUEUED → SG-365 (re-measure on rows) |
| I55 | Packet defect: the test file kept the old lowercase ID `sg363` after the packet was renumbered to SG-364 (`frontend/src/sg363-stage-c-tail.sg363.test.tsx`) | OPEN — cosmetic; rename in SG-365 |

Deduction: −5 — the cue's mount-only measurement (I54); the region label on the remaining *Put back* section dropped with no replacement named.
