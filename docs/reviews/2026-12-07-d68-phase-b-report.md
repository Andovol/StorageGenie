ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=43 exit=0 commit=9f4f1950cf276c024b242468f73f3d2222b6f3f5 excluded=2754 inlined=20 inline_bytes=121652 inline_dropped=0 excerpts=0 excerpt_bytes=0 denied=0
Read beyond prompt list: `backend/app/services/asset_kind.py`.

**1. Strongest case against the pick**
- **Two live-DB touches (`opinion`):** If the skipped `meat` item is an API test write, SG-396r1 stops the app and edits 3 rows, then another decision/slice must touch live DB again—avoidable by running Phase A's read-only check first (`opinion`).
- **No Pantry UI change:** `repair_food_kind.py` (`apply_repairs`) writes `proposed` `asset_type` with `source_assertion_id` NULL, so Pantry still hides all 4 items until owner acceptance (`docs/reviews/2026-12-07-i88-d65-final.md`).
- **Custom check SQL:** `repair_food_kind.py` ignores `audit_event` and import timestamps; SG-396r1 must add new queries to the check/rehearsal scripts.

**2. Unverified premises, challenged**
- **`source_type`/`actor` separates owner from test:** `asset_service.py` (`create_asset`, `update_asset`) hardcodes `source_type="user"` with default `actor="api"`; whether live UI edits use a distinct `actor` is `UNVERIFIED`.
- **"Before or after import" exists:** Items from `create_asset` have no import event (`asset.create` and `asset.accepted` share one commit), leaving import ordering undefined.
- **Owner can edit `meat` in-app:** Which screen edits an unclassified item's kind is `UNVERIFIED` (`docs/reviews/2026-12-07-d68-context.md`), and `meat` has no module (`asset_kind.py` `MODULE_FOR_KIND`).

**3. SG-396r1 packet changes & builder STOPs**
Update every `4` / `4/0` / `+4` / `5` expectation in `SG-396-d65-live-food-kind-repair.md` or the builder stops:
- **Selection (`G2.2`, `G3.4`, `A4`, `A5`, `A8`):** `selected=3 skipped_owner_confirmed=1` (`dairy=2, meat=1`), else **S0** (`G2.2`) or **S1** (`G3.4`) **STOP**.
- **Apply/post-checks (`G2.3`, `G2.4`, `G3.6`, `G4`, `A4`–`A6`, `A8`):** `repaired=3`, assertions `+3`, audit events `+3`, kinds `food_beverages=4, meat=1, medicine=1, unknown=1`. Unchanged `G3.6` triggers an **S2 backup restore**; `G4` flags `meat` remaining.
- **Scope/naming (`G1`, `G3.3`, `A7`, `Scope ceiling`):** Authorize read-only provenance SQL on the skipped item (enums/ordering only, no id/name) and update `SG-396` paths/scratch/notes to `SG-396r1`.

**4. Settling observation**
A read-only query of the skipped `meat` item's `audit_event` rows (`actor`, `action`, timestamp order) and `asset_type`/`classification` assertions (`source_type`, `review_state`) settles test write vs. owner edit before any live write.
