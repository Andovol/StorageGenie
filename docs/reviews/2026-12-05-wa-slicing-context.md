# Context pack — how to build and ship the kind table (P2 W-a), 2026-12-05

## The problem

The owner chose where an item's (module, kind) permanently lives (D56, 2026-12-05, *"D56 as recommended"*): a side table `asset_kind(asset_id, module, kind, source_assertion_id nullable)`; a row written when an item is created and whenever its kind is accepted; every catalog read uses it; module `pantry`, `clothing`, or empty (no module yet); live rows backfilled once after a fresh backup with no existing item or fact row changed; undo only while Wardrobe is hidden and holds only mock garments. Full text: `docs/plans/2026-12-05-p2-wardrobe-design.md` § Open. This build touches the live app database, a declared sensitive area, so its plan goes to the owner before any packet runs.

## Evidence

- Inventory of every kind reader/writer: `docs/worklogs/SG-384_inventory.md` (72 rows; leakage list § G5; migration facts § G4; tie order § G3). Its audit: `docs/worklogs/SG-384_audit.md` (rated 91: completeness proved by a method diff, not per hit).
- Items are built in exactly two places: `backend/app/services/asset_service.py:46`, `backend/app/services/candidates.py:889`.
- Kind is accepted at `backend/app/plugins/expiry_tracker.py:586-591` (`classify_asset`), reached from `backend/app/api/v1/plugins.py:130-156`.
- Today's rule: `backend/app/services/effective_kind.py`; tie order differs between it (`:45`, `created_at DESC, id DESC`) and `_active_assertion` (`expiry_tracker.py:355-358`, `created_at DESC` only).
- Leaks today (SG-384 § G5): expiry status without a category, reminders, exports, planning, the unfiltered catalog list and facets, saved searches with an empty query.
- Migration head `20261102_sg279_candidate_state`; SQLite migrations use `batch_alter_table`; newest create-table example `backend/alembic/versions/20261023_sg233_reminder.py`.
- Builder limits (measured): the builder model breached the slice stop rule of 1100 s four times on large slices (1143–1700 s; SG-271, SG-336, SG-371, SG-380); a slice touching 10 files plus a schema took 1143 s (SG-371). Each app-changing build is followed by its own deploy slice (~130–260 s).
- A backup-and-restore drill passed on synthetic data (P1); it is re-run with Wardrobe data before real clothes go in.

## What binds it (not reopened)

D56 above; D50 (no rewrite of existing live rows); D49 (Wardrobe hidden until the mock-clothes walk passes; no leakage either way); every app-changing build is deployed by its own slice right after rating; any plan touching the app database goes to the owner.

## Options (no pick)

**Q1 — slicing.**
- **S1 — one build:** table, writes, backfill, every reader switched, module filters at every leak site.
- **S2 — three builds:** (a) table + model + writes on create/accept + a backfill command, readers untouched, parity tests; (b) every reader switched to the table, tie order unified; (c) module filters at every leak site and the Clothing module registered.
- **S3 — two builds:** (a) as S2(a); (b) readers switched and module filters together.

**Q2 — how live rows get their table row.**
- **B1 — inside the Alembic migration** (data step in `upgrade()`; runs at deploy).
- **B2 — a separate command run by its own deploy slice** after a fresh backup, between the build that adds the table and the build that switches readers.
- **B3 — at app start-up** (an idempotent fill when the app boots).

## Questions

Q1. Which slicing, and why? What order of builds and deploys, including where the live backfill sits?
Q2. Which backfill mechanism, and what must be proved before it runs on the live database?
Q3. The riskiest premise above you could not verify in the named files.
