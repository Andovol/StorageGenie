# SG-389 G1 — Writer re-check (no product change)

G1 stamp: `1796649657` (`date +%s` at goal start).
Grep commands (quoted literally, run from repo root):

```
rg -n 'CLASSIFICATION_FIELD|review_state\s*=|\.asset_type\s*=|asset_type=' backend/app --glob '!**/__pycache__/**'
rg -n 'refresh_asset_kind' backend/app
```

First search: 67 hits (saved `output/SG-389-scratch/grep1.txt`). Second: 10 hits (saved `output/SG-389-scratch/grep2.txt`).
Refresh sites: `backend/app/services/asset_service.py:86`, `:128`, `backend/app/services/candidates.py:968`, `backend/app/plugins/expiry_tracker.py:650` (plus imports/def at `asset_service.py:11`, `candidates.py:26`, `expiry_tracker.py:24`, `asset_kind.py:7,28`, `asset_kind.py:15` doc-only).

Classification — one line per hit of the first search (`CHANGES` = writes accepted classification / supersedes-rejects accepted one / sets `asset_type` column; otherwise `NO` + reason):

- `api/v1/assets.py:122` — NO (docstring naming gone-reason read rule, not a write).
- `api/v1/assets.py:263` — NO (docstring naming `asset_type=` filter, not a write).
- `api/v1/assets.py:276` — NO (read: `Asset.asset_type == asset_type` filter comparison).
- `api/v1/assets.py:321` — NO (read: passes `asset_type=` filter arg through, no write).
- `api/v1/assets.py:328` — NO (read: passes `asset_type=None` through, no write).
- `api/v1/assets.py:333` — NO (read: passes `asset_type=` through, no write).
- `api/v1/assets.py:338` — NO (read: passes `asset_type=` through, no write).
- `api/v1/assets.py:360` — NO (read: `review_state == "accepted"` filter on gone-reason batch).
- `api/v1/assets.py:385` — NO (import of `CLASSIFICATION_FIELD` string for category-id lookup, not a write).
- `api/v1/assets.py:395` — NO (read: `review_state == "accepted"` filter in `_category_asset_ids`).
- `api/v1/assets.py:444` — NO (read: passes `asset_type=` filter into shared filter set).
- `api/v1/assets.py:536` — NO (read: passes `asset_type=` into facet builder).
- `api/v1/plugins.py:332` — NO (read: extensions list filters `review_state == "accepted"`).
- `services/chat/service.py:43` — NO (constant definition of `CLASSIFICATION_FIELD`, not a write).
- `services/chat/service.py:162` — NO (docstring describing classification read, not a write).
- `services/chat/service.py:177` — NO (read: `field_path == CLASSIFICATION_FIELD` filter).
- `services/chat/service.py:205` — NO (read: `field_path.in_((CLASSIFICATION_FIELD, ...))` filter).
- `services/chat/service.py:239` — NO (read: dict lookup of already-loaded classification).
- `services/asset_service.py:50` — CHANGES (sets `Asset.asset_type` column on create) → refresh `asset_service.py:86` same transaction (same function, after flush, before commit).
- `services/asset_service.py:66` — NO (another field: accepted assertion for `asset_type`/quantity/unit/condition/status/display_name mirror rows on create; the kind reads the `Asset.asset_type` column + classification assertions, never these mirror rows).
- `services/asset_service.py:76` — NO (another field: accepted `display_name` mirror assertion on create, same reason).
- `services/asset_service.py:220` — NO (read: `filter_by(..., review_state="accepted")` in `get_gone_reason`).
- `services/candidates.py:707` — NO (comment noting `category_proposed` commits `proposed`, not a write).
- `services/candidates.py:863` — NO (proposed only: `review_state = "proposed"` for web sources; proposed never counts in the rule).
- `services/candidates.py:865` — NO (read/compute: `_review_state_for(...)` call resolving review state, not a write).
- `services/candidates.py:893` — CHANGES (sets `Asset.asset_type` column in `_create_asset_for_candidate`) → refresh `candidates.py:968` same transaction (same function, before return).
- `services/candidates.py:909` — NO (read: unpacks already-resolved `(source_type, ..., review_state)` tuple, not a write).
- `services/candidates.py:922` — NO (another field: committed `Assertion(..., review_state=review_state)` for `ALLOWED_CANDIDATE_FIELDS` which excludes the classification field per `candidates.py:98-123,965-967`; `category_proposed`/expiry/asset_type rows never count as the kind; the column write at `:893` is the kind writer and refreshes at `:968`).
- `services/effective_kind.py:4` — NO (docstring naming the accepted-classification rule, not a write).
- `services/effective_kind.py:12` — NO (docstring noting the `CLASSIFICATION_FIELD` import, not a write).
- `services/effective_kind.py:32` — NO (import of `CLASSIFICATION_FIELD` string, not a write).
- `services/effective_kind.py:44` — NO (read: `field_path == CLASSIFICATION_FIELD` filter in `effective_kind_expression`).
- `services/effective_kind.py:45` — NO (read: `review_state == "accepted"` filter in the same subquery).
- `services/effective_kind.py:99` — NO (read: in-memory `field_path == CLASSIFICATION_FIELD and review_state == "accepted"` filter in `kind_and_winner`).
- `services/effective_kind.py:120` — NO (docstring naming the accepted-only rule, not a write).
- `services/assertion_service.py:21` — NO (read: `filter_by(..., review_state="accepted")` locating the previous row to supersede).
- `services/assertion_service.py:25` — NO (another field in practice: `prev.review_state = "superseded"` generic supersede, but every caller passes only non-classification fields — `asset_service.py:124` loop fields `display_name/asset_type/quantity/unit/condition/status`, `:270,:316` status, `:271,319,361,422-423` gone/quantity/merge — never `CLASSIFICATION_FIELD`; classification supersede happens only in `expiry_tracker._write_assertion:376` covered below).
- `services/assertion_service.py:31` — NO (another field in practice: generic accepted write, same caller set as `:25`, never the classification field).
- `services/opened_countdown.py:55` — NO (read: `review_state == "accepted"` filter on opened-date lookup).
- `services/planning/service.py:51` — NO (constant definition, not a write).
- `services/planning/service.py:128` — NO (read: `field_path.in_((CLASSIFICATION_FIELD, ...))` filter).
- `services/planning/service.py:145` — NO (read: dict lookup of loaded classification).
- `services/analytics/service.py:60` — NO (constant definition, not a write).
- `services/analytics/service.py:116` — NO (read: `_active_assertion(db, asset_id, CLASSIFICATION_FIELD)` lookup).
- `services/analytics/service.py:194` — NO (read: `field_path.in_([CLASSIFICATION_FIELD, ...])` filter).
- `services/analytics/service.py:202` — NO (read: `field_path == CLASSIFICATION_FIELD` check on loaded rows).
- `services/analytics/service.py:302` — NO (read: raw SQL string fragment naming the classification field for a report, not a write).
- `services/expiry_engine.py:15` — NO (docstring naming accepted-expiry rule, not a write).
- `services/expiry_engine.py:41` — NO (import of field constants, not a write).
- `services/expiry_engine.py:88` — NO (read: `field_path == CLASSIFICATION_FIELD` filter).
- `services/expiry_engine.py:89` — NO (read: `review_state == "accepted"` filter paired with `:88`).
- `services/expiry_engine.py:112` — NO (read: `review_state == "accepted"` filter on expiry lookup).
- `services/expiry_engine.py:162` — NO (read: `latest.review_state == "proposed"` comparison, not a write).
- `services/expiry_engine.py:164` — NO (read: `review_state == "needs_evidence"` comparison, not a write).
- `services/expiry_engine.py:178` — NO (read: `review_state == "accepted"` check on loaded classification map).
- `services/expiry_engine.py:197` — NO (read: `review_state == "accepted"` check on loaded expiry map).
- `services/expiry_engine.py:222` — NO (read: `field_path.in_([CLASSIFICATION_FIELD, ...])` filter).
- `services/expiry_engine.py:230` — NO (read: `field_path == CLASSIFICATION_FIELD` check on loaded rows).
- `plugins/expiry_tracker.py:31` — NO (constant definition, not a write).
- `plugins/expiry_tracker.py:374` — NO (read: `previous.review_state == review_state` equality check for idempotent re-write, not a write).
- `plugins/expiry_tracker.py:376` — CHANGES only when `field_path is CLASSIFICATION_FIELD` (generic `previous.review_state = "superseded"` supersede; the classification caller is `classify_asset:592` accepted) → refresh `expiry_tracker.py:650` same transaction (same function, after expiry branch, before return); for all other callers (`EXPIRY_FIELD`, extensions) it is another field and does not change the kind.
- `plugins/expiry_tracker.py:382` — CHANGES only when `field_path is CLASSIFICATION_FIELD` (generic accepted/proposed write; the classification caller is `classify_asset:592` with `"accepted"`) → refresh `expiry_tracker.py:650` same transaction; expiry/extension callers are another field and do not change the kind.
- `plugins/expiry_tracker.py:592` — CHANGES (writes the accepted classification via `_write_assertion(..., CLASSIFICATION_FIELD, ..., "accepted", ...)`) → refresh `expiry_tracker.py:650` same transaction (same function `classify_asset`, caller commits).
- `plugins/expiry_tracker.py:660` — NO (read: `_active_assertion(..., CLASSIFICATION_FIELD)` delegation).
- `plugins/expiry_tracker.py:675` — NO (read: `field_path == CLASSIFICATION_FIELD` filter).
- `plugins/expiry_tracker.py:676` — NO (read: `review_state == "accepted"` filter paired with `:675`).
- `plugins/expiry_tracker.py:771` — NO (read: `review_state == "accepted"` check helper).

Setter note: `asset_service.py:122` (`setattr(asset, field, payload[field])`) sets the `Asset.asset_type` column when `field == "asset_type"` — CHANGES via the column write → refresh `asset_service.py:128` (conditional `if "asset_type" in payload`, same transaction). It is not matched by the grep (dynamic field name) but is the path `:128` guards; listed here so the map is complete.

Result: every kind-changing path reaches one of `asset_service.py:86,128`, `candidates.py:968`, `expiry_tracker.py:650` — matches SG-385's hit map. No kind-changing path without a refresh. No STOP before G2.
