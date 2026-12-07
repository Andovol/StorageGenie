# SG-394 G1 — enumeration (no product change)

Stamps: G1 start `1796659259`, searches `1796659259`–`1796659311` (see report for phase seconds).

## (a) Kind writes

Search 1 (quoted):

```
$ rg -n 'asset_type' backend/app/services/candidates.py backend/app/services/import_runner.py backend/app/api/v1/candidates.py --glob '!**/__pycache__/**'
rg: backend/app/services/import_runner.py: No such file or directory (os error 2)
backend/app/services/candidates.py:51:        "asset_type",
backend/app/services/candidates.py:83:        # SG-049 v2: extraction-sourced quantity/unit/asset_type are always
backend/app/services/candidates.py:87:        "asset_type",
backend/app/services/candidates.py:104:        "asset_type",
backend/app/services/candidates.py:649:        "asset_type": _provenance("unknown", source_type="deterministic"),
backend/app/services/candidates.py:705:            ("asset_type", item.asset_type),
backend/app/services/candidates.py:885:    asset_type, _ = _field_parts(fields.get("asset_type"))
backend/app/services/candidates.py:967:    # so the row reads the `Asset.asset_type` fallback.
backend/app/services/candidates.py:1288:        "asset_type",
backend/app/services/candidates.py:1313:        "asset_type",
```

- `backend/app/services/import_runner.py`: missing file, reported, not a stop (no job runner by that name; the run path is `job_service.run_job` → `build_candidates_step`).
- `backend/app/api/v1/candidates.py`: exists, zero hits (routes only shuttle the proposal; no kind write).
- `candidates.py:51` (`LABEL_VISIBLE_FIELDS`): reads only (vocabulary membership).
- `candidates.py:83-87` (`GATED_FIELDS`): reads only (gating rule).
- `candidates.py:104` (`ALLOWED_CANDIDATE_FIELDS`): reads only (commit whitelist).
- `candidates.py:649` (deterministic `"unknown"` default): reads only — the null-item fallback, unchanged by G3.
- **`candidates.py:705` (`("asset_type", item.asset_type)` in `build_candidate_from_extraction`): KIND WRITE #1.** Changed in G3 (same loop position, value rewritten to `food_beverages` when the rule holds).
- `candidates.py:885-893` (`_create_asset_for_candidate` commit): **reads only** — `_field_parts(fields.get("asset_type"))` then `asset_type=str(asset_type or "unknown")`; needs no change (packet expectation confirmed).
- `candidates.py:967` (comment): reads only.
- `candidates.py:1288` (`item_derived` set): reads only (split exclusion list).
- **`candidates.py:1313` (`"asset_type"` in `_split_child_fields` item loop): KIND WRITE #2.** Changed in G3 (same loop position, per-child rule).

Search 2 (quoted, files):

```
$ rg -ln '"asset_type"|\.asset_type' backend/app --glob '!**/__pycache__/**'
backend/app/api/v1/assets.py
backend/app/services/dedup.py
backend/app/api/v1/exports.py
backend/app/services/effective_kind.py
backend/app/plugins/descriptor.py
backend/app/services/asset_kind.py
backend/app/services/candidates.py
backend/app/schemas/saved_search.py
backend/app/services/asset_service.py
backend/app/services/providers/schemas.py
```

Per-hit classification (`rg -n '"asset_type"|\.asset_type'` on those files):

- `api/v1/assets.py:205,210,281,332,335-336,495-496,539,561`: reads only (serialise `asset.asset_type`, filter `Asset.asset_type ==`, facet `group_by`, kind fallback display). No write.
- `services/dedup.py:189` (`"asset_type": "unknown"`): unrelated (deterministic pre-AI candidate scaffold, not extraction-sourced).
- `api/v1/exports.py:63`: reads only (serialise).
- `services/effective_kind.py` (docstring + `Asset.asset_type` fallback in `coalesce`): reads only.
- `plugins/descriptor.py:27` (`CORE_ASSET_FIELDS` literal): reads only (contract vocabulary).
- `services/asset_kind.py:32,42` (docstring + `kind_and_winner(rows, asset.asset_type)`): reads only (fallback).
- `services/candidates.py`: the two kind writes above; everything else reads only.
- `schemas/saved_search.py:18` (`SAVED_SEARCH_QUERY_KEYS`): reads only (query key).
- `services/asset_service.py:50,59,65,120,127` (create/update payload `asset_type`, `source_type="user"` assertions): unrelated (manual API path, never extraction-sourced; packet does not change it).
- `services/providers/schemas.py:45,82` (schema field + unknowns list): reads only (contract shape).

Differences from packet expectations: none on the write set — exactly the two expected kind writes (`candidates.py:705`, `candidates.py:1310-1326` region, precisely `:1313`), the commit (`:885-893`) reads only as expected. No third kind write found. `import_runner.py` does not exist (expected — reported, not a stop).

## (b) The job's prompt family reaches each write

- `build_candidate_from_extraction` reads `analyzing["prompt_template_version"]` (`candidates.py:640`: `version = analyzing.get("prompt_template_version")`) and stamps it on every extraction provenance envelope (`:658-719`) and on the proposal (`:747` `prompt_template_version: version`).
- `_split_child_fields` takes `version` from the caller; `split_candidate` reads `proposal["prompt_template_version"]` (`candidates.py:1411`: `version = proposal.get("prompt_template_version")`) and passes it as `version=` (`:1432-1439`) so each child envelope is stamped with the recorded version (`:1297-1326`).
- The value is the prompt file's `template_version` (`reader.py:114-128` `load_prompt`: parses the `template_version:` header line; food file carries `template_version: extract-food-v4`).
- G3 uses only this recorded value, never `settings.sg_prompt_category` (D65-B; the setting can change before a re-run or split).

## (c) Source types and their readers (for G4)

Search (quoted):

```
$ rg -n 'source_type' backend/app --glob '!**/__pycache__/**'
backend/app/api/v1/enrich.py:114,136
backend/app/schemas/asset.py:31
backend/app/api/v1/plugins.py:52
backend/app/plugins/expiry_tracker.py:368,381,437
backend/app/models/assertion.py:22
backend/app/services/assertion_service.py:15,30
backend/app/services/candidates.py:34,137,145,155,179,263,268,313,321,339,348,373,381,414,647,649,650,654,660,670,680,690,824,832,837,839,852,862,866,909,920
backend/app/services/asset_service.py:23,25,27,65,75
```

Every **read that branches on a `source_type` value** (`==`, `in`, `startswith`, dict lookup):

1. `candidates.py:137` (`_field_parts`: `if isinstance(raw, dict) and "source_type" in raw`): presence check only, no value branch. `repair:d65` would be returned as the envelope unchanged — never reached (repair rows are `Assertion` rows, never candidate fields) and treats no value specially.
2. `candidates.py:837-839` (`_assertion_source`: `raw_source = provenance.get("source_type")`; `if raw_source == "extraction"`): equality branch. `repair:d65` ≠ `"extraction"` → falls through (no extraction `model_json`, no extraction confidence).
3. `candidates.py:851-852` (`elif isinstance(raw_source, str) and raw_source.startswith(WEB_SOURCE_PREFIX)`): prefix branch. `"repair:d65"` does not start with `WEB_SOURCE_PREFIX` (`"web:"`) → falls through, `source_type` stays `"deterministic"`.
4. `candidates.py:862,866` (`if source_type.startswith(WEB_SOURCE_PREFIX)` … `confidence if source_type == "extraction" else None`): same two tests on the resolved value. `repair:d65` is neither → deterministic + gated-proposed path. Never reached in practice: the repair script inserts `Assertion` rows directly and no candidate field ever carries `repair:d65`.
5. `candidates.py:402-407` (`merge_web_fields`: `if field_name in merged and field_name in LABEL_VISIBLE_FIELDS and existing_value is not None`): branches on field membership/presence, never on the `source_type` value (`provenance.get("source_type")` at `:414` is copied to the alternate display, not branched on). A repaired `asset_type` row surfacing as the label side (`enrich.py:136` builds `{"value", "source_type"}` with no value branch) keeps label-wins (web becomes the alternate); no special treatment, no owner counting.
6. All other `source_type` lines are writes (`_provenance` call sites, `assertion_service.upsert_assertion` default `"user"`, `asset_service` `"user"`/`"deterministic"`, `expiry_tracker._write_assertion` parameter + `"extraction"` call site at `:437`, serializers at `assets.py:179`/`plugins.py:52`/`schemas/asset.py:31`): no read branch.

**No branch shows or counts `repair:d65` as the owner's own entry.** The owner-counting reads branch on `review_state == "accepted"` (`effective_kind.py:89`, `assets.py:365`, `plugins.py:332`, `expiry_engine`, etc.) or `field_path == CLASSIFICATION_FIELD`, never on `source_type == "user"`; the repair writes `review_state="proposed"` on `field_path="asset_type"`, so it is invisible to every accepted/classification count. **No STOP before G4.**

## (d) Old tests that may now move

Search (quoted):

```
$ rg -n 'asset_type' backend/tests | rg -n 'value|== "|asset_type =='
15:backend/tests/test_review_split.py:263:    # SG-058 G2: quantity/unit/asset_type are per-ITEM, never the origin's shared value.
16:backend/tests/test_review_split.py:268:    assert first["fields"]["asset_type"]["value"] == "food"  # type: ignore[index]
17:backend/tests/test_review_split.py:271:    assert second["fields"]["asset_type"]["value"] == "cosmetics"  # type: ignore[index]
32:backend/tests/test_ai_pipeline.py:310:    rule to quantity/unit/asset_type, with a null item value omitted (never inherited).
33:backend/tests/test_ai_pipeline.py:353:    assert first["asset_type"]["value"] == "food"
34:backend/tests/test_ai_pipeline.py:356:    assert second["asset_type"]["value"] == "cosmetics"
71:backend/tests/test_extraction_contract.py:329:    assert out.items[0].asset_type == "beverage"
119:backend/tests/test_sg049_v2_extraction.py:82:    assert item.asset_type == "beverage"
129:backend/tests/test_sg049_v2_extraction.py:216:        assert proposal["fields"]["asset_type"]["value"] == "beverage"
130:backend/tests/test_sg049_v2_extraction.py:239:        assert asset.asset_type == "beverage"
131:backend/tests/test_sg049_v2_extraction.py:244:def test_deterministic_asset_type_default_value_unchanged(tmp_path: Path) -> None:
132:backend/tests/test_sg049_v2_extraction.py:256:        assert proposal["fields"]["asset_type"]["value"] == "unknown"
133:backend/tests/test_sg049_v2_extraction.py:257:    assert proposal["fields"]["asset_type"]["source_type"] == "deterministic"
192:backend/tests/test_asset_facets.py:125:    assert sum(body["asset_type"].values()) == 2
```

Tests running a **food** extraction through a candidate/split/commit and asserting the **raw** sub-kind:

| Test | Fixture `category_proposed` | G3 rule gives | Move? |
|---|---|---|---|
| `test_sg049_v2_extraction.py:216,239` (`test_extraction_new_fields_always_proposed_and_committed`; template `extract-food-v2`, item `asset_type="beverage"`) | *none* (`_valid_item()` sets no `category_proposed` → `None`) | raw kept (`None` → keep) | No |
| `test_ai_pipeline.py:353,356` (`test_split_children_keep_their_item_opened_date`; job category `food`, items `asset_type="food"` / `"cosmetics"`) | *none* (both `_valid_item(...)` overrides set no `category_proposed` → `None`) | raw kept for both | No |
| `test_review_split.py:268,271` (`test_split_yields_per_item_children…`; seeded `prompt_template_version="extract-food-v1"`, items `asset_type="food"` / `"cosmetics"`) | *none* (seed items carry no `category_proposed` key → `None`) | raw kept for both | No |
| `test_sg049_v2_extraction.py:256-257` (deterministic default, null `asset_type`) | *none* (nulls) | `"unknown"` deterministic, unchanged | No |
| `test_asset_facets.py:125` | facet count over stored rows, not an extraction candidate path | unchanged | No |
| `test_extraction_contract.py:329`, `test_sg049_v2_extraction.py:82` | parse-only (`parse_extraction_output`), never a candidate | unchanged | No |

Related food-extraction tests asserting only `category_proposed` (not `asset_type`) and therefore not asserting the raw kind: `test_sg080_ingest_pipeline.py:311,321` (`category_proposed == "dairy"` envelope + read route; fixture `_v3_item(category_proposed="dairy")` keeps default `asset_type="beverage"` but the test never asserts `fields["asset_type"]`), `:452,454` (split `category_proposed`, no `asset_type` assertion). These exercise the food path with a food-ish `category_proposed` yet assert nothing G3 moves.

Difference from packet expectations: the packet named `test_sg049_v2_extraction.py:216,239`, `test_ai_pipeline.py:353`, `test_review_split.py:268` as candidates that *may* move — confirmed as the complete food-path raw-kind assertion set — but every one of their fixtures carries **no** `category_proposed`, so G3's rule keeps the raw kind in all of them and **no old-test expectation changes**. Any old-test failure after G3 outside this table (or inside it without a `food_beverages` prediction) is a defect of this slice: fix the product, never the test.
