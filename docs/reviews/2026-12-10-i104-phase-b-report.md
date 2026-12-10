ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=31 exit=0 commit=0bc3888e01b21064e3e17bcc64458b3151ce0941 excluded=2824 inlined=16 inline_bytes=67444 inline_dropped=0 excerpts=3 excerpt_bytes=3859 denied=0
**Extra files read beyond prompt:** `docs/reviews/2026-12-10-i104-phase-b-prompt.md`, `backend/app/storage/local_store.py`, `backend/alembic/versions/20261205_sg385_asset_kind.py`, `AGENTS.md`, `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `docs/reviews/2026-12-10-i104-phase-a-prompt.md`.

**Case against O1 + timing:**
- `evidence_service.py:309` (`store_text_evidence`) has a fifth unqualified `filter_by(sha256=digest)` missing from the Architect's list.
- `POST /v1/evidence` (`evidence.py:78-80,103-110`) returns `201` with A's `id` and `storage_key` (no `household_id`), then `GET` (`:121,139,173`) fails `403`. `sg_wardrobe_enabled: bool = False` (`config.py:63`) gates Wardrobe, not `/v1/evidence` or `openrouter.py:652`. Shipping W-c before O1 exposes any multi-household test or caller (`opinion`: ship O1 before W-c).
- Replacing `unique=True, index=True` on `sha256` (`models/evidence.py:24`) via `batch_alter_table` risks DDL failures or losing indexes/`storage_key` uniqueness (`models/evidence.py:26`) if reflection or `copy_from` mismatches the unprovided creation migration (`20261102_sg279_candidate_state.py:33-60` had to redeclare every index/constraint).

**Specific checks:**
1. **Foreign-key premise:** Accurate for `alembic/env.py:36-41` (`engine_from_config` omits `db.py:21-24`'s `"PRAGMA foreign_keys=ON"`), keeping `asset_evidence` `ondelete="CASCADE"` (`models/evidence.py:12`) dormant—*unless* SQLite is compiled with foreign keys on by default or tests invoke Alembic on `db.py`'s engine.
2. **`batch_alter_table` indexes/`storage_key`:** Unproven from named files. Without the `evidence` creation DDL, we cannot tell if `sha256` is a unique index (`ix_evidence_sha256`) or unnamed `UNIQUE`, nor verify `storage_key` (`unique=True`) and `ix_evidence_household_id` survive reflection/recreation. Also, `batch_alter_table` is not idempotent if re-run directly without an inspector guard (`20261205_sg385_asset_kind.py:26-27`).
3. **Timing safety:** Safe *only* while one household exists (`context.md` state, unverified in DB); `POST /v1/evidence` itself is ungated (`evidence.py:45`).

**Unchecked premises challenged:**
- Exact live `evidence` index/constraint names (creation migration missing).
- No other tables with FKs to `evidence.id`, and no unseen callers/tests assuming global `sha256` uniqueness (`exports.py:73` and `assets.py:148-167` do not; other files unseen).
- Zero `(household_id, sha256)` duplicates in the live DB, and O5 reader impact beyond `local_store.py:6-7` (`opinion`).

**Settling observation:**
On a copy of the live DB, log `PRAGMA foreign_keys` inside `alembic/env.py`'s connection and inspect `sqlite_master` / `PRAGMA index_list('evidence')` before and after running `upgrade` twice: confirm `asset_evidence` IDs match, `ix_evidence_sha256` is non-unique, `(household_id, sha256)` is unique, and `storage_key` stays unique.
