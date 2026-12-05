# SG-381 audit — I61 Details kind + I67 one chip (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag. I61: Details keep one *Kind of item* row and give it the effective-kind label when the API serves `kind` (`AssetDetailPage.tsx`, Details rows); I67: the toolbar label and the active-filter copy of *Older kind* removed, the content chip with *Remove* kept (`CatalogToolbar.tsx`, `CatalogPage.tsx`). T-1 and T-5 FAIL before, all 5 PASS twice; frontend 639/639; six old Details files 65/65. ≈330 s engine.**

| Check | Finding | Status |
|---|---|---|
| Diff | read; three product files, changes confined to the named spots | ok |
| Fallback | shapes with no served `kind` keep the statement value (old tests) — the live API always serves `kind` (SG-369) | ok |
| Browser proof | none yet — SG-383 shoots Details and the chip | FIX QUEUED — SG-383 |
