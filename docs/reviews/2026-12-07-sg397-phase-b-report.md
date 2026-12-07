ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=49 exit=0 commit=2ae030f0ade8a0bd3c770c2c760d011b7e01147f excluded=2759 inlined=17 inline_bytes=142315 inline_dropped=0 excerpts=1 excerpt_bytes=3406 denied=0
**Files read beyond prompt:** `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `backend/app/api/v1/plugins.py`, `backend/app/plugins/expiry_tracker.py`, `backend/app/services/planning/service.py`, `backend/tests/test_sg385_asset_kind.py`, `frontend/src/modules/temporaryCategoryModuleMap.ts`.

**(1) Strongest case against the pick:**
The pick is self-contradictory and brittle. In `backend/app/services/asset_kind.py:39-40`, `refresh_asset_kind` computes `module` from `kind_and_winner`; any accepted Expiry Tracker classification overrides `asset_type` and clears `module="clothing"` (moving it to `"pantry"` or `None`). Meanwhile, `expiry_engine.compute_status` (`:263-265`), `opened_countdown.compute_opened_countdown` (`:90-95`), and `reminders/service.py:record_due` (`:49`) skip `slug is None`. Therefore: (a) those three sites never leak `module="clothing"` today, yet "reported, not changed" leaves them unguarded if classification and module decouple later (`opinion`); (b) `NOT EXISTS` keeps missing-`asset_kind` rows, letting any unbackfilled garment leak; (c) deferring catalog/analytics to W-a3b leaves partial coverage (`opinion`).

**(2) Unverified premises, challenged:**
- **Every item has an accurate `asset_kind` row:** `SG-384_inventory.md` and `backfill_asset_kind.py` are unseen; `test_sg385_asset_kind.py` tests synthetic DBs only.
- **Inventory completeness:** `SG-384_inventory.md` and uninlined `backend/app` queries are absent; `reminders.py:99-127` mutates reminders by ID without checking module.
- **No live clothing rows, `896 passed`, `≈700 s`:** Unverified (`DATABASE: none`; marked `UNVERIFIED` in packet).

**(3) Builder walk — STOPs:**
- **G0 / Scratch / Permissions / Receipt:** Scratch (`output/SG-397-scratch/`), `DATABASE: none`, and contract-folder non-read comply with `AGENTS.md` and scope ceiling. Minor receipt gap: Publish pushes `refs/notes/storagegenie-coder-reports` without reading the note back (`AGENTS.md` `{{RECEIPT_CMD}}`), and `git notes add` without `-f` fails on same-commit retry.
- **G2/A3 vs. A7 (STOP):** With G2's unclassified garment, `compute_status` and `opened_countdown` skip `slug is None`, so **M1 passes before G3**—explicitly a `PB-3` failure in **A7**.
- **G2 vs. G3/A4 (STOP):** G2 forbids editing non-leaking sites; G3/A4 require filtering every G1 site.
- **G2 fixture vs. `store_manual_expiry` (`expiry_tracker.py:553`):** Unclassified garments cannot take an accepted expiry date via the service, forcing raw `Assertion` rows.

**(4) Settling observation:**
Run G1's `rg` across `backend/app`, and resolve whether `compute_status`, `opened_countdown`, and `record_due` get defensive `exclude_module` calls (updating G2/A7) or stay untouched (`opinion`).
