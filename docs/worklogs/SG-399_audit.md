# SG-399 audit — W-a3b1: catalog `module=` filter; export carries kind and module (Muse 1.3 Contributor, xhigh)

**Verdict: 93, no flag.** Engine 1072 s (19:42:02Z–19:59:54Z) against ≈500 s expected; under the 1,100 s stop by the builder's stamps (952 s). Gate **907 passed, 0 failed, 2 deselected** = 902 + 5 new, exact; gate log is the summary line only. `ruff` clean. Publish verified by me: `origin/automation` = `eaef6347`, note `Dispatch-ID: SG-399` present.

**Checked by me, not taken from the report:**
- **Product diff** (`git diff -U0 b3221651..HEAD -- backend/app`): `only_module` in `asset_kind.py` (correlated `EXISTS`, mirror of `exclude_module`); `module` threaded through `_apply_asset_filters`, all four `_facet_queries` dimensions, `list_assets` and `asset_facets`; export reads `asset_kind` once per household (join on `Asset.household_id`) and adds `kind`/`module`, `null` when no row. Nothing else under `backend/app`.
- **Tests** (`test_sg399_module_param.py`): C1 exact id lists per module, unknown → `[]`, no-module list equals all four; C2 archived garment listed, archived food not; C3 `kind == {"top": 1}`, `status == {"ACTIVE": 1, "ARCHIVED": 1}`; C4 module set NULL → gone while kind still lists it; E1 all 5 assets, each kind/module, every pre-existing key present. FAIL log: all 5 failed before G3.
- **Export readers:** the builder's G1 classifies drill readers as reading `build_semantic_manifest`, not `/v1/export`; no reader rejects extra keys. Plausible; not re-run by me.

**Deductions:** −4 the first gate ran from the repo root with a path argument (13 failed, 7 errors on cwd-relative alembic paths), ≈440 s lost to it and its investigation — half on the packet, which said "run every command from the repository root" beside a literal `cd backend && …` gate; −3 engine 1072 s against ≈500 s.

**Packet defect found by the builder:** A8 asked the report to quote the post-push hashes, but the report commit cannot contain its own hash. Corrected SG-397 (92→94) and SG-398 (95→97), which lost points for the same impossible ask. Future packets ask for the pre-push pair in the report; the receipt note carries the Work-HEAD.

`slowest_waste`: wrong-cwd gate, ≈440 s.
