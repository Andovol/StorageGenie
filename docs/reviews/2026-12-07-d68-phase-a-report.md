ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=55 exit=0 commit=81de51ed47ce248eedd3d0db25958ae74dde882c excluded=2754 inlined=17 inline_bytes=114816 inline_dropped=0 excerpts=0 excerpt_bytes=0 denied=0
Not provided in snapshot: `docs/worklogs/SG-396_report.md`, `docs/worklogs/SG-396_audit.md`.
Read beyond prompt list: `docs/reviews/2026-12-07-d68-phase-a-prompt.md`, `docs/packets/SG-396-d65-live-food-kind-repair.md`, `docs/plans/2026-12-07-d65-food-kind-at-source.md`, `backend/app/services/effective_kind.py`, `backend/app/plugins/expiry_tracker.py`.

1. **Options**
- **A — Audit-trail check on the 1 `meat` item first (read-only):** Inspect `audit_event` and `assertion` provenance (`2026-12-07-d68-context.md:5`) before deciding on live writes.
  - *Gives:* Distinguishes an intentional owner edit from an API/test write (`asset_service.py:60-70,118-123`).
  - *Costs:* Adds a read-only check before the 3 unconfirmed items are repaired (`opinion`).
- **B — Re-approve SG-396 for `3/1` + owner classifies the 1 `meat` item in app:** Update SG-396's stop count from `4/0` to `3/1` (`SG-396-d65-live-food-kind-repair.md:20`) and run `repair_food_kind.py` unchanged (`repair_food_kind.py:75-105`), leaving the 4th item for the owner (`2026-12-07-i88-d65-final.md:7`).
  - *Gives:* Applies the already-rehearsed 3-item fix (`2026-12-07-d68-context.md:3`) with zero code change and keeps the accepted-fact safeguard (`repair_food_kind.py:5-7`).
  - *Costs:* Requires owner re-approval; the `meat` item stays without module `pantry` (`asset_kind.py:18-26`) until owner action.
- **C — Override the accepted `meat` fact via script (`4/0`):** Relax `repair_food_kind.py:93-100` to supersede accepted `asset_type` assertions.
  - *Gives:* Repairs all 4 items in one slice.
  - *Costs:* Requires code edit, deploy rider, and re-rehearsal; risks overwriting a real owner choice (`2026-12-07-d68-context.md:5`).
- **D — Drop SG-396; owner classifies all 4 in app:** Owner sets *Food & beverages* in UI (`2026-12-07-i88-d65-final.md:7`).
  - *Gives:* Zero live-DB downtime; all 4 gain accepted classification and Pantry visibility (`2026-12-07-i88-d65-final.md:3`).
  - *Costs:* Manual clicks (`2026-12-07-i88-d65-final.md:7`) and discards rehearsed SG-396 (`opinion`).

2. **Pick:** **Option A** (`opinion`). Checking the 1 `meat` item's audit trail first (`2026-12-07-d68-context.md:5`) avoids preserving test artifacts or overwriting owner intent, with zero live-DB risk, before choosing B or D.

3. **Unmentioned approach:** Map `"dairy"` and `"meat"` to `"pantry"` in `MODULE_FOR_KIND` (`asset_kind.py:18-26`) instead of mutating live `asset_type` rows. That covers W-a3 module filtering for all 4 items without overriding accepted facts, though `effective_kind` still displays raw sub-kinds (`effective_kind.py:67-97`).

4. **Riskiest unverified premise:** Assuming `source_type="user"` on the accepted `meat` fact proves an owner choice and that the owner can easily re-classify it in the UI (`2026-12-07-d68-context.md:5,7`). `create_asset`/`update_asset` hardcode `source_type="user"` even for `actor="api"` (`asset_service.py:48,65,114,121`) without creating a `classification` assertion (`effective_kind.py:67-97`), and which UI screen edits an unlisted item's kind is `UNVERIFIED` (`2026-12-07-d68-context.md:7`).
