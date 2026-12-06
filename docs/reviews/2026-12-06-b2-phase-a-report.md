ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=55 exit=0 commit=8e4ef553e74cf389203580a05f0b54e603462635 excluded=2707 inlined=21 inline_bytes=118781 inline_dropped=1 excerpts=0 excerpt_bytes=0 denied=0
Files read beyond those named: none (only `AGENTS.md` first section, `docs/reviews/2026-12-06-b2-context.md`, and the five files it names were used).

1. **Pick: O2** (rehearse on scratch copy; stop backend, fresh backup, apply, start).
   - O3 violates D58's approved rule requiring scratch restore and zero-diff dry-run before live (`docs/plans/2026-12-05-p2-wardrobe-design.md` § D58).
   - O1 runs `backfill_asset_kind.py` against the live DB while the app serves (`backfill_asset_kind.py:21-22`, `:127-132`), creating a gap between backup and commit and exposing `apply_missing` (`:92-119`) to concurrent SQLite WAL writes.
   - O2 makes the backup exact to pre-apply state and eliminates write races (`opinion`: ~37 s downtime, matching `docs/releases/2026-12-06-sg386.md:15`, is negligible for one low-traffic household in `docs/reviews/2026-12-06-b2-context.md:9`).

2. **Missed option (O4, `opinion`):** Keep the app up, but modify `apply_missing` (`backfill_asset_kind.py:98-111`) to open a `BEGIN IMMEDIATE` transaction (with `busy_timeout`) or execute a single `INSERT OR IGNORE ... SELECT` statement, preventing mid-transaction WAL snapshot-upgrade failures without stopping the container.

3. **Parity check:** For every `asset.id`, compare `(asset_kind.kind, asset_kind.module, asset_kind.source_assertion_id)` against both SQL `effective_kinds_for_ids()` (`effective_kind.py:55-68`) and Python `kind_and_winner()` + `MODULE_FOR_KIND` (`effective_kind.py:81-110`, `asset_kind.py:17-25`), plus `COUNT(asset) == COUNT(asset_kind)` and unchanged `asset`/`assertion` counts/checksums (D58).
   - **How it can fail:** Inject `{"category": ""}` or `{"category": 123}` on scratch data (`effective_kind_expression()` returns `""`/`"123"` via `json_extract` at `effective_kind.py:39-51`, while `kind_and_winner()` at `:108-110` falls back to `asset_type`), equal `created_at` ties (`_assertion_sort_key` float at `:75` vs SQL `ORDER BY created_at DESC, id DESC` at `:45`), or a pre-existing stale `asset_kind` row (skipped by `apply_missing` at `:102-107`).

4. **Riskiest unverified premise & race:**
   - **Premise:** That every live writer since `release-sg386` calls `refresh_asset_kind` (`2026-12-06-b2-context.md:5`) and leaves no stale `asset_kind` rows; writer call sites named in D58 (`asset_service.py`, `candidates.py`) are not in this pack, and `apply_missing` (`:102-107`) never repairs existing rows (`opinion`: silent drift activates once W-a2 reads the table).
   - **Race (O1):** `apply_missing` starts a `DEFERRED` SQLite read snapshot at `:102`. If a concurrent live write commits in WAL mode before `:110-111`, SQLite cannot upgrade the stale read snapshot to write (`SQLITE_BUSY` rollback) or conflicts on `asset_kind` insert.
