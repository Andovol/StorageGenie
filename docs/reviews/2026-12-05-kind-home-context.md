# Context pack — where an item's *kind* permanently lives (D56, 2026-12-05)

## The problem

StorageGenie is a household catalog (FastAPI + SQLite, one live server, one owner). It now gets a second module, Wardrobe (clothing), after Pantry (food). Every item needs one answer to "which module, and which kind inside it" (Pantry: dairy, grains…; Wardrobe: top, jacket, bottom, one-piece, shoes, accessory). Today that answer is computed on every read by a bridge rule. The owner asked (2026-12-05): *"The plan for where "kind" permanently lives touches the app database: bring it to me as its own decision before any build."*

## Evidence

- Today's rule, `backend/app/services/effective_kind.py` (whole file): effective kind = `category` of the newest **accepted** `plugin:expiry-tracker/classification` assertion, else `asset.asset_type`. Implemented as a correlated scalar subquery with `json_extract` (SQLite-only), used in filters, counts and the item page.
- Item table: `backend/app/models/asset.py:20-40` — `asset_type String(50) NOT NULL default "unknown"`; no module column.
- Assertions: `backend/app/models/assertion.py:13-28` — per-field facts with `field_path`, `value_json` (Text JSON), `source_type`, `review_state`, timestamps. Each field's source is shown to the owner from these.
- Plugins: `backend/app/plugins/registry.py` (registration, optional taxonomy); Pantry's `backend/app/plugins/expiry_tracker.py:29-33` (field paths).
- Catalog list/facets: `backend/app/api/v1/assets.py:200-330` (`asset_type` and `kind` filters, facet counts).
- Wardrobe design: `docs/plans/2026-12-05-p2-wardrobe-design.md`; phase plan `docs/plans/2026-11-27-wardrobe-phased-plan.md` (P2).
- Migrations: `backend/alembic/versions/` (head `20261102_sg279_candidate_state`).

## What binds it (not reopened)

- D50 (owner, 2026-12-02): the current rule is "a bridge until P2 settles kind"; **no bulk rewrite of live rows** under that decision; saved searches keep the filter they were saved with.
- D49: Wardrobe stays hidden until an end-to-end walk on mock clothes passes; garments must never leak into Pantry, its counts, expiry views or reminders, and vice versa.
- The app database is a declared sensitive area: any plan touching it goes to the owner. A backup-and-restore drill passed on synthetic data (P1); it is re-run with Wardrobe data before real clothes go in.
- Upload cap and the original-photo rule are unrelated and unchanged.

## Options (no pick)

- **K1 — Assertions only.** No schema change. A garment's part is an accepted `plugin:wardrobe/part` assertion; module is which plugin's kind assertion is accepted; the effective-kind rule is generalised over registered plugins.
- **K2 — Two columns on the item.** Add `module` and `kind` to `asset`, written in the same transaction that accepts a kind assertion; assertions stay the history and source. Needs a migration and a one-time backfill of live rows from today's rule.
- **K3 — Reuse `asset_type`.** Store a module-prefixed kind (`pantry.dairy`, `clothing.top`) in the existing column; rewrite live rows to the new form.
- **K4 — A side table.** New `asset_kind(asset_id PK, module, kind, source_assertion_id)`, written with each accepted kind assertion; backfilled from today's rule; the item table is untouched and the table can be dropped to roll back.
- **K5 — Defer.** New garments use K1 now; Pantry keeps the bridge; the permanent home is decided after P3.

## Questions

Q1. Which option should be the permanent home of (module, kind), and why?
Q2. What must the first build slice prove before it touches the live database (tests, restore, leakage)?
Q3. What is the riskiest premise above that you could not verify in the named files?
