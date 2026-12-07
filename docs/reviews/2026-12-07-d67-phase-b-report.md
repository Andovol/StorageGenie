ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=58 exit=0 commit=09bbf370c1c32db8ab0975eb36ceb5743387c1d8 excluded=2749 inlined=22 inline_bytes=145155 inline_dropped=1 excerpts=0 excerpt_bytes=0 denied=0
**Files read beyond prompt list:** `backend/tests/test_sg394_repair_food_kind.py`, `backend/app/services/effective_kind.py`, `backend/app/services/asset_kind.py`, `docs/packets/SG-388-b2-asset-kind-backfill.md`, `docs/releases/2026-12-07-sg395.md`, `docs/plans/2026-12-07-d65-food-kind-at-source.md`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `backend/app/plugins/expiry_tracker.py` (plus inlined `CLAUDE.md`, `.gitignore`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `docs/releases/2026-12-07-sg393.md`, `docs/releases/2026-12-06-sg386.md`, `frontend/src/modules/temporaryCategoryModuleMap.ts`). Not provided: `SG-388_parity.py`, `SG-388_report.md`.

**1. Strongest case against the pick**
SG-396 incurs ~80 s downtime and writes the live database for zero visible UI change today: Pantry lists only accepted classifications (`food_beverages=1`, `i88-d65-final.md`, `2026-12-07-sg395.md`), and SG-396 adds 0 classifications. Meanwhile, `repair_food_kind.py` mutates `asset.asset_type` without bumping `version` (`test_sg394_repair_food_kind.py:163`), replaces the extractor's `proposed` `asset_type` fact with one lacking `confidence`, `source_evidence_ids`, and `model_json` (`repair_food_kind.py:134-154`), and omits an `Asset.status` filter (`opinion`: risking provenance loss and touching archived items prematurely).

**2. Unverified premises & uncheckable facts**
- Real DB state is `UNVERIFIED` (`i88-d65-final.md`, `SG-396`): whether all 4 `dairy`/`meat` items have `source_assertion_id IS NULL`, no `accepted`/`needs_evidence`/`rejected` `asset_type` fact, and `ACTIVE` status.
- `SG-388_parity.py`, `SG-388_report.md`, `SG-388_rehearse.py`, and `SG-394_audit.md` are missing, leaving parity reuse, `≈450 s` runtime, and `≈80 s` downtime unverified.
- Host pre-state (`9d3db10f…`, `de005222…`, script sha256 `07d759a0…`, WAL state, container/dir permissions) and W-a3's exact filter (`opinion`) cannot be checked here.

**3. Builder walkthrough & STOPs in SG-396**
Proofs go in `docs/worklogs/SG-396*`, scratch in `output/SG-396-scratch/` (removed at end), retained backup in `data/db/SG-396-backup-<UTC>.db`, receipt in `refs/notes/storagegenie-coder-reports`.
- **Scope/conflict:** `Authorised runtimes` restricts `SG-396_check.py` to scratch copies, whereas `G3.3`/`G3.6` run it on the live DB; `repair_food_kind.select()` uses read-write SQLAlchemy (`sqlite:///`), failing on a read-only WAL mount unless copied to scratch first. Similarly, `G3.4` dry-run opens the live file read-write, risking a byte-hash drift before `S2`.
- **Values/permissions:** `G2.1` quotes target `status` values, conflicting with `G1`/`A7` ("never an id or value") unless logged strictly as enum counts (`opinion`). `G3.3` writes `data/db/SG-396-backup-<UTC>.db` while `G0` bans `--user` on scratch containers (root-owned file or write denial → STOP/`S0`).
- **Stops:** Non-`proposed`/`superseded` target state, selection ≠ `4/0`, image/hash mismatch, `docker version`/socket failure, or >900 s elapsed → `S0`; failed `--apply`/after-check → `S2` rollback/restore; post-start/census anomaly → `S3`; failed recovery → `S4`; refused git push → STOP.

**4. Settling observation**
Running `G2`'s read-only backup-API rehearsal before authorizing `G3` settles whether the 4 live items match `4/0 (dairy 2, meat 2)` cleanly with `proposed`/`superseded` states and `ACTIVE` status, proving restore and `SG-396_check.py` without downtime.
