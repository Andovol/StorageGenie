# SG-369 audit — D50 server: effective kind (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag. One rule in `backend/app/services/effective_kind.py` (accepted classification only, ties by `id` desc, else `asset_type`); `kind` on list items (one batched SELECT per page, measured 4 statements vs 3) and detail (zero extra); `kind=` filter before pagination; `kind` facet on the list's own scope (ARCHIVED excluded by default); 12 new tests cover the nine G5 cases; suite 827 passed, 2 old exact-key-set failures `expected`; ≈638 s.**

| Check | Evidence | Result |
|---|---|---|
| Diff read (Architect) | `assets.py` facets: `kind_base` excludes ARCHIVED when `status` is absent; the three old maps unchanged in scope; `kind=` applied in `_apply_asset_filters` before cursor | ok |
| Dialect | `json_extract` named and justified (`value_json` is `Text`); PostgreSQL compile test still passes | ok — live is SQLite |
| Old failures | `test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error`, `test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` — both see the new `kind` key | FIX QUEUED → D50 gate |

Deduction: −4 — the commit title says G1–G4 though G5's tests are in it; the existing maps now also narrow by `kind` when given (reasonable, but beyond the packet's "unchanged" — named in its docstring, not in the report's premise list).
