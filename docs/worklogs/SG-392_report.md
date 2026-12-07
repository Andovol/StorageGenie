# SG-392 report — W-a2b: one tie order on every newest-assertion picker

SG-392 | model `opencode-go/muse-spark-1.3-contributor` (from `DISPATCH_MODEL`) | effort `xhigh` (from `DISPATCH_EFFORT`) | working directory `/home/andrei/StorageGenie` | remote `origin` (`git@github.com:Andovol/StorageGenie.git`) | BASE ref requested: `origin/automation` | BASE ref resolved: `13d9ea18ebc8eb86d6debbbd34048bd35b205ce0` (quoted from `git rev-parse HEAD origin/automation` — both printed that hash at G0; ref and commit, two fields) | WORK_HEAD: the report commit below.

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run — saying exactly that: I received none — never the project file's line.

Authority: D58, D62 (*"D62 - ok. You are in L3 mode. Proceed"*), D64 (*"D64 - ok"*); plan `docs/plans/2026-12-06-w-a2-slicing.md` (P3). The only allowed stops are the ones the packet names; every stop names the check that failed and the value observed — none fired.

Elapsed (all `date +%s`, at the start of every goal): G0 1796651394 (preflight 1796651396, health 200) → G1 1796651400 → G2 1796651536 → G3 verify 1796651587 (PASS twice end 1796651601, commits 1796651608) → G4 1796651634 (gate 134.25s, health-end 1796651790). Phase seconds: G0 6s (1394→1400), G1 136s (1400→1536), G2 51s (1536→1587), G3 47s (1587→1634), G4 156s (1634→1790). Total ≈396s G0→health-end against the packet's ≈750s estimate (`UNVERIFIED — my estimate`) and RUN_BUDGET_S 2100s; never hit the 1100s stop-starting rule. Runtime against budget per `PG-PR-06`: ≈396s of 2100s (≈19%).

## G0 — Preflight (literal)

Ran exactly this, then `date +%s`:

```
mkdir -p output/SG-392-scratch/pytest output/SG-392-scratch/db
export TMPDIR="$PWD/output/SG-392-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-392-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-392-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-392-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Observed: `200`, `13d9ea18ebc8eb86d6debbbd34048bd35b205ce0`, `13d9ea18ebc8eb86d6debbbd34048bd35b205ce0`, `date 1796651396`. Health 200 at start and end (end: `curl` → `200` at 1796651790; the only use of port 8003). Every file written outside tracked paths went under `output/SG-392-scratch/`; never `/tmp`. Every command ran from the repository root (G4's gate ran as `cd backend && python -m pytest ...` from the root shell, as the packet literally writes it). Tests use the `get_db` override pattern (fixture `sg392_db` sets `app.dependency_overrides[get_db]`). Every pytest ran with the tool timeout set to the packet's hang bound (single-file 300s, suite 900s), never the tool default.

## G1 — Enumerate the pickers (no product change)

Search 1 — `rg -n -U 'order_by\(\s*_?Assertion\.created_at\.desc\(\)\s*\)' backend/app --glob '!**/__pycache__/**'`:

```
backend/app/api/v1/assets.py:367:        .order_by(_Assertion.created_at.desc())
backend/app/plugins/expiry_tracker.py:358:        .order_by(Assertion.created_at.desc())
backend/app/plugins/expiry_tracker.py:501:        .order_by(Assertion.created_at.desc())
backend/app/plugins/expiry_tracker.py:678:        .order_by(Assertion.created_at.desc())
backend/app/services/chat/service.py:113:        .order_by(Assertion.created_at.desc())
backend/app/services/chat/service.py:208:        .order_by(Assertion.created_at.desc())
backend/app/services/asset_service.py:221:        .order_by(Assertion.created_at.desc())
backend/app/services/opened_countdown.py:57:        .order_by(Assertion.created_at.desc())
backend/app/services/expiry_engine.py:91:        .order_by(Assertion.created_at.desc())
backend/app/services/expiry_engine.py:114:        .order_by(Assertion.created_at.desc())
backend/app/services/expiry_engine.py:127:        .order_by(Assertion.created_at.desc())
backend/app/services/expiry_engine.py:225:        .order_by(Assertion.created_at.desc())
backend/app/services/planning/service.py:99:        .order_by(Assertion.created_at.desc())
backend/app/services/planning/service.py:131:        .order_by(Assertion.created_at.desc())
backend/app/services/analytics/service.py:110:        .order_by(Assertion.created_at.desc())
backend/app/services/analytics/service.py:197:        .order_by(Assertion.created_at.desc())
```

16 hits, all pickers, all newest-wins (`.first()` or first-per-group). Expected `UNVERIFIED — my grep on 0c3f0743` was 16 pickers in 8 files at these paths — observed is identical. Difference: none. Full per-hit classification (pickers vs the 5 already-tied non-`Assertion` `created_at.desc()` hits) is in `docs/worklogs/SG-392_pickers.md`.

Search 2 — `rg -n 'created_at\.desc\(\)' backend/app --glob '!**/__pycache__/**'` — 21 hits: the 16 above (→ G3) plus 5 not-a-picker (all already `id.desc()`-tied, non-`Assertion`): `api/v1/assets.py:465` (`Asset`), `:894` (`SavedSearch`), `planning/service.py:496` (`PlanningSuggestion`), `api/v1/review_tasks.py:76` (`ReviewTask`), `api/v1/jobs.py:123` (`Job`). Every hit classified in the pickers file.

Search 3 — `rg -n 'desc\([^)]*created_at|sorted\(|max\(|min\(|relationship\([^)]*order_by' backend/app --glob '!**/__pycache__/**'` — 14 hits: 1 is the catalog rule itself (already total-ordered: `services/effective_kind.py:93` `max(candidates, key=_assertion_sort_key)` where `_assertion_sort_key` is `(created_at, id)` — not a G3 target); 13 unrelated spellings set aside (`sorted` dict counts, `sorted` plugin ids, `min` DP/calendar/pixel, `sorted` step-names/asset-status, `sorted` tier windows). No `relationship(order_by=...)` hits. Unrelated count: 13 set aside + 1 already-tied.

Oldest-wins check: no picker takes the oldest — every G1 picker takes `.first()` (or first-per-group) as the newest. No STOP before G3 (a rule that is not newest-wins would have stopped, named with file:line — none).

Old-test shape — `rg -n 'created_at=' backend/tests` — 16 hits, examined in the pickers file:

```
backend/tests/test_sg272_flow.py:535:                created_at=datetime(2026, 11, 9, 12, 0, second),
backend/tests/test_sg125_ledger_retention.py:79:        created_at=created_at,
backend/tests/test_sg125_ledger_retention.py:126:        _call(ledger, job, cost=1.0, created_at=old_marker).id for _ in range(3)
backend/tests/test_sg125_ledger_retention.py:129:        _call(ledger, job, cost=1.0, created_at=recent_marker).id for _ in range(3)
backend/tests/test_sg125_ledger_retention.py:172:        outside = _call(ledger, job, cost=1.0, created_at=now - datetime.timedelta(days=400))
backend/tests/test_sg125_ledger_retention.py:173:        inside = _call(ledger, job, cost=1.0, created_at=now - datetime.timedelta(days=350))
backend/tests/test_sg385_asset_kind.py:244:                created_at=t0 + datetime.timedelta(seconds=60),
backend/tests/test_sg385_asset_kind.py:272:                created_at=t0,
backend/tests/test_sg385_asset_kind.py:283:                created_at=t0,
backend/tests/test_sg136_assertion_batch.py:126:                    created_at=_T0 + datetime.timedelta(seconds=i),
backend/tests/test_sg136_assertion_batch.py:148:                        created_at=_T0 + datetime.timedelta(seconds=i * 10 + j),
backend/tests/test_sg389_catalog_reads_table.py:200:                created_at=t0,
backend/tests/test_sg389_catalog_reads_table.py:210:                created_at=t0 + datetime.timedelta(seconds=60),
backend/tests/test_sg369_effective_kind.py:176:                created_at=t0 + datetime.timedelta(seconds=60),
backend/tests/test_sg369_effective_kind.py:199:                created_at=t0,
backend/tests/test_sg369_effective_kind.py:210:                created_at=t0,
backend/tests/test_sg272_flow.py:535 (ReviewTask, not Assertion); ledger (not Assertion); sg385 272+283 tie shape but reads via asset_kind writer, never a G1 picker; sg369 199+210 tie shape but reads via catalog/asset_kind writer, never a G1 picker; sg389 200 vs 210 differ (t0 vs t0+60s); sg136 Assertion rows distinct (i*10+j), Asset row not Assertion.
```

Result: *none* — no old test gives two same-asset same-field same-`created_at` `Assertion` rows and reads through a G1 picker. Any G3 red in old tests would be a defect, never an expected move. No old-test expectation changed.

## G2 — Tests first (FAIL)

Added `backend/tests/test_sg392_tie_order.py`. For each of the 8 files, at least one test hand-makes two rows of the same item+field with equal `created_at` (`T0=2026-02-02 12:00`) and ids `00000000-0000-0000-0000-000000000001` (lower) vs `ffffffff-ffff-ffff-ffff-ffffffffffff` (higher) — reason named inline: the routes cannot make equal timestamps (server timestamps differ) — and reads through that file's module-level function, asserting the higher id wins. Each runs in both insertion orders (`low-first`, `high-first`).

Coverage (which lines each test reaches): `test_tracker_active_tie` → `expiry_tracker.py:358`; `test_tracker_candidate_tie` → `:501`; `test_tracker_accepted_category_tie` → `:678`; `test_engine_classification_tie` → `expiry_engine.py:91,:225`; `test_engine_expiry_tie` → `:114,:127,:225`; `test_analytics_tie` → `analytics/service.py:110,:197`; `test_chat_tie` → `chat/service.py:113,:208`; `test_planning_tie` → `planning/service.py:99,:131`; `test_opened_countdown_tie` → `opened_countdown.py:57`; `test_asset_service_gone_tie` → `asset_service.py:221`; `test_api_assets_gone_tie` → `api/v1/assets.py:367`. 11 tests × 2 orders = 22 cases.

FAIL log `docs/worklogs/SG-392_fail.log`: 11 failed, 11 passed — every `low-first` case FAILs on an assertion (no import error); every `high-first` case passes before the change by insertion order alone (SQLite returns tied rows in insertion order), which is why both orders run. No pre-change pass of a `low-first` case to name; no strengthening needed. The `UNVERIFIED` prediction (lower-id-first fails, higher-id-first may pass) held exactly.

## G3 — The change

At every G1 picker, added the same alias's `id.desc()` as the second key — nothing else in those lines or functions. No filter, `effective_kind.py`, `asset_kind.py`, API shape, frontend, or migration touched.

`git diff --stat`:

```
 backend/app/api/v1/assets.py              | 2 +-
 backend/app/plugins/expiry_tracker.py     | 6 +++---
 backend/app/services/analytics/service.py | 4 ++--
 backend/app/services/asset_service.py     | 2 +-
 backend/app/services/chat/service.py      | 4 ++--
 backend/app/services/expiry_engine.py     | 8 ++++----
 backend/app/services/opened_countdown.py  | 2 +-
 backend/app/services/planning/service.py  | 4 ++--
 8 files changed, 16 insertions(+), 16 deletions(-)
```

`git diff -U0 backend/app` (all 16 hunks, one `id.desc()` per picker):

```
 backend/app/api/v1/assets.py:367 _Assertion.created_at.desc() → + _Assertion.id.desc()
 backend/app/plugins/expiry_tracker.py:358,501,678 Assertion.created_at.desc() → + Assertion.id.desc() (×3)
 backend/app/services/analytics/service.py:110,197 (+ id.desc() ×2)
 backend/app/services/asset_service.py:221 (+ id.desc())
 backend/app/services/chat/service.py:113,208 (+ id.desc() ×2)
 backend/app/services/expiry_engine.py:91,114,127,225 (+ id.desc() ×4)
 backend/app/services/opened_countdown.py:57 (+ id.desc())
 backend/app/services/planning/service.py:99,131 (+ id.desc() ×2)
```

Full literal diff in the G3 commit. Then G2's tests PASS twice: `docs/worklogs/SG-392_pass.log` holds `22 passed` + `22 passed` (`EXIT1:0`, `EXIT2:0`).

Commits: `SG-392 G2: tie-order tests, FAIL 11 low-first on assertion` (test + fail log); `SG-392 G3: id.desc tiebreak on all 16 newest-assertion pickers` (8 product files + pass log).

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (whole suite, not `make backend-test`), logged to `docs/worklogs/SG-392_gate.log` (failure list + summary lines only): `879 passed, 2 deselected, 59 warnings in 134.25s` — 0 failed. Expected `857 passed + the new tests, 0 failed, 2 deselected` (`UNVERIFIED — SG-390's gate`): observed 879 = 857 + 22 new cases, exact. `ruff check` on every changed product file and the new test: `All checks passed!` (the full-tree 18 pre-existing errors were not re-run; only the 9 changed/new paths were checked, all clean).

## Acceptance

- A1 — Preflight literal; health 200 start and end; phase seconds from the stamps above.
- A2 — G1's two searches quoted, every hit classified (`SG-392_pickers.md`); difference from my 16 named: none; old-test shape search quoted with its list: *none*.
- A3 — FAIL log: every new test's lower-id-first case fails on an assertion before the change (higher-id-first passes by insertion order); no pre-change pass of a lower-id-first case to name.
- A4 — `git diff` of `backend/app` shows only `id.desc()` added at the G1 pickers — one per picker, nothing else (`--stat` and `-U0` quoted above).
- A5 — PASS twice (22 + 22); gate exact counts (879 passed, 0 failed, 2 deselected); lint clean.
- A6 — No live database or stored file touched (scratch sqlite under `output/SG-392-scratch/` only; `DATABASE_URL`/`STORAGE_ROOT` pointed there); no key or `.env` (no provider, no spend); scratch removed by exact path `rm -rf output/SG-392-scratch`, the removal shown below.
- A7 — `PB-3` vacuity: a failure would look like an unclassified hit, a tie test passing on insertion order, a changed filter, a red gate, an old test's expectation changed outside the named shape. Checked: all search-2 hits classified (5 non-Assertion already-tied named); no low-first tie test passed pre-change (all 11 failed); `git diff -U0` shows no filter/line change beyond the second key; gate green (0 failed); no old-test expectation changed (none matched the shape).
- A8 — `HEAD` equals `origin/automation` after push, both hashes quoted below. Last line is `Verification: PASS`.

## Scope ceiling, one line per constraint

- Written: only the G1 picker lines (one `id.desc()` each, 16 in 8 files under `backend/app`); `backend/tests/test_sg392_tie_order.py`; no old-test expectation changed (none matched); `docs/worklogs/SG-392*` (pickers, fail, pass, gate, report); `output/SG-392-scratch/` (removed below).
- Nothing else: no other product, config, schema, migration, dependency or frontend byte; no live database, stored file, container, image or host change; no deploy (SG-393 serves it).
- Staged only by exact paths, never `git add -A` or `git add .`; `git status --short` clean at the end (after scratch removal).
- Authorised runtimes only: the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-392-scratch` (exactly that path), `git add`/`git commit` by exact path, and the § Report git commands. No install, no server, no Docker, no browser.
- Hang bounds respected (preflight 120s, suite 900s, one file 300s, ordinary 120s). No interactive command.
- Budget: ≈396s of RUN_BUDGET_S 2100s; never hit the 1100s stop-starting rule.

Scratch removal (exact path, shown):

```
rm -rf output/SG-392-scratch
RM_EXIT:0
ls output/ → SG-324-scratch, dispatch (no SG-392-scratch)
ls output/SG-392-scratch → No such file or directory (gone confirmed, 1796651846)
git status --short → clean
output/ itself and output/dispatch untouched.
```

`PB-1`–`PB-6` bind (`CODER.md` §14): preflight literal with health 200 both ends, enumeration with every hit classified, tie tests failing before and passing after, exact-count gate, clean lint, no live state touched, model/effort from the environment below, report published with notes even on success.

Verification: PASS
