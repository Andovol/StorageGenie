# SG-392 G1 — picker enumeration (2026-12-07)

Criterion: every `order_by` over an `Assertion` model (any alias, e.g. `_Assertion`)
in `backend/app` whose first key is `created_at` descending and that has NO
`id` descending second key. The first row (or the first row per group) is taken
as "the newest" → picker. `date +%s` at goal start: 1796651400.

## Search 1 — `rg -n -U 'order_by\(\s*_?Assertion\.created_at\.desc\(\)\s*\)' backend/app --glob '!**/__pycache__/**'`

16 hits, all pickers, all newest-wins (`.first()` or first-per-group). Expected
`UNVERIFIED — my grep on 0c3f0743` was 16 pickers in 8 files at the same paths;
observed is identical — difference: none.

## Search 2 — `rg -n 'created_at\.desc\(\)' backend/app --glob '!**/__pycache__/**'` — every hit classified

- `backend/app/services/chat/service.py:113` → picker → changes in G3 (`_active_assertion`, `.first()`).
- `backend/app/services/chat/service.py:208` → picker → changes in G3 (`build_catalog` batch, first per `(asset_id, field_path)`).
- `backend/app/api/v1/assets.py:367` → picker → changes in G3 (`_gone_reasons` batch, first per `asset_id`).
- `backend/app/api/v1/assets.py:465` → not a picker (not an `Assertion`; `Asset.created_at.desc(), Asset.id.desc()` already tied).
- `backend/app/api/v1/assets.py:894` → not a picker (not an `Assertion`; `SavedSearch` already tied).
- `backend/app/services/planning/service.py:99` → picker → changes in G3 (`_active_assertion`, `.first()`).
- `backend/app/services/planning/service.py:131` → picker → changes in G3 (`build_catalog` batch, first per `(asset_id, field_path)`).
- `backend/app/services/planning/service.py:496` → not a picker (not an `Assertion`; `PlanningSuggestion` already tied).
- `backend/app/services/analytics/service.py:110` → picker → changes in G3 (`_active_assertion`, `.first()`).
- `backend/app/services/analytics/service.py:197` → picker → changes in G3 (`_fetch_active_assertion_maps` batch, first per `(asset_id, field_path)`).
- `backend/app/services/asset_service.py:221` → picker → changes in G3 (`get_gone_reason`, `.first()`).
- `backend/app/services/expiry_engine.py:91` → picker → changes in G3 (`_accepted_classification_slug`, `.first()`).
- `backend/app/services/expiry_engine.py:114` → picker → changes in G3 (`_accepted_expiry`, `.first()`).
- `backend/app/services/expiry_engine.py:127` → picker → changes in G3 (`_latest_active_expiry`, `.first()`).
- `backend/app/services/expiry_engine.py:225` → picker → changes in G3 (`_fetch_expiry_assertion_maps` batch, first per group).
- `backend/app/api/v1/review_tasks.py:76` → not a picker (not an `Assertion`; `ReviewTask` already tied).
- `backend/app/api/v1/jobs.py:123` → not a picker (not an `Assertion`; `Job` already tied).
- `backend/app/services/opened_countdown.py:57` → picker → changes in G3 (`_accepted_opened_date`, `.first()`).
- `backend/app/plugins/expiry_tracker.py:358` → picker → changes in G3 (`_active_assertion`, `.first()`).
- `backend/app/plugins/expiry_tracker.py:501` → picker → changes in G3 (`_candidate_committed_date`, `.first()`).
- `backend/app/plugins/expiry_tracker.py:678` → picker → changes in G3 (`_accepted_classification_category`, `.first()`).

Picker total: 16 in 8 files. Not-a-picker total in search 2: 5 (all non-`Assertion` models that already carry `id.desc()`).

## Search 3 — `rg -n 'desc\([^)]*created_at|sorted\(|max\(|min\(|relationship\([^)]*order_by' backend/app --glob '!**/__pycache__/**'` — classification

14 hits total. 1 is the catalog rule itself (already total-ordered, not a G3 target);
13 are unrelated spellings set aside:

- `backend/app/api/v1/assets.py:561` → unrelated (`sorted` over `asset_type_counts` dict, not `Assertion` rows).
- `backend/app/api/v1/assets.py:562` → unrelated (`sorted` over `status_counts` dict).
- `backend/app/api/v1/assets.py:564` → unrelated (`sorted` over `kind_counts` dict).
- `backend/app/services/lifecycle.py:64` → unrelated (`sorted` over `allowed_next` state list).
- `backend/app/plugins/registry.py:78` → unrelated (`sorted` over plugin ids).
- `backend/app/services/enrich/scoring.py:73` → unrelated (`min` DP recurrence, not rows).
- `backend/app/services/job_service.py:155` → unrelated (`sorted` rows by `step_name`).
- `backend/app/services/effective_kind.py:93` → not a G3 picker (already total-ordered: `max(candidates, key=_assertion_sort_key)` where `_assertion_sort_key` is `(created_at, id)`; the catalog reference).
- `backend/app/services/providers/reader.py:249` → unrelated (`min` calendar clamp).
- `backend/app/services/opened_countdown.py:45` → unrelated (`min` calendar clamp in `add_months`).
- `backend/app/services/analytics/service.py:254` → unrelated (`sorted` over `Counter(asset.status)` dict).
- `backend/app/services/signals.py:165` → unrelated (`min` pixel arithmetic).
- `backend/app/services/signals.py:314` → unrelated (`sorted` over `Counter(row.kind)` dict).
- `backend/app/services/expiry_engine.py:66` → unrelated (`sorted` over `tier_defaults` windows).

Unrelated set aside: 13. Already-tied: 1 (`effective_kind.py:93`). No `relationship(order_by=...)` hits.

## Oldest-wins check

No picker takes the oldest: every hit above takes `.first()` (or first-per-group)
as the newest. No STOP before G3.

## Old-test shape — `rg -n 'created_at=' backend/tests`

16 hits. Each examined for: two `Assertion` rows, same `asset_id` + same
`field_path`, same `created_at`, read through a G1 picker:

- `test_sg272_flow.py:535` → `ReviewTask.created_at`, not an `Assertion` → no.
- `test_sg125_ledger_retention.py:79,126,129,172,173` → ledger `cost` calls / ints, not `Assertion` → no.
- `test_sg385_asset_kind.py:244` → single newer PROPOSED row (`t0+60s`), pair mate differs → no tie.
- `test_sg385_asset_kind.py:272,283` → tie shape (same asset, same `CLASS_FIELD`, same `t0`, accepted) BUT reads through the `asset_kind` writer (`refresh_asset_kind` + parity), never through a G1 picker → no.
- `test_sg369_effective_kind.py:176` → single newer PROPOSED row (`t0+60s`) → no tie.
- `test_sg369_effective_kind.py:199,210` → tie shape BUT reads through the catalog/`asset_kind` writer (`refresh_asset_kind` + `_assert_agree`), never through a G1 picker → no.
- `test_sg136_assertion_batch.py:126` → `Asset.created_at`, not `Assertion` → no.
- `test_sg136_assertion_batch.py:148` → `Assertion` rows but `created_at` distinct per `(i, j)` (`i*10+j`) → no tie.
- `test_sg389_catalog_reads_table.py:200,210` → same asset+field but `created_at` differs (`t0` vs `t0+60s`) → no tie.

Result: *none* — no old test gives two same-asset same-field same-`created_at` `Assertion` rows and reads through a G1 picker. Any G3 red in old tests is a defect, not an expected move.
