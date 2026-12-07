# SG-389 audit — the catalog reads `asset_kind` (Muse 1.3 Contributor, xhigh)

**Verdict: 93, no flag. Deductions: packet.** The product change is exactly what the packet asked, and the new tests drive the real paths. The full gate is **2 failed, 855 passed, 2 deselected** (116 s): two old `test_sg369` tests hand-insert classification rows without running the writer, so the table disagrees with them. The packet forbade editing old tests and did not name these two as expected updates, so the Coder correctly reported them and changed nothing. The repair is SG-389a, before the deploy rider SG-390. Engine time was 506 s (13:20:22Z–13:28:48Z) against ≈600 s expected. `published_head=yes`, and the receipt note `Dispatch-ID: SG-389` is on `c7f0406b`.

## Checked by the Architect (direct reads, 2026-12-07)

| Check | Result |
|---|---|
| Diff `fccc34e0..c7f0406b -- backend/app` | Only `effective_kind.py` and `assets.py` changed. `effective_kind_expression` is a correlated `select(AssetKind.kind)` with no `json_extract`. `_asset_to_dict` reads the row, else `asset_type`. `_category_asset_ids` filters on `kind == category AND source_assertion_id IS NOT NULL`. The writer functions are untouched, and the unused import was removed. |
| New test bodies (`test_sg389_catalog_reads_table.py`) | The drift is planted on the real `asset_kind` row after the app's own create and classify routes. (a)–(d) go through the real routes, and (f) runs `refresh_asset_kind` after its hand-made rows. No placebo test. There is one inert `assert True` (line 233), which is noise only. |
| FAIL half | 5 failed on assertions before the change, and 3 passed as the packet predicted. |
| Gate failures | `test_g` and `test_h` in `test_sg369_effective_kind.py:183-236`. Both add `Assertion` rows directly and never call `refresh_asset_kind`. Confirmed by reading the file. |
| G1 writers | 67 hits classified. The kind-changing paths match SG-385's hit map, plus the dynamic `setattr` at `asset_service.py:122`, which the Coder found by reading rather than by grep. |

## Below-95 record (`RATING_ISSUE.md`)

1. **Failure class:** prompt gap.
2. **Root cause:** the packet switched a read from source rows to a derived table without enumerating the tests that write the source rows directly and then read through the switched path. My G4 rule ("expected only if this packet names the behaviour") then correctly blocked the fix.
3. **Exact correction:** SG-389a. The two fixtures run `refresh_asset_kind` before asserting, with their expectations unchanged.
4. **Recurrence guard:** a packet that moves a read onto a derived table greps the tests for direct writes of the source rows that are then read through the moved path, and names each one as an expected fixture update. This is the same shape as `PG-SC-11` for head pins. Added to STATE's packet rules.
5. **Owner impact:** one extra slice, about 6 minutes of engine time. Cost: unavailable.

`slowest_waste`: none. The 116 s gate found the gap.
