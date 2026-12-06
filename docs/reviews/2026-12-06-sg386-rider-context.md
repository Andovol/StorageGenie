# Context pack — how to put SG-385's schema migration on the live StorageGenie database (2026-12-06)

Facts only; the Architect's plan is not in this pack (Phase A is blind).

## The app and the live state
- One self-hosted FastAPI + SQLite app (`docker-compose.yml`, `backend/Dockerfile`), one backend container on one server; the live database is `data/db/storagegenie.db` on the host (`/data/db/storagegenie.db` in the container). It holds the owner's real catalog. The database, stored photos and the dispatch host are declared sensitive (`AGENTS.md` § Project rules).
- Live image: `storagegenie-backend:release-sg382`, schema head `20261102_sg279_candidate_state` (release record 2026-12-05).
- Builders are remote coding agents run by a dispatch; the project's model policy (`AGENTS.md` § Configuration table, "Model policy"): every builder slice runs on `muse-spark-1.3-contributor` xhigh, **a sensitive slice (personal or production data) runs `openai/gpt-6.1-terra` medium instead**. Muse has breached a 1100 s working-time stop rule three times on large packets (project notes).

## What must ship
- SG-385 (built and rated, not deployed) added the migration `backend/alembic/versions/20261205_sg385_asset_kind.py`: it creates one empty table `asset_kind` and one index; writes no row. Filling it is a later separate slice ("B2 backfill"), already planned to go to the owner first.
- Alembic runs **non-transactionally** on this SQLite setup (measured earlier on SG-279's rehearsal). The migration's `upgrade()` returns early when the table already exists (`20261205_sg385_asset_kind.py:29-30`).
- New code writes `asset_kind` rows when an item is written (four call sites; `backend/app/services/asset_service.py:86,128`, `backend/app/services/candidates.py:968`, `backend/app/plugins/expiry_tracker.py:650`). Nothing reads the table yet.
- SG-385's full test gate ended **847 passed / 2 failed**: two old tests pin the previous head literal — `backend/tests/test_sg279_rehearsal.py:21` (`NEW_HEAD`, asserted after `command.upgrade(config, "head")` at ~116 and ~235) and `backend/tests/test_backup_drill.py:433`. The project's deploy rule requires a green gate before deploy.

## The project's precedent for a live migration
- `docs/packets/SG-295-deploy-rider-candidate-state-migration.md` (rated 97, 2026-11-07): recovery states S0–S4; inventory + reference-schema compare; rehearsal on SQLite-backup-API copies of real data (upgrade, interrupted migration, restore, previous image serves on the restored file, truncated copy refused); then live stop → backup → `alembic upgrade head` → start; census; release image tag. Its migration rebuilt a table from a hand-written copy (riskier than a create). Downtime measured 77.9 s.
- The last plain (no-migration) deploy, SG-382, took 185 s.

## The decision
How should SG-385's migration go live? Options the Architect sees, with no pick here:
- **O1** One slice: fix the two pins and get a green gate, then the full SG-295-shaped rehearsal and live migration.
- **O2** Two slices: pins + gate first (no live data), then the SG-295-shaped live rider.
- **O3** One slice, lighter: pins + gate, then backup → upgrade → start, without a rehearsal on copies of real data (the migration only creates a table).
Also open: which model runs it, and how to fix the pins.
