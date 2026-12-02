# SG-372 audit — D50 gate (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag. 15 old tests aligned (13 frontend, 2 backend), properties kept, none deleted or skipped (10 `test(` removed with 10 matching new, sg331 mock-only); I58 casts gone (`ItemInspectorDrawer.tsx:121-122,152`); frontend 630/630, backend 831 passed; before-set byte-identical to SG-371's list.**

| Check | Evidence | Result |
|---|---|---|
| SG-136 baseline | now `{**baseline, "kind": baseline["asset_type"]}` — the fixture has no classification, so the effective kind is `asset_type` | ok, recomputed not copied |
| Interim failures | named honestly; fixed by waiting for `/v1/taxonomy` in the tests | ok as tests — but see I59 |
| Backend isolation | `test_asset_facets` + `test_sg136` together hit a teardown `OperationalError` (pre-existing global `TEST_ROOT`); each alone and the full suite pass | noted, pre-existing |

## Issues

| ID | Issue | Status |
|---|---|---|
| I59 | **Product defect from SG-371, found by this gate's interim failure:** the side panel's field-reset effect lists `expiryPlugin` in its dependencies (`frontend/src/components/shell/ItemInspectorDrawer.tsx:158`), so when `/v1/taxonomy` lands after the user has started typing, the typed name/amount/unit/condition are reset to the stored values. The tests now wait for the taxonomy, which hides it | FIX QUEUED → next session (one-line dependency fix + a test that types before the taxonomy lands) |
| I60 | Pre-existing backend test isolation: `test_sg136_assertion_batch.py`'s global `TEST_ROOT` breaks teardown when run beside `test_asset_facets.py` | OPEN → backlog |

Deduction: −5 — I59 was seen as a test timing problem and the product cause not named as a defect.
