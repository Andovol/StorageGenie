# SG-385 G3 — writer hit map: every code path that can move an item's kind

Criterion (packet G3): any path in `backend/app` that (a) creates an `Asset`,
(b) changes `Asset.asset_type`, (c) inserts a classification assertion
(`field_path == CLASSIFICATION_FIELD`), changes one's `review_state`,
`value_json`, `field_path` or `created_at`, or deletes one — including generic
writers taking `field_path` as an argument (`upsert_assertion`,
`assertion_service.py:9-46` — callers traced). One line per hit: the call
added, or *not a writer* with one reason.

Method (`rg`, run from repo root; counts quoted):

- `rg -n "Asset\(" backend/app` → **3 hits**: 1 class def
  (`models/asset.py:19`) + exactly 2 constructions (below).
- `rg -n "Assertion\(" backend/app` → **6 hits**: 1 class def
  (`models/assertion.py:13`) + 5 constructions (below).
- `rg -n "upsert_assertion" backend/app` → **12 lines**: 1 def
  (`assertion_service.py:9`), 2 import/use in `api/v1/assets.py:634-636`,
  1 import + 8 call sites in `asset_service.py`.
- `rg -n "_write_assertion" backend/app` → **12 code lines**: 1 def
  (`expiry_tracker.py:362`) + 11 call sites, of which exactly 1 passes
  `CLASSIFICATION_FIELD` (`:591`).
- `rg -n "CLASSIFICATION_FIELD" backend/app` → **26 hits** (same as SG-384);
  exactly 1 is a write (`expiry_tracker.py:591`), the rest are reads/filters.
- `rg -n "\.asset_type\s*=|setattr\(.*asset_type" backend/app` → only the
  `update_asset` loop (`asset_service.py:119-124`); the only other
  `asset_type ==` line is a read filter (`api/v1/assets.py:276`).
- `rg -n "created_at\s*=" backend/app` → **0 hits**: nothing assigns it.
- `rg -n "\.delete\(|db\.delete" backend/app` → deletes exist only for
  saved-search (`assets.py:913`), relation (`relations.py:171`), location
  (`locations.py:212,252`) and `ProviderCall` (`reader.py:275`) rows — never
  `Asset` or `Assertion` (asset removal is a soft `status` change).

## Hits — refresh call added (4 sites, 3 files)

| # | Site | Call added |
|---|---|---|
| H1 | `backend/app/services/asset_service.py:46` `Asset(` in `create_asset` | `refresh_asset_kind(db, asset)` after the evidence link, before audit/commit (same transaction) |
| H2 | `backend/app/services/asset_service.py:119-124` `update_asset` loop (`setattr` + `upsert_assertion`) | `if "asset_type" in payload: refresh_asset_kind(db, asset)` after the loop — only an `asset_type` change can move the kind on this path |
| H3 | `backend/app/services/candidates.py:889` `Asset(` in `_create_asset_for_candidate` | `refresh_asset_kind(db, asset)` before `return` (caller `commit_candidate` commits; same transaction) |
| H4 | `backend/app/plugins/expiry_tracker.py:591` `_write_assertion(..., CLASSIFICATION_FIELD, ..., "accepted")` in `classify_asset` | `refresh_asset_kind(db, asset)` before `return` (route `plugins.py:149` commits; same transaction) — the only caller passing `CLASSIFICATION_FIELD` |

## Hits — not a writer (one reason each)

- `asset_service.py:60-66,70-77` `Assertion(` (asset_type/quantity/unit/condition/status + display_name in `create_asset`) — covered by H1's refresh in the same transaction (asset_type assertions never feed the rule; the rule reads the `Asset` column).
- `candidates.py:916` `Assertion(` loop — covered by H3's refresh; a classification cannot reach it (`field_path not in ALLOWED_CANDIDATE_FIELDS` raises at `:906-907`; `category_proposed` is a different field path, always gated `proposed`).
- `assertion_service.py:26` `Assertion(` + `:25` supersede (generic `upsert_assertion`) — traced all 8 callers: `update_asset` loop (fields limited to display_name/asset_type/quantity/unit/condition/status; asset_type covered by H2), `mark_gone` (`status` + `gone.reason`), `put_back` (`status` + `gone.reason`), `merge_asset_redirect` (`status` + `merge.merged_into`), `adjust_quantity` (`quantity`), `delete_asset` route (`api/v1/assets.py:636`, `status`): none passes `CLASSIFICATION_FIELD`.
- `expiry_tracker.py:377` `Assertion(` in `_write_assertion` (generic) — the only kind-affecting caller is H4; the other 10 call sites write `EXPIRY_FIELD` (`:442,568,573,603,799,871`), `OPENED_DATE_FIELD` (`:727,753`) or `EXTENSION_PREFIX` (`:662`), never the classification field.
- `expiry_tracker.py:375` / `assertion_service.py:25` `review_state = "superseded"` — same-transaction supersession inside H4 / the traced upserts above; no standalone path.
- `asset_service.py` `mark_gone` / `put_back` / `merge_asset_redirect` / `adjust_quantity` / `attach_evidence` / `get_gone_reason` — `status`/`quantity`/`gone.reason`/`merge.merged_into`/evidence/audit only.
- `api/v1/assets.py:636` `delete_asset` — `status → ARCHIVED` only (soft delete, no row removal).
- `api/v1/assets.py:618,902-913`, `relations.py:153-171`, `locations.py:192-252`, `providers/reader.py:275` deletes — non-`Asset`/`Assertion` rows (quoted above).
- `signals.py:263` `value_json=` — `Observation` rows (barcode/OCR/EXIF/phash), not `Assertion`.
- `dedup.py`, `enrich/*`, `exports.py`, `analytics/*`, `chat/*`, `planning/*`, `expiry_engine.py`, `opened_countdown.py`, `job_service.py` — reads only on every kind path (no `Asset(`/`Assertion(` construction, no `upsert`/`_write_assertion` call, no `asset_type` assignment).
- `created_at` — zero assignments in `backend/app`; tie order can only come from clock-equal server defaults, handled by the `id DESC` half of the rule.

## SG-385-R expectation — confirmed

Candidate acceptance cannot write a classification — **confirmed**:
`ALLOWED_CANDIDATE_FIELDS` (`candidates.py:97-122`) has no classification
entry, `_create_asset_for_candidate` raises on anything outside it (`:906-907`),
and the closest field (`category_proposed`) rides a different field path as a
gated proposal. Falsified alternative (a hidden classification path in the
candidate flow) does not exist.

## Difference from SG-384's rows

SG-384 maps every kind *reader* (72 rows) plus raw `asset_type` sites; this map
covers only kind-*affecting writes*, so most SG-384 rows are readers here
(covered by "reads only" above). Material differences: (1) SG-384 row 53
("create/update asset_type") splits into H1 + conditional H2 — other
`update_asset` fields need no refresh; (2) the candidate flow (SG-384 rows
54-55) is a writer only via the `Asset` construction (H3), never via
classification — the SG-385-R expectation, confirmed; (3) the generic
`upsert_assertion` (SG-384 Excluded) is traced caller-by-caller here with the
verdict that no classification reaches it.
