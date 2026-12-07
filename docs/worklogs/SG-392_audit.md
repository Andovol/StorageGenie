# SG-392 audit — one tie order on every newest-assertion picker (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** `git diff -U0 13d9ea18..54f7f8f4 -- backend/app` shows exactly 16 lines changed in 8 files. Each one adds `<alias>.id.desc()` as the second key, and nothing else moved. The Coder's enumeration matches my 16, with no difference. The wider third search had 14 hits: 1 is the catalog rule itself, and the 13 unrelated spellings were set aside and named. The old-test shape search found none. Tests: 11 tie tests × 2 insertion orders. Before the change: 11 failed (every lower-id-first case) and 11 passed. After: 22 passed, twice. Gate: **879 passed, 0 failed, 2 deselected** (134 s). Engine time was 518 s (13:49:39Z–13:58:17Z) against ≈750 s expected. Receipt `published_head=yes`.

`slowest_waste`: none. The 136 s G1 enumeration is what the audit used.
