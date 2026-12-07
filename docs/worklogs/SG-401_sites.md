# SG-401 G1 — analytics stat classification (W-a3b2)

Stamp: `date +%s` at goal start: 1796674521.

## Every value `compute_stats` returns (`backend/app/services/analytics/service.py:249-360`)

### Expiry-tracker stats (filtered in G3 — leave out `clothing` items)

| Value | Where | Why filtered |
|---|---|---|
| `categories.counts[<every taxonomy id>]` / stat `category.<id>` | `:224-235`, `:296-304` | Per-category counts of ACTIVE assets; garments must never count (rule) |
| `categories.uncategorized` / stat `category.uncategorized` | `:225,237,305-310,354` | Unclassified ACTIVE count; a garment with no row / NULL module is still a garment |
| `expiry.{expired,within_7_days,within_30_days,safe,unknown}` | `:226,238-243,318-325,356` | Expiry urgency buckets over ACTIVE assets |
| `waste.expired_untouched` / stat `waste.expired_untouched` | `:227,244-245,326-331,357` | Expired-but-still-active ACTIVE count |

### Catalog-wide stats (unchanged — count everything owned)

| Value | Where | Why unchanged |
|---|---|---|
| `assets.total` / stat `assets.total` | `:252,283,350` | Catalog is "everything owned, in modules" |
| `assets.active` / stat `assets.active` | `:253,284-289,350` | Same |
| `assets.by_status` / stat `assets.by_status` | `:254,290-295,350` | Same, includes garments by status |

### Neither (not item counts)

| Value | Where | Why neither |
|---|---|---|
| `adherence.suggestions.{pending,confirmed,dismissed}` | `:261-268,332-338,358` | Planning-suggestion counts, not assets (expected) |
| `adherence.review_tasks.{open,resolved}` | `:269-276,339-344,358` | Review-task counts, not assets (expected) |
| `categories.taxonomy` (descriptor list) | `:256,352` | Served category names, not a count — extra `neither` beyond the expectation, named here |
| `household_id`, `as_of_date`, `generated_at` | `:347-349` | Metadata, not stats — extra `neither`, named here |

No difference from the expected classification except the two named
descriptor/metadata `neither` rows, which are not item counts at all.

## Readers of these stats

Search run (repo root): `rg -n 'compute_stats|assets\.active|uncategorized|expired_untouched' backend/app frontend/src --glob '!**/__pycache__/**' --glob '!**/node_modules/**'`

Hits and classification:

- `backend/app/services/analytics/service.py` — the definition itself (`compute_stats` at `:249`, aggregation at `:214-246`, insight caller at `:552`). Not a reader assumption.
- `backend/app/api/v1/analytics.py:35` — `GET /v1/analytics/summary` returns `compute_stats` verbatim. Pass-through, no assumption.
- `frontend/src/api/types.ts:342,345` — type declarations for `uncategorized` and `expired_untouched`. Types only.
- `frontend/src/routes/AnalyticsPage.tsx:82,103,109` — renders `assets.active`, `categories.uncategorized`, `waste.expired_untouched` in separate sections (`Assets`, `Categories`, `Signals`); no derived value combines them.
- `frontend/src/routes/ExpiryPage.tsx:313` — renders `categories.uncategorized` as "Items without a shelf life". No arithmetic.
- `frontend/src/routes/PantryPage.tsx:317` — `unsortedCount = categories.uncategorized ?? 0`. No arithmetic.
- `frontend/src/lib/invalidateAssetViews.ts:14` — comment listing `analytics-summary` among invalidated keys. Comment only.
- `backend/app/services/google_taxonomy.py:29,41,170,214` — a different `uncategorized` (Google taxonomy fallback), unrelated to analytics.
- `backend/app/services/candidates.py:128` — comment mentioning `uncategorized`, unrelated.
- `frontend/src/routes/*.test.tsx` (sg312, PantryPage.*, ExpiryPage, AnalyticsPage, theme-adoption, sg307r1, sg318, sg300, sg302, sg308, sg271, sg272, query-error-alerts, sg381) — test mocks of the summary shape. Mocks only.
- Insight prompt `backend/app/services/providers/prompts/analytics-insights-v1.md` — read whole (56 lines). It reasons ONLY from the supplied `{id, label, value, source}` rows, one sentence per cited stat id, at most 6 sentences. It never sums categories, never references `assets.active`, and never assumes any equality between stats. After G3 the filtered stats' `source` strings will state that clothing items are left out, which is exactly the meaning the prompt reads.

**Sum-equality answer: no reader assumes `assets.active` equals the sum of the category counts plus `uncategorized`.** The page renders each number in its own section with no derived total. Once a garment exists the equality breaks by design (garment counted in `assets.active`, in no category and not in `uncategorized`) — a finding to report, not a STOP.

## Tests that may now move

Search run (repo root): `rg -n '"(top|jacket|bottom|one-piece|shoes|accessory)"' backend/tests`

```
backend/tests/test_backup_drill.py:300:            asset_type="accessory",
backend/tests/test_sg397_module_filter.py:127:    # (kind falls back to asset_type "top").
backend/tests/test_sg397_module_filter.py:129:        session, household_id, {"display_name": "SG397 Tee", "asset_type": "top"}
backend/tests/test_sg397_module_filter.py:139:        session, household_id, {"display_name": "SG397 Jacket", "asset_type": "top"}
backend/tests/test_sg399_module_param.py:6:- garment: asset_type="top" -> kind top / module clothing (ACTIVE)
backend/tests/test_sg399_module_param.py:9:- archived garment: asset_type="jacket" -> kind jacket / module clothing,
backend/tests/test_sg399_module_param.py:69:        session, household_id, {"display_name": "Tee", "asset_type": "top"}
backend/tests/test_sg399_module_param.py:83:        session, household_id, {"display_name": "Old Jacket", "asset_type": "jacket"}
backend/tests/test_sg399_module_param.py:149:        empty = _list(client, hh, module="pantry", kind="top")
backend/tests/test_sg399_module_param.py:159:        assert narrowed["kind"] == {"top": 1}
backend/tests/test_sg399_module_param.py:166:            "top": 1,
backend/tests/test_sg399_module_param.py:182:        by_kind = _list(client, hh, kind="top")
backend/tests/test_sg399_module_param.py:204:    assert by_id[ids["garment"]]["kind"] == "top"
backend/tests/test_sg399_module_param.py:210:    assert by_id[ids["archived_garment"]]["kind"] == "jacket"
```

Disposition per hit:

- `test_backup_drill.py:300` — `asset_type="accessory"` on an ARCHIVED synthetic asset; the file never calls `compute_stats` or the analytics route (`rg compute_stats|analytics` in that file: no hits). Unaffected.
- `test_sg397_module_filter.py:127-139` — g1/g2 garments; that file never reads `compute_stats` or the analytics route. Unaffected (this slice only reworks its countdown test, which reads the opened endpoint).
- `test_sg399_module_param.py` — garment `top` ACTIVE + archived `jacket`; reads the asset-list route (`module=`/`kind=` params), never `compute_stats` or the analytics route. Unaffected.
- `test_analytics.py`, `test_sg111_lifecycle.py` (the one `compute_stats` caller: `asset_type="product"`), `test_sg272_flow.py`, `test_sg273_pantry.py` — no garment-part `asset_type` on any ACTIVE item (`rg asset_type` shows only `product`/default). Unaffected.

**Old-test list: none.** No old test puts a garment-part `asset_type` on an ACTIVE item and reads `compute_stats` or the analytics route, so G3 is expected to move no old test.
