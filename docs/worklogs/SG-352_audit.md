# SG-352 audit — polish B2 More and chrome + G0b (Muse 1.3 Contributor, xhigh)

**Verdict: 94, no flag. G0b restored *Accept date* (the two SG-351 casualties pass again); attach, plain Details, Enrich off the page, 44 px controls, failure notice in `text-danger` (8.36:1 light, 11.71:1 dark by the coder's computation). 446 s by stamps. 17 old failures, each tied to a removal this packet or SG-351's named.**

| Check | Evidence | Result |
|---|---|---|
| Dispatch | `result=done id=SG-352 exit=0 published_head=yes` | ok |
| Scope | `git diff --stat 2687708c 66a898b5`: `AssetDetailPage.tsx`, new `*.sg352.test.tsx`, logs | ok |
| G0b (read by me) | `AssetDetailPage.tsx:637-642`: `isProposedActive` from the active assertion; an unchanged proposed date counts as dirty, an accepted one does not | ok |
| G5 (read by me) | `:1362-1363` `carriedNotice` now `text-danger` | ok |
| `plainSourceLabel` change | only caller `:1826` (grep over `frontend/src` non-test) | contained |
| Old failures | 17: 9 from SG-351 (2 of its 11 fixed by G0b), 8 new — Details table (4), Enrich on the page (4) — both removals named by SG-352's packet | expected, correctly |

## Issues

| ID | Issue | Status |
|---|---|---|
| A11 | `SG-352_frontend-test.log` committed at 10,640 lines (full verbose run) — repo noise; the counts sit in its tail | OPEN — packet lesson: log the suite's summary and failures only |

Deduction: −6 — A11; unstamped research phase (≈140 s between preflight and tests).
