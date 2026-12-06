ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=45 exit=0 commit=b769a3a45077f1a8d2c18212ff016e91ae75524f excluded=2707 inlined=25 inline_bytes=131479 inline_dropped=1 excerpts=0 excerpt_bytes=0 denied=0
Extra files read: `AGENTS.md` (Values table, Project rules), `.gitignore`, `docs/releases/2026-12-06-sg386.md`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `backend/app/plugins/expiry_tracker.py`.

1. **Case against O2:** `apply_missing` (`backfill_asset_kind.py:92-119`) is insert-only into an unread table (`2026-12-06-sg386.md`). Stopping `backend` forces downtime (37 s+ per `2026-12-06-sg386.md`, plus stopped-state checks), triggers the startup daily reminder pass (`2026-12-06-b2-context.md:9`) mutating `reminder` (`G4`), and diverges from `PRODUCTION_COMMAND` (`docker exec`, `backfill_asset_kind.py:37-40`). `opinion`: for one household, O4 (`BEGIN IMMEDIATE`) avoids downtime and WAL snapshot-upgrade errors without stop/run/start churn.

2. **Unverified premises & challenged facts:**
   - **SQL vs Python equivalence:** `effective_kind_expression()` (`effective_kind.py:35-51`) and `kind_and_winner()` (`:81-110`) diverge on `""`/non-string `category` (SQL returns `""`/`123`; Python falls back to `asset_type`), malformed JSON (SQL errors; Python falls back), and `created_at` ties/NULLs (`ORDER BY created_at DESC, id DESC` vs `ts.timestamp()` float/`-1.0`).
   - **Zero stale rows:** Only `expiry_tracker.py:424` here calls `refresh_asset_kind`; `asset_service.py`/`candidates.py` (D58) are absent, and `apply_missing` never updates existing rows (`:102-107`).
   - **Compose & host state:** `docker-compose.yml` defines `build:` without `image:` and sets `env_file: .env`. `c40fb667…`/`dc03738b…` (`2026-12-06-sg386.md`) and `SG-386r2_rehearse.py` are unverified.

3. **Builder packet walk — STOPs:**
   - **Self-contradictions:** Packet forbids `.env`, yet G3 steps 4–5 run `docker compose run ... backend`, loading `.env` (`docker-compose.yml:14`) and mounting `storage_data` RW (Scope ceiling: storage untouched). Missing `image:` in `docker-compose.yml` risks a forbidden build. Pick specifies `PRODUCTION_COMMAND` (`docker exec`), whereas G3 uses `docker compose run`.
   - **WAL on `:ro`:** G2 step 1 runs SQLite's backup API on a live WAL DB inside `:ro` `data/db`, which can fail needing `-shm` write access (anticipated in G3 step 1, omitted in G2).
   - **Authorised runtimes:** Omits `ls` (G0), `grep` (G4), and G3 step 6's second live dry-run.
   - **Paths & receipt:** Proofs live in `docs/worklogs/SG-388*`, scratch in `output/SG-388-scratch/` (not gitignored), backup in `data/db/SG-388-backup-*.db` (`.gitignore:13`). `git fetch origin refs/notes/storagegenie-coder-reports` stops if missing on `origin`, and Publish omits reading the note back (`AGENTS.md` `{{RECEIPT_CMD}}`).
   - **Time guard:** `opinion`: 10+ containers plus authoring two scripts risk hitting G0's 900 s G3 cutoff.

4. **Settling observation:** Running G1/G2 parity on a consistent live DB copy plus `docker compose config --images` settles whether real data triggers SQL/Python or stale-row mismatches and whether `docker compose run` resolves `release-sg386` without building.
