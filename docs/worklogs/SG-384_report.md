# SG-384 report — P2 W-a0 inventory
SG-384 | model opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` | BASE ref requested: `origin/automation` | BASE ref resolved: `88bcf55ffac345274fdeb16deede97effdf82614` (quoted from `git rev-parse HEAD origin/automation` — both printed `88bcf55ffac345274fdeb16deede97effdf82614`; ref and commit, two fields) | WORK_HEAD: `88bcf55ffac345274fdeb16deede97effdf82614` (HEAD == BASE before the report commit; the report commit hash is quoted with the push output below).

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run — saying exactly that: I received none — never the project file's line.

Elapsed: G0 1796500909 (health 200) → G1+G2 1796500914 (5s) → G3 1796500989 (75s) → G4/G5 1796500991 (2s) → end health 200 + status 1796501035 (44s) → scratch removed 1796501067. Total ≈158s; RUN_BUDGET_S 2100s, 1100s STOP never fired. `date +%s` at the start of every goal. No Rs remaining. Preflight ran literally from the repo root; every file outside tracked paths went under `output/SG-384-scratch/` (scan.py + method2.txt, removed by exactly `rm -rf output/SG-384-scratch`); never `/tmp`; `output/` itself and `output/dispatch` never touched.

Counts: G1 table **72 rows**; Excluded **18 groups**; Method 1 totals `asset_type:269` + `effkind:13` + `CLASSIFICATION_FIELD:26` + `plugin:expiry-tracker:50` + `"classification":3` + `frontmap:6` + `helpers:47` + `list/facet/saved/taxonomy defs:4` + `frontend .kind:31` (each quoted from `rg -n` + `wc -l` from the repo root); Method 2 AST **40 hits** (`output/SG-384-scratch/scan.py` → `method2.txt`, both removed); diff **0 unclassified hits** — every hit of both methods is a G1 row or an Excluded entry (comparison: Method-1 set minus Method-2 set = aliases/docstrings/tests/frontend-only, all named in the inventory diff; Method-2 set minus Method-1 set = empty). Completeness holds by that named diff comparison.

G3 verdict: only `effective_kind_expression()` (`effective_kind.py:45` `.order_by(created_at.desc(), id.desc())`) and `kind_from_assertions()` (`:69-76,98` `max(..., key=(ts,id))`) agree; every other newest-accepted picker (`expiry_tracker.py:357,674`, `analytics:110,197`, `chat:113,208`, `planning:99,131`, `expiry_engine:91,114,127,225`) uses `.order_by(created_at.desc())` with no `id DESC` and can disagree on equal `created_at` (each line quoted in the inventory). The packet's UNVERIFIED reading is confirmed at `expiry_tracker.py:357`.

G4 head: revision **`20261102_sg279_candidate_state`**, file `backend/alembic/versions/20261102_sg279_candidate_state.py:14` (down_revision `:15`); head proved by `rg -n revision|down_revision` chain (only this revision is never a down_revision). Head migration creates no table/index — `batch_alter_table("candidate",...)` `:71-75` (+downgrade `:90-94`); newest create-table+index example `20261023_sg233_reminder.py:27` (`op.create_table`) + `:54,57,58` (`op.create_index`); `batch_alter_table` for SQLite: yes (`sg279:71,90`, `sg048:117,138`). `Asset(` constructions in `backend/app`: exactly 2 — `asset_service.py:46` + `candidates.py:889` (plus the class def `models/asset.py:19`; comparison `rg -n "Asset\(" backend/app`).

G5 leakage (one line per area; rows checked named):
- Pantry screen: none found (row 62, `category=food_beverages` gates).
- Pantry counts: none found (same filtered query).
- Expiry view: leaks when `category` unset (rows 21,49).
- Reminders: leaks — category only sizes `window_days` (row 51).
- Exports: leaks — no kind column (row 20).
- Analytics: counts correct per-module but unfiltered population (rows 40-41).
- Chat per-category: none found (row 43, `== slug` gate).
- Planning: leaks — all ACTIVE, no filter (row 46).
- Catalog list/facets unfiltered: leaks (rows 10,16); garment list: no dedicated route, same unfiltered leak.

Premises (PB-1, file:line proof in inventory): one rule `effective_kind.py:33-103` confirmed (`:33,:53,:79`, `json_extract :39`); raw `asset_type` `assets.py:~252-330` confirmed (`:276,:330-331`); `CLASSIFICATION_FIELD expiry_tracker.py:30` confirmed; `_category_asset_ids assets.py:376` confirmed; `_active_assertion expiry_tracker.py:348` confirmed; Assertion-importer list partly falsified — `schemas/asset.py` defines pydantic `AssertionOut :27`, never imports ORM `Assertion`; all other named files confirmed; frontend map only `food_beverages→pantry` confirmed (`temporaryCategoryModuleMap.ts:9-11`); tie order `~:45` confirmed, `_active_assertion` omission confirmed (`:357`, was UNVERIFIED).

## UNCLEAR / REMAINING
- UNCLEAR: none — every premise got a confirming or falsifying file:line.
- REMAINING: none — G0-G5 done inside budget; inventory committed as it stands (no PARTIAL: needed).

## Criteria, one line each
- A1 — Preflight literal; health 200 start (1796500909) and 200 end (1796501035); `date +%s` every goal; phase seconds above — PASS.
- A2 — `docs/worklogs/SG-384_inventory.md` exists with G1 table (72 complete rows), Excluded, G3, G4, G5 headings; no empty column — PASS.
- A3 — Both methods' commands + raw counts quoted; diff quoted; rows + excluded cover every hit (named diff comparison, 0 unclassified) — PASS.
- A4 — Every Why-premise confirmed/falsified with file:line; one falsified (`schemas/asset.py` ORM import) — PASS.
- A5 — Files written only the two worklogs + removed scratch; `git status` shows only the inventory before the report commit; no backend/frontend/alembic/Docker/lockfile/`.env`/live-DB/stored-file/host/container byte; no live path listed; no `/tmp` — PASS.
- A6 — Both known sites found with lines (`effective_kind.py:39`, `assets.py:276`) — PASS.
- A7 — This last line is the verdict — PASS.

Verification: PASS
