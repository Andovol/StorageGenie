ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=53 exit=0 commit=28183eeb0e2a49f54c80674b1687386db25d512d excluded=2765 inlined=14 inline_bytes=103716 inline_dropped=0 excerpts=1 excerpt_bytes=14292 denied=0
Extra files read: `AGENTS.md` (past section 1), `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `frontend/src/routes/PantryPage.tsx`, `backend/tests/test_sg385_asset_kind.py`.

**1. Strongest case against the pick**
- **Unconnected capability:** `PantryPage.tsx` still calls `/v1/assets` with `category: pantryCategory` (`temporaryCategoryModuleMap.ts`), and Wardrobe (`W-b`) does not exist yet. Deferring Pantry, analytics/`W15`, and SG-397's countdown test gap ships backend filter code used only by tests.
- **No `asset_kind` fallback:** Unlike `kind=` (`effective_kind_expression()` in `_apply_asset_filters`), `EXISTS` on `asset_kind.module` silently drops items lacking an `asset_kind` row (acknowledged in `2026-12-07-w-a3-slicing.md`).
- **Unbumped manifest:** Adding `kind`/`module` with `MANIFEST_VERSION = "1"` (`exports.py`) could break uninlined strict-schema readers (`opinion`).

**2. Unverified premises challenged**
- **`asset_kind` completeness:** `W15` (malformed newest row) and missing rows remain unfixed; `EXISTS` assumes `asset_kind` parity holds everywhere.
- **Export consumers:** Only `test_export.py` is verified (reads `id`, `display_name`, `asset_type`, `status`, `version`); restore scripts/clients outside the snapshot are unchecked.
- **Facet/filter parity:** In `_facet_queries`, the `kind` facet excludes `ARCHIVED` when `status is None`, whereas `asset_type`, `status`, and `has_evidence` facets do not; `category=` in `list_assets` sits outside `_apply_asset_filters` and is absent from `asset_facets`.
- **Packet estimates:** `902 passed`, `~500 s` runtime, and `test_sg385_asset_kind.py:83-94` (`sg385_db` starts earlier in the file) are unverified.

**3. Builder walkthrough & STOPs**
- **Code/C1–C4/E1:** No hard STOP in inlined files; `C1`, `C3`, `C4`, `E1` align with `assets.py` and `exports.py`. Pre-G3 gap: in `C2`, `module=clothing&status=ARCHIVED` passes without `module=` because the fixture has one `ARCHIVED` item (`C2` still fails on `module=pantry&kind=top`). `opinion`: uninlined `asset_service.py` affects whether `create_asset` accepts `status="ARCHIVED"`, and an uninlined G1 `rg` hit rejecting extra export keys triggers G3's STOP.
- **Scratch & scope ceiling:** `output/SG-399-scratch` and `rm -rf output/SG-399-scratch` match `AGENTS.md`. `Authorised runtimes` omits `git diff` (A4) and `git status` (Scope ceiling).
- **Receipt:** `§ Report` pushes `refs/notes/storagegenie-coder-reports` without reading the note back from the server (`AGENTS.md` `{{RECEIPT_CMD}}`).

**4. Settling observation**
Run G1's `rg` across the full repo for strict export readers, and inspect `asset_service.py` plus `W15`/live `asset_kind` completeness.
