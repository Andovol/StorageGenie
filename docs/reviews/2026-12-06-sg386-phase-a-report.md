ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=79 exit=0 commit=f935e29fa5cb9d0a0ed1f93e01baa863ae778fa5 excluded=2690 inlined=21 inline_bytes=148102 inline_dropped=3 excerpts=0 excerpt_bytes=0 denied=0
**Files read beyond those named:** None (`backend/app/services/candidates.py` was not inlined).

**(1) Pick: O2**
- Separates test fixes from live DB access, honoring `SG-295`'s zero product/test-byte ceiling (`docs/packets/SG-295-deploy-rider-candidate-state-migration.md:5`, §Scope ceiling) and avoiding Muse's 1100 s stop-rule breaches (`docs/reviews/2026-12-06-sg386-rider-context.md:8`).
- Preserves real-data copy rehearsal over O3: Alembic runs non-transactionally on SQLite (`rider-context.md:12`, `SG-295:17`), `20261205_sg385_asset_kind.py:49-52` adds FKs to `asset`/`assertion`, and SG-385 already wires `refresh_asset_kind` into live writers (`asset_service.py:86,128`, `expiry_tracker.py:650`). Rehearsal proves backup, restore, and serving (`SG-295` §G3) before touching live. (`opinion`: timing/risk margin.)

**(2) Missed option:**
Two slices with a **scoped** copy rehearsal: Slice 1 fixes pins + gate; Slice 2 rehearses `create_table`/index interruption, restore, and `release-sg382` serving on a real-data copy without SG-279's `split`/`merged` checks. (`opinion`)

**(3) Model policy (`AGENTS.md` §Configuration table, "Model policy"):**
- O2: Slice 1 (tests only, no live data) runs on `opencode-go/muse-spark-1.3-contributor effort=xhigh`. Slice 2 touches the sensitive live DB (`rider-context.md:6`), requiring `openai/gpt-6.1-terra` medium (Muse trains on prompts).
- O1/O3: touches live DB, requiring `openai/gpt-6.1-terra` medium.

**(4) Fixing the pinned tests:**
- `backend/tests/test_sg279_rehearsal.py`: pass `NEW_HEAD` (`"20261102_sg279_candidate_state"`, line `21`) instead of `"head"` to both `command.upgrade` calls (line `116` and the refusal-branch re-upgrade), isolating SG-279 from later migrations.
- `backend/tests/test_backup_drill.py:433`: resolve current head from `alembic` in `BACKEND_DIR` (like `_sg374_run_alembic_head`, e.g., `alembic heads`) instead of hardcoding `"20261102_sg279_candidate_state"`, and assert `manifest["alembic_version"]` matches it.

**(5) Riskiest unverified premise:**
Treating SG-385 as safe because it "only creates an empty table" with an early return (`20261205_sg385_asset_kind.py:29-30`, `rider-context.md:12,17,24`): non-transactional failure between `create_table` (`31-54`) and `create_index` (`55`) satisfies `_has_table("asset_kind")`, so a retry silently skips the index; meanwhile `asset_kind.py`, `candidates.py:968`, and `release-sg382` recovery readiness are unverified here, yet live writers run `refresh_asset_kind` immediately in S3 (`SG-295:26`).
