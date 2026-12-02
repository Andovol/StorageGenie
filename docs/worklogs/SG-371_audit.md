# SG-371 audit — D50 screens (Muse 1.3 Contributor, xhigh)

**Verdict: 93, no flag. G1–G6 done: tabs, counts and filter on `kind` with the Gone scope passed to facets; old saved searches keep `asset_type`, new ones store `kind` (server schema accepts it, still `extra="forbid"`); item page and side panel read `kind`; side panel saves through `classifyAsset` with the date question and invalidates list, facets and item; 9 + 2 new tests FAIL → PASS twice; frontend 617/630 with 13 old failures all `expected` (G2, G3, G5), backend 829 with the 2 SG-369 knowns; ≈1143 s.**

| Check | Evidence | Result |
|---|---|---|
| Diff read (Architect) | `useAssets.ts`: `kind`, `status`, `legacyAssetType` in the query keys; `ItemInspectorDrawer.tsx`: `classifyAsset`, non-perishable confirm, three invalidations, PATCH without `asset_type` | ok |
| Scope | 12 files, all inside the ceiling | ok |

## Issues

| ID | Issue | Status |
|---|---|---|
| I57 | Ran 1143 s, 43 s past the 1100 s stop rule, without stopping (finished cleanly; Muse's third breach after SG-271, SG-336) | OPEN — recorded in `docs/coder-profiles.md`; next large packet splits earlier |
| I58 | `ItemInspectorDrawer.tsx` reads `kind` through `(current as Asset & { kind?: string })` casts although `api/types.ts` gained `kind` — the type it uses is not the one extended | FIX QUEUED → SG-372 (type only) |

Deduction: −7 — the stop-rule breach (I57), the casts (I58).
