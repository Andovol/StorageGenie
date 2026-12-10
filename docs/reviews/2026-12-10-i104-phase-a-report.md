ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=53 exit=0 commit=7da06d311df6226d63e1e44f4019b33287741edd excluded=2824 inlined=11 inline_bytes=74790 inline_dropped=0 excerpts=1 excerpt_bytes=1351 denied=0
**Extra files inlined beyond prompt list:** `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `docs/reviews/2026-12-10-i104-phase-a-prompt.md`. (Not provided: `backend/app/api/v1/evidence.py:40-51,72-180` outside context snippets, tests, export/backup code, other callers.)

**(1) Pick: O1 (per-household uniqueness) (`opinion`).**
`store_evidence` (`evidence_service.py:194-197,262`), `POST /v1/evidence` (`evidence.py:76-80`), and `store_scene_render_evidence` (`openrouter.py:651-654`) all dedupe via unqualified `filter_by(sha256=sha)` against `Evidence.sha256` (`unique=True`, `models/evidence.py:24`). O1 fixes the root constraint `(household_id, sha256)`, keeps `sha256` as the true content digest (preserving `audit_service.record` semantics at `evidence_service.py:249-258` and `store_scene_render_evidence`), and allows stock/shared photos across households. O2 breaks legitimate multi-household uploads; O3 corrupts `sha256` semantics by overloading the digest with household identity (`evidence_service.py:295-308`); O4 blocks creating a second household. (`AGENTS.md` requires owner sign-off since O1 touches the DB.)

**(2) Missed option: O5 — content-addressed blob store + per-household `Evidence` rows (`opinion`).**
Split a global `evidence_blob` (`sha256` PK, one file on disk) from household-scoped `Evidence` rows (`household_id`, `blob_sha256`, non-unique `sha256`), avoiding duplicate disk files while isolating rows. Would require changing `local_store.py:6-7` (currently household-prefixed).

**(3) Readers of `sha256` / `storage_key` and breakage by option:**
- `evidence.py:76-80`, `evidence_service.py:194-197,262`, `openrouter.py:651-654`: O1/O2/O3 must add `household_id` filter; O4 leaks foreign rows.
- `evidence_service.py:295-308` (`store_text_evidence`): already uses household-salted `digest`; works under O1–O4 (salting becomes redundant under O1).
- `local_store.py:6-7,10-16,19-28` & thumbnails (`evidence_service.py:223-235`): paths already include `household_id`, so O1/O3 work; under O4, household B gets A's `storage_key` and GET/thumbnail routes (`evidence.py:121,139,173`) fail.
- Idempotency path (`evidence.py:52-71`): already checks `ev.household_id == household_id` (`:64`) and returns `ev.sha256`/`ev.storage_key` (`:67-68`). Safe under O1/O2/O4; under O3, returned `sha256` no longer equals `sha256(file_bytes)` (`opinion`).
- Dedupe: O1/O3 dedupe per household; O2 rejects cross-household duplicates; O4 leaks across households.
- Tests, exports, backups: not inlined (`opinion`: O3 breaks raw-SHA256 assertions/exports; O1 breaks callers expecting global `Evidence.sha256` uniqueness; O2 breaks cross-household upload tests).

**(4) O1 SQLite migration & re-run risks:**
SQLite cannot `ALTER` away `unique=True` (`models/evidence.py:24`), so Alembic must use `batch_alter_table("evidence", recreate="always")` to rebuild the table with non-unique `ix_evidence_sha256` plus `UniqueConstraint("household_id", "sha256")` (after `20261205_sg385_asset_kind.py`). Re-run risks: leftover `_alembic_tmp_evidence` from an aborted run; checking only table existence fails—must inspect indexes/constraints before altering; dropping `evidence` with `PRAGMA foreign_keys=ON` can trigger `asset_evidence` `ON DELETE CASCADE` (`models/evidence.py:12`), wiping links (`opinion`); any duplicate `(household_id, sha256)` rows fail index creation.

**(5) Riskiest unverified premise:**
Full `evidence.py:40-180`, tests, exports/backups, and other `store_evidence`/`Evidence.sha256` callers are missing from this snapshot (`evidence.py:76-80` is only a snippet, leaving `:81-120` unseen), so hidden global-uniqueness readers or `ON DELETE CASCADE` behavior on live SQLite remain unverified (`opinion`).
