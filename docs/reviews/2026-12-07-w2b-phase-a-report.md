ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=70 exit=0 commit=33b368a9470662e04dafd15da5bfadfacb1098b3 excluded=2724 inlined=16 inline_bytes=149800 inline_dropped=3 excerpts=0 excerpt_bytes=0 denied=0
**Extra files read:** `CLAUDE.md`, `.review-include`, `backend/app/config.py`, `docs/plans/2026-12-06-w-a2-slicing.md`, `.review-exclude`. (`backend/app/services/asset_service.py` and `backend/app/api/v1/assets.py` were not provided.)

**1. `id DESC` vs shared helper; what could break**
Adding `Assertion.id.desc()` aligns the pickers with `_assertion_sort_key` (`effective_kind.py:61-68`) and `list_suggestions` (`planning/service.py:451` area). A shared ordering constant or query helper is preferable to 16 manual edits to prevent drift while keeping callers' distinct predicates (`accepted` vs active) and batching intact (`opinion`).
What could break:
- Because `id` is a UUID string, `id DESC` can flip any test or caller that previously relied on SQLite insertion order during a `created_at` tie.
- In `expiry_engine.py:166-237` and `analytics/service.py:180-209`, batch loops skip malformed newest rows and fall through to older ones, whereas `.first()` pickers (`expiry_engine.py:84-93`, `effective_kind.py:71-106`) do not; adding `id DESC` does not fix that discrepancy.

**2. Proving tie order on SQLite**
Insert two assertions with identical `created_at`: insert the smaller `id` (e.g. `"0000..."`) first and the larger `id` (`"ffff..."`) second, plus the reverse-order pair. Without `id DESC`, SQLite's rowid order returns the first-inserted `"0000..."` row; with `id DESC`, `"ffff..."` wins in both orders.

**3. P5 (`frontend/src/components/AssetCard.tsx:61`)**
- **Change it:** Honors `docs/plans/2026-12-06-w-a2-slicing.md`, costs a one-line edit + test, but touches unused UI code (`opinion`: needs `Asset` type check, not provided).
- **Delete it:** Removes dead code, but diverges from the approved plan and drops a ready component if planned for reuse (`opinion`).
- **Drop/defer P5 (`opinion`: preferred):** Keeps SG-392 backend-only; cost is leaving `AssetCard.tsx:61` showing `asset_type` until wired or removed.

**4. Unsuggested approach**
Replace Python-side deduplication in batch readers (`expiry_engine.py:225`, `analytics/service.py:197`, `chat/service.py:208`, `planning/service.py:131`) with a SQL `ROW_NUMBER() OVER (PARTITION BY asset_id, field_path ORDER BY created_at DESC, id DESC)` query keeping `rn = 1`. This unifies batch and `.first()` behavior and stops silent fall-through on malformed newest rows.

**5. Riskiest unverified premise & missed pickers**
- **Premise:** `id DESC` guarantees "newest wins." With random UUIDv4 `id`s, same-timestamp ties still pick an arbitrary write (~50% chance older beats newer) unless writes enforce monotonic timestamps/sequences.
- **Missed by grep:** Multi-line `.order_by(...)`, `desc(Assertion.created_at)`, `select(Assertion)`, Python `max`/`sorted`, model `relationship` `order_by`, plus non-`Assertion` tie pickers like `SourceAttribution.retrieved_at.desc()` in `chat/service.py` (`_source_attributions`, `build_catalog`). `asset_service.py:221` and `assets.py:367` remain unverified (not inlined).
