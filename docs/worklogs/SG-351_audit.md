# SG-351 audit — polish B1 pack editor (Muse 1.3 Contributor, xhigh)

**Verdict: 88, no flag. G1–G4 done in `AssetDetailPage.tsx` only, tests first (6 FAIL → PASS twice), `If-Match` read from each handler, build from the root (A8 lesson held). One lost behaviour marked `expected`: accepting an AI-proposed date.**

| Check | Evidence | Result |
|---|---|---|
| Dispatch | `result=done id=SG-351 exit=0 published_head=yes`; 727 s by stamps | ok |
| Scope | `git diff --stat d0496c86 48d06b88`: `AssetDetailPage.tsx`, new `*.sg351.test.tsx`, logs | ok |
| Suite | 11 failed / 583 passed (594); eslint only the known error; tsc 0 | as reported |
| Proposed date (read by me) | old `ExpiryEntryForm.tsx:155` labels Save *Accept date* when the active date is `proposed` and sends it unchanged; new `saveAll` writes only dirty fields (`:639-653`), so an unchanged proposed date is never sent | **regression** |

## Issues

| ID | Issue | Status |
|---|---|---|
| A9 | Accepting an AI-proposed date on the item page is gone: tests `sg271 … Accept date` and `AssetDetailPage.test … proposed row offers Accept date` were marked `expected`, but the packet never asked to remove it. **Packet share (mine):** SG-351 did not list the proposed-date path among behaviours to keep | FIX QUEUED → SG-352 G0b |
| A10 | Contract line: "I received none" — consistent with the lane; the desk owes `CODERS.md` etc. (already filed) | no action |

Deduction: −12 — A9 (a lost behaviour called expected; −7 coder, packet share noted), research phase ≈150 s unstamped.
