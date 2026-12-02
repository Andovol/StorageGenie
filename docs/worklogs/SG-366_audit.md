# SG-366 audit — deploy rider, stage C tail (Muse 1.3 Contributor, xhigh)

**Verdict: 93, no flag. Served live as `release-sg366`; S1, no rollback; ≈241 s; runtime diff `static/` only, served JS equals a local build; census enumerated from `sqlite_master`, identical before/after.**

| ID | Issue | Status |
|---|---|---|
| I52 | Census name diff: the only difference vs SG-354 is `asset_fts_content`, which is a **view** (`backend/app/services/fts.py:46`, `CREATE VIEW IF NOT EXISTS`), excluded by the packet's `type='table'` query — not a missing table. The builder's reason (*"shadow table is absent live"*) is wrong | RESOLVED — next rider enumerates `type IN ('table','view')` |

Deduction: −7 — misdiagnosed the one difference as a missing live table instead of checking the object's type (one `sqlite_master` read would have shown it); otherwise clean.
