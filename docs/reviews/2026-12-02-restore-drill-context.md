# Context pack — the P1 restore drill: how to prove a backup comes back, on made-up data, 2026-12-02

For second-opinion Phase A (blind). No recommendation is in this file.

## The problem in plain words

Before real clothes photos go into StorageGenie, the owner wants proof that the app's data can be backed up and restored. The approved plan calls this P1. It must use **synthetic data only** and must never touch the live app's database or photos. Its packets go to the owner before they run.

## Evidence, verbatim

The approved plan, `docs/plans/2026-11-27-wardrobe-phased-plan.md` line 10 (P1 row):

> A backup-and-restore procedure proven on synthetic data only: (1) isolated scratch database and photo folder, seeded, with checks that refuse any live path; (2) a consistent backup of database and photos with writes paused; (3) restore into a second empty scratch place and compare before/after manifests — item IDs, quantities and units, shared-photo links, original photo bytes, each fact's source. No restore screen, schedule or live drill. Re-checked with Wardrobe data before real clothes go in. Its packets touch the app database design and stored photos, so they come to the owner before they run.

Plan table: P1 = 3 builds, 0 riders, no paid AI (same file, line 10). The plan's slice counts are *"the Architect's judgement, not measured"* (line 3).

**What already exists** (read it — this is the starting point, not a blank page):

- `backend/scripts/backup_restore_drill.py` (261 lines, from SG-086, 2026-09-21; re-proven unchanged by SG-126). Its docstring: *"consistent read-only copy, restore-to-temp proof"*, *"the live SQLite database is opened with `mode=ro` and copied through SQLite's native backup API"*. It takes `--prod-db`, `--prod-storage`, `--work-dir`. Phases: per-table counts + `integrity_check` before; SQLite backup API copy; storage tree copy with a sha256 manifest; restore by copying the backup dir to a fresh dir; byte-equality and count equality; a deliberately corrupted copy must fail the gate; counts after == before.
- Its guard `_guard` (`:115-129`) refuses a work dir that equals, contains or is inside the production paths it was **given**; it does not know which paths are live.
- Tests: `backend/tests/test_backup_drill.py` (161 lines; 8 tests, guard cases at `:127-158`).
- Ratings: SG-086 rated 97, SG-126 rated 98 (`docs/ratings.md` lines ~299 and ~490).
- The drill reads the **live** database read-only by design. P1 forbids touching live data at all.
- Comparison today is **counts per table and bytes**; it does not compare item IDs, quantities and units, shared-photo links (`asset_evidence`, `backend/app/models/evidence.py:8-`), or each fact's source (`backend/app/models/assertion.py:22-24`, `source_type`, `review_state`).
- **No write-pause mechanism exists in the app** (a search of `backend/app` for maintenance / read-only / pause found none).
- Config defaults: `database_url = "sqlite:///./data/db/storagegenie.db"`, `storage_root = "./data/storage"` (`backend/app/config.py:12-13`). Live: database `sqlite:////data/db/storagegenie.db`, photos in volume `storage_data:/data/storage` (`AGENTS.md` values table; `docker-compose.yml:9-11`).
- A scratch app on made-up products has been run before on this lane: SG-345 built a fresh SQLite under `output/SG-345-scratch/` by `alembic upgrade head`, started the backend with `SG_PROVIDER_ID=fake` and no keys, never port 8003 (`docs/packets/SG-345-mock-shelf-trial.md:43-60`). Frontend mock products: `frontend/src/components/catalog/mockProducts.ts`.

## Where it lives

`backend/scripts/backup_restore_drill.py`, `backend/tests/test_backup_drill.py`, `backend/app/models/` (asset, evidence, assertion), `backend/app/config.py`, `docker-compose.yml`, `docs/packets/SG-345-mock-shelf-trial.md`, `docs/packets/SG-086-backup-drill.md`, `docs/packets/SG-126-backup-redrill.md`, the plan file above.

## What binds it (not reopened)

- Synthetic data only; no live database or photo read or write; no restore screen, schedule or live drill (plan P1, owner-approved D48).
- The app database, stored photos, dispatch key and host are declared sensitive areas (`AGENTS.md`); every plan touching one goes to the owner.
- Builders on this lane: `/tmp` denied; scratch lives under `output/<ID>-scratch/` and is removed by exact path (`AGENTS.md` project rules).
- No provider or image spend. `G-A7` smaller mechanism; `G-A10` build on what exists.
- Slices on this lane have a run budget of 2100 s and a working stop at 1100 s (Muse builder).

## The options as the Architect sees them (no pick)

**Q1 — shape of the work**
- **S1** extend the existing drill: a synthetic source mode, a live-path refusal, and a semantic manifest, in the existing script and tests.
- **S2** a new, separate synthetic-drill tool beside the old one.
- **S3** the plan's three slices as written (seed + guard; backup with writes paused; restore + manifest compare), whatever the tool.

**Q2 — "writes paused"**
- **W1** stop the scratch app's process for the backup window (synthetic only), then restart it.
- **W2** rely on SQLite's backup API for the database and copy photos first, database last, with a check that every photo the database names exists in the copy.
- **W3** add a pause or maintenance switch to the app itself.

**Q3 — "refuse any live path"**
- **R1** a deny-list of the known live paths and names (`/data/db`, `/data/storage`, the `storage_data` volume, port 8003).
- **R2** an allow-list: every path must resolve under `output/<ID>-scratch/`.
- **R3** both.

**Q4 — what the manifest compares** (beyond counts and bytes): item IDs; quantity and unit; shared-photo links; original photo bytes; each fact's source and state. Anything missing, or anything here that would be noise?

**Q5 — where the synthetic data comes from**
- **M1** through the scratch app's own API (as a user would add items and photos).
- **M2** direct ORM/SQL seed.
- **M3** reuse an existing fixture or mock set.

Closing section — **whole-approach check:** does this prove what the owner needs before real clothes go in, and what would a restore of the *live* app still need that this drill does not prove?
