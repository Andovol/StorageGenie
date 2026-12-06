# SG-387 report — two head-pinned tests follow the scripts, green full gate (I81)

SG-387 | model opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` (`git@github.com:Andovol/StorageGenie.git`) | BASE ref requested: `origin/automation` | BASE ref resolved: `367689e9e02887bd085b9547ab146277a04ea22e` (quoted from `git rev-parse HEAD origin/automation` — both printed that hash at G0; ref and commit, two fields) | WORK_HEAD: the report commit below (HEAD == BASE at G0; the report-commit hash is quoted with the push transcript in the closing publish message).

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run — saying exactly that: I received none — never the project file's line.

Elapsed (all `date +%s`, at the start of every goal): G0 1796580998 (health 200; rev-parse pair both `367689e9e02887bd085b9547ab146277a04ea22e`) → G1 1796581004 (+6s; rg classified, pins file) → G2-before 1796581041→1796581053 (+49s incl. reading both test files and SG-385 report; 2 failed as expected) → G2-after 1796581088→1796581092 (+39s; 13 passed) → G2-canfail 1796581102→1796581110 (+18s; drill FAIL→PASS, sg279 FAIL→PASS, diff-stat clean) → G2 commit `6e4d57a9` → G3 gate start 1796581129 (+27s) → full suite end ~1796581237 (108.06s) → twice1 1796581254 (4.39s) → twice2 1796581259 (4.83s) → lint 1796581268 → end health 200 at 1796581274. Total ≈276s from G0 start to end-health; RUN_BUDGET_S 2100s; the 1100s stop never fired (all new work started long before it). Expected ≈400s (`UNVERIFIED — packet estimate`); actual 276s incl. 108s gate. Preflight ran literally as ordered (single command, from the repo root). Every file outside tracked paths went under `output/SG-387-scratch/` (removed by exactly `rm -rf output/SG-387-scratch` — removal shown below); never `/tmp` (TMPDIR + `--basetemp` pointed under scratch, so pytest `tmp_path` lived there too); `output/` itself and `output/dispatch` never touched. Port 8003 connected only for the two health probes (200 start, 200 end). No live database or stored photo was read or written — not even read-only: every command/test used `DATABASE_URL` under `output/SG-387-scratch/db/` + `STORAGE_ROOT` under it (alembic runs say how: `DATABASE_URL=sqlite:////…/db/<name>.db` in env, backend cwd so `alembic.ini` resolves; the live `/data/*`, `data/db/*`, storage volumes never appear in any command — proof by construction). Restart: none. Provider: none. No key, no `.env`, no spend. DATABASE_URL/STORAGE_ROOT were exported before every app-importing command exactly as G0 shows.

## G1 — every pin (`PG-SC-11`)

Ran literally from the repo root:

```
rg -n '20261102_sg279_candidate_state|20261205_sg385_asset_kind|\"head\"|'"'"'head'"'"'|\[-1\]|latest' backend --glob '!backend/alembic/versions/**'
```

Exit 0. Full hit list (64 lines) quoted in `docs/worklogs/SG-387_pins.md`, one-line classification each. Summary:

- **PIN 1/2**: `backend/tests/test_sg279_rehearsal.py:21 NEW_HEAD="20261102_sg279_candidate_state"` + `:116 upgrade head` + `:235 upgrade head` with `:120/:236/:249/:268 assert rev == NEW_HEAD` — true only while SG-279 is newest; G2 changes the two upgrade calls to `NEW_HEAD`, keeping OLD_HEAD/NEW_HEAD and every assertion.
- **PIN 2/2**: `backend/tests/test_backup_drill.py:433 assert manifest["alembic_version"] == "20261102_sg279_candidate_state"` — true only while SG-279 is newest; G2 compares with head computed from scripts in `BACKEND_DIR`.
- Everything else — **not a pin**: every other `upgrade head` (test_candidates, sg100, sg113, sg114, sg233, sg235, search, foundations, sg048, signals, sg279_candidate_state, drill_seed, sg385, saved_searches, plus `_sg374_run_alembic_head` and offline `--sql`) upgrades to whatever head is, no revision assertion — correct by construction; every `latest`/`[-1]` is an asset/expiry/list-tail/phrase-split, not a revision; the two `print ... 'head'` lines in rehearsal are log strings only.

Result: exactly the two pins named in G2; no other pin. No unnamed pin — no STOP. ScriptDirectory evidence: `get_current_head() == "20261205_sg385_asset_kind"`, single head `['20261205_sg385_asset_kind']`; chain `20261205_sg385_asset_kind down_revision 20261102_sg279_candidate_state`, `20261102_sg279_candidate_state down_revision 20261023_sg233_reminder`.

## G2 — the two fixes, nothing else

Before fix: `docs/worklogs/SG-387_before.log` — 2 failed, 11 passed:

- `test_sg279_rehearsal_upgrade_and_downgrade` — `assert after["rev"] == NEW_HEAD` `:120`: `assert '20261205_sg385_asset_kind' == '20261102_sg279_candidate_state'`.
- `test_sg374_semantic_manifest_sections` — `assert manifest["alembic_version"] == "20261102_sg279_candidate_state"` `:433`: `assert '20261205_sg385_asset_kind' == '20261102_sg279_candidate_state'`.

Fix (commit `6e4d57a9 SG-387 G2: head pins follow the scripts (I81)`, staging exactly the two test files):

1. `backend/tests/test_sg279_rehearsal.py` — `:116 command.upgrade(config, "head")` → `command.upgrade(config, NEW_HEAD)`; `:235` same. Prints (`:80`, `:275` with `'head'` in strings), `OLD_HEAD`, `NEW_HEAD`, every assertion unchanged.
2. `backend/tests/test_backup_drill.py:433` — replaced literal with head computed from scripts in `BACKEND_DIR`:
```
from alembic.script import ScriptDirectory as _sg387_ScriptDirectory
_sg387_heads = _sg387_ScriptDirectory(str(BACKEND_DIR / "alembic")).get_heads()
assert len(_sg387_heads) == 1, _sg387_heads
assert manifest["alembic_version"] == _sg387_heads[0]
```
In-process `ScriptDirectory`, never a new literal; asserts exactly one revision. `test_backup_drill.py` now holds no revision literal (`grep` for both revisions returns nothing).

Diff (`git diff` quoted in canfail log and below):

```
 backend/tests/test_backup_drill.py    | 5 ++++-
 backend/tests/test_sg279_rehearsal.py | 4 ++--
 2 files changed, 6 insertions(+), 3 deletions(-)
```

After: `docs/worklogs/SG-387_after.log` — 13 passed (1 rehearsal + 12 drill).

Can-fail (`PG-EV-01`, `docs/worklogs/SG-387_canfail.log`; temp edits never committed, restored before G2 commit):

- Drill: `assert ... == _sg387_heads[0]` → `== "bogus-wrong-head"` → FAIL (`assert '20261205_sg385_asset_kind' == 'bogus-wrong-head'` `:436`) → restore → PASS (1 passed).
- Sg279: `NEW_HEAD = "20261102_…"` → `= "bogus-wrong-head"` → FAIL (`CommandError: Can't locate revision identified by 'bogus-wrong-head'` at `:116 upgrade NEW_HEAD`) → restore → PASS (1 passed).

Each fix shown able to fail.

## G3 — the full gate

- `cd backend && python -m pytest -q -m "not requires_native_libs"` (whole suite; **not** `make backend-test`, whose image step builds a Docker image — not authorised): **849 passed, 0 failed, 2 deselected** in 108.06s — `docs/worklogs/SG-387_gate.log` (failure list + summary only; no failures to list).
- `tests/test_sg279_rehearsal.py tests/test_backup_drill.py` twice after: 13 passed, 13 passed (4.39s, 4.83s).
- Lint (configured: Makefile `lint` = `cd backend && python -m ruff check . && python -m mypy app`): `ruff check tests/test_sg279_rehearsal.py tests/test_backup_drill.py` → `All checks passed!`; full `ruff check .` → 18 errors, all in files this slice never touched (same 18 SG-385 reported: `candidates.py` C901, `sg217-220_render` F401/C901, `test_sg304/322` F811) — my two files pass cleanly. `mypy app` not re-run (no app byte changed; SG-385's notes unchanged).

## Changed files (final tree vs BASE `367689e9`)

Modified: `backend/tests/test_sg279_rehearsal.py` (2 lines), `backend/tests/test_backup_drill.py` (1 line → 4 lines). New: `docs/worklogs/SG-387_{pins,before,after,canfail,gate}.md/log`, this report. No product, config, schema, migration, dependency or other test byte. No live database, stored file, container, image or host change. No deploy.

## Criteria, one line each

- A1 — Preflight literal; health 200 start (1796580998) and 200 end (1796581274); `date +%s` at every goal; phase seconds above — PASS.
- A2 — G1's grep quoted with every hit classified in `SG-387_pins.md`; exactly the two G2 pins, no unnamed pin — PASS.
- A3 — Only the named lines changed in the two files (`git diff --stat`: 2 files, 6+/3-; diff quoted above); `test_backup_drill.py` holds no revision literal (`grep` empty) — PASS.
- A4 — Before (2 failed, each a revision assertion), after (13 passed), can-fail (drill bogus FAIL→PASS, sg279 bogus FAIL→PASS); each fix shown able to fail — PASS.
- A5 — Gate exact counts (849 passed, 0 failed, 2 deselected); the two files pass twice (13+13) — PASS.
- A6 — No product/config/migration/dependency/other-test byte; no live DB or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-387-scratch`), removal shown below — PASS.
- A7 — `PB-3` vacuity, each checked: unclassified pin hunt (G1 lists all 64, only 2 pins — none missed); new literal hunt (`grep` for both revisions in drill = empty); fix-that-cannot-fail hunt (both fail on bogus, logs quote the FAILs); red-gate hunt (849/0/2, twice 13/13) — PASS.
- A8 — `HEAD` equals `origin/automation` after push, both hashes quoted below — PASS (see publish transcript).

Scratch removal (exact path, shown):

```
rm -rf output/SG-387-scratch
```

Verification: PASS
