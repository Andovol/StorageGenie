ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=65 exit=0 commit=339908f067c14a104a2fe1fc29fbf31e7a795c2a excluded=2749 inlined=24 inline_bytes=149638 inline_dropped=2 excerpts=0 excerpt_bytes=0 denied=0
**Files read beyond prompt list:** None (`docs/worklogs/SG-394_audit.md` was not provided).

**1. Running safely & measurements:**
Follow `docs/packets/SG-388-b2-asset-kind-backfill.md:18,24-30` rather than `PRODUCTION_COMMAND`'s `docker exec` (`backend/scripts/repair_food_kind.py:46-49`): rehearse on a SQLite backup-API copy while live; then stop `backend` (`S1`) so no concurrent write/WAL race occurs, take a retained backup and verify its restore, run dry-run (`repair_food_kind.py:106-116`), run `--apply --allow-live` via one-shot `docker compose run` (`S2`), verify before starting `backend` (restoring backup if any check fails), then start (`S3`) and probe health/routes/catalog.
Measure before and after: `select()` counts (`selected`, `skipped_owner_confirmed`, `by old asset_type`), table census, `asset_kind` kind/module counts, `effective_kind.py:81` parity, `integrity_check`/`foreign_key_check`, and non-target row checksums (`test_sg394_repair_food_kind.py:134-143`), confirming `+N` `repair:d65` proposed `asset_type` assertions, `+N` `repair-d65` audit events, 0 new `classification` rows, unchanged `asset`/`asset_kind` counts, and second-run `selected=0`.

**2. Real-data gaps vs. scratch tests:**
- `select()` (`repair_food_kind.py:83-88`) omits `Asset.status` filtering (`test_sg394_repair_food_kind.py:65` seeds only `"ACTIVE"`).
- `apply_repairs()` (`repair_food_kind.py:134-150`) supersedes only `review_state="proposed"`, leaving any `needs_evidence` `asset_type` assertion active, and drops `confidence`/`source_evidence_ids`/`model_json`.
- If an item lacks an `asset_kind` row (`kind_row is None`), `refresh_asset_kind()` (`asset_kind.py:28-55`) inserts one (tests seeded rows for every item, `test_sg394_repair_food_kind.py:116-117`).
- If an accepted `classification` has malformed JSON or no `category`, `kind_and_winner()` (`effective_kind.py:101-116`) still returns `winner_id` and falls back to `asset_type`; `select()` silently skips it (`repair_food_kind.py:91-92`) without counting `skipped_owner_confirmed`.
- Mutating `asset_type` without bumping `version` (`repair_food_kind.py:13,154`) is untested against concurrent app/WAL activity (`opinion`).

**3. Wait or smaller alternative:**
`docs/reviews/2026-12-07-i88-d65-final.md:3,14` notes the Pantry screen lists only `accepted` classifications (`food_beverages=1`, `docs/reviews/2026-12-07-d67-context.md:9`), so this repair changes nothing visible until W-a3 or user acceptance (`opinion`: defer until W-a3 or skip the DB write). Smaller alternative: O1 (`i88-d65-final.md:7,14`)—the owner sets the 4 items' kind in the UI, avoiding downtime and synthetic `repair:d65` rows.

**4. Unsuggested approach:**
Map `"dairy"` and `"meat"` to `"pantry"` in `MODULE_FOR_KIND` (`asset_kind.py:17-25`) and refresh `asset_kind` (`opinion`), preserving original sub-kinds without mutating `asset` or `assertion` (assuming W-a3 filters by `module`, not `kind="food_beverages"`).

**5. Riskiest unverified premise:**
That the 4 live `dairy`/`meat` items (`d67-context.md:9`; origin `UNVERIFIED`, `i88-d65-final.md:3`) are all `ACTIVE`, unconfirmed food items with existing `asset_kind` rows (`source_assertion_id IS NULL`) that `select()` will match (`selected=4`).
