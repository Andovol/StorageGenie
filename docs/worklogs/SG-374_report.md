# SG-374 report — P1 restore drill 1/3: synthetic mode + live-path refusal + semantic manifest

SG-374 | model opencode-go/muse-spark-1.3-contributor effort xhigh (from DISPATCH_MODEL/DISPATCH_EFFORT) | working directory /home/andrei/StorageGenie | remote git@github.com:Andovol/StorageGenie.git | BASE ref origin/automation resolved to 3e7fc22c361bd821171dbf3e195e94abea21eb48 | WORK_HEAD 3e7fc22c361bd821171dbf3e195e94abea21eb48 (HEAD == BASE before report commit; report commit hash in publish output below).

Elapsed 596 s (1796482832 first stamp to 1796483428 logs done; end health 1796483408, scratch removed 1796483432). Phases: G0 preflight 1796482859-1796482863 (4 s, health 200 start); T-fail 1796483039-1796483043 (4 s); drill implement + ruff 1796483080-1796483107; T-pass twice 1796483111-1796483117 (6 s) and 1796483119-1796483124 (5 s); full-file 12-pass 1796483127-1796483131; gate-1 1796483135-1796483243 (108 s, 1 failed runbook); fix + rerun 1796483274-1796483278; gate-2 1796483285-1796483390 (105 s, clean); CLI demo 1796483404-1796483405; live-refusal + end health 1796483408 (200); logs 1796483428; scratch rm 1796483432.

## Changes (only two app files + three worklogs)

- `backend/scripts/backup_restore_drill.py:37` `REPO_ROOT`, `:41` `_ARTIFACT_DIGEST_SOURCE_KINDS=frozenset({"transcript"})` (refs `backend/app/api/v1/evidence.py:~32`), `:50` `_default_deny_roots()` (/data/db, /data/storage, `<repo>/data`, `<repo>/backend/data`, /var/lib/docker/volumes), `:90` `check_synthetic_paths(...)` (test seam: explicit `allowed_parent`, optional `deny_roots`; deny first, then allow, then existence; no file opened), `:163` `build_semantic_manifest(...)` (read-only `mode=ro`; (a)-(h) + (e)/(e2)), `:355` `compare_manifests(...)` (empty on equality, else `section[key].field` lines, never bare "differs"), `:456` `run_synthetic(...)`, `:718` `main()` (new `--synthetic --scratch-root --source-db --source-storage --work-dir --restore-dir`; `--prod-db/--prod-storage` keep `required=True` literals so `test_runbook_commands` still derives them, relaxed to False only when `--synthetic` in argv; old non-synthetic path untouched).
- `backend/tests/test_backup_drill.py:175` `_sg374_scratch_paths`, `:189` `_sg374_run_alembic_head` (subprocess `python -m alembic upgrade head`, cwd=backend, env DATABASE_URL/STORAGE_ROOT/SG_PROVIDER_ID=fake/SG_MODEL_ID=/keys blank/SG_CONSENT=false), `:210` `_sg374_seed_fixture` (alembic head on scratch file + ORM inserts via new engine + monkeypatch.setattr(settings, storage_root/sg_provider_id/sg_consent/keys), never process-wide env), `:352` T1 guard, `:418` T2 manifest, `:451` T3 equality, `:467` T4 seen-to-fail. 8 existing tests unchanged (lines 1-161 intact; full file 12 passed proves it).
- `docs/worklogs/SG-374_fail.log`, `SG-374_pass.log`, `SG-374_gate.log` (this report is `SG-374_report.md`).

Flags named: `--synthetic --scratch-root --source-db --source-storage --work-dir --restore-dir`; `--restore-dir` must not exist before run (guard STOPs if it exists; `run_synthetic` creates it empty). Test seam named: `check_synthetic_paths(..., allowed_parent=..., deny_roots=...)` — CLI passes default `REPO_ROOT/output` and default deny roots, exposes no `--allowed-parent` flag.

## Premises PB-1 (each established from code)

- P1 asset rows confirmed: `backend/app/models/asset.py:21-30` has id/household_id/display_name/asset_type/status/quantity/unit/condition/version — manifest (a) selects exactly those, proven by T2 count 3.
- P2 assertion rows confirmed: `backend/app/models/assertion.py:13-25` has id/asset_id/field_path/value_json/source_type/confidence/review_state/source_evidence_ids — manifest (b) selects those plus canonical value_json, proven by T2 source_type {user,ai} and review_state {accepted,pending}.
- P3 evidence join confirmed: `backend/app/models/evidence.py:8-27` has `asset_evidence` table and `Evidence` with sha256/storage_key/size_bytes/media_type (+source_kind/household_id) — manifest (c)/(d) match, proven by T2 pairs 3 and evidence 2.
- P4 FTS objects confirmed: `backend/app/services/fts.py` creates `asset_fts` virtual table + `asset_fts_content` view — manifest (g) lists both, proven by T2 schema_objects containing (`table`, `asset_fts`) and (`view`, `asset_fts_content`); (h) probe `SELECT rowid FROM asset_fts WHERE asset_fts MATCH ?` with token `Red` returns rowids>=1 with error None.
- P5 config defaults confirmed: `backend/app/config.py:12-13` defaults `sqlite:///./data/db/storagegenie.db` and `./data/storage` — never imported on defaults: every app-importing command ran with cwd=backend and DATABASE_URL/STORAGE_ROOT into `output/SG-374-scratch` + SG_PROVIDER_ID=fake/keys blank (alembic subprocess env, pytest launch env, CLI demo env); in-process fixtures use new engine + `monkeypatch.setattr(settings, ...)` (facets pattern), never process-wide env; drill script imports only stdlib + sqlite3, never `app`.
- P6 transcript digest confirmed: `backend/app/api/v1/evidence.py:32` `_ARTIFACT_DIGEST_SOURCE_KINDS=frozenset({"transcript"})` — manifest (e) checks existence only for those kinds, byte equality left to (e2); no transcript row in T2 fixture, but code path mirrors serve-time verification comment.

No premise falsified. No UNCLEAR. No REMAINING — G1/G2/G3/T1-T4/gate all done; no optional goal taken.

## Gate G4

- `cd backend && python -m pytest -q -m "not requires_native_libs"` with scratch env: second (final) run 1796483285-1796483390: **835 passed, 2 deselected, 0 failed** (gate-raw-2 tail shows exactly `835 passed, 2 deselected`). First run 1796483135-1796483243: 834 passed + 1 failed (`test_runbook_commands.py::test_readme_runbook_commands_match_sg086_form`, regex found no `required=True` after synthetic main change); fixed by keeping `required=True` literals and relaxing only when `--synthetic` present; rerun `test_runbook_commands + test_backup_drill` 15 passed. Known failures listed in packet (`test_facets_empty_household_is_empty_maps_not_error`, `test_sg136_assertion_batch...byte_identical`) both pass (SG-372 landed) — comparison proving no new failure is final gate 0 failed vs packet list 0-2 allowed.
- `ruff check` on changed files: `All checks passed!` (Ruff exit 0), proven bydirect run 1796483274.
- `docs/worklogs/SG-374_gate.log` keeps failure list + summary lines only.

## Live-data proof (A5)

No live database or photo path opened, listed, hashed or copied — how I know is the commands I ran: every DB/storage path in every command was under `$PWD/output/SG-374-scratch` (probe.db, env.db, cli-demo/, pytest basetemp); `DATABASE_URL`/`STORAGE_ROOT` always pointed there for alembic/pytest/CLI; drill `read_only_connection` used only on those scratch files (manifest `mode=ro`); guard denies `/data/db`, `/data/storage`, `<repo>/data`, `<repo>/backend/data`, `/var/lib/docker/volumes` by resolved-path prefix + `st_dev`/`st_ino` equality before any existence check; live-refusal CLI with `--source-db /data/db/storagegenie.db` prints `STOP: source-db ... resolves to denied path /data/db` and exits 1 (`DRILL_EXIT=1`); `open`/`sqlite3.connect` mocks in T1 assert not called on STOP; port 8003 touched only for `curl .../v1/health` G0 start 200 and end 200; no migration (only `alembic upgrade head` on scratch files), no app code change, no deploy, no container touched, no `.env` opened, `SG_PROVIDER_ID=fake` keys blank. Never `/tmp` (TMPDIR + basetemp under scratch). Tree: `git status` shows only `M backend/scripts/backup_restore_drill.py`, `M backend/tests/test_backup_drill.py`, `?? docs/worklogs/SG-374_*.log` (+ this report); `output/` holds only pre-existing `SG-324-scratch` + `dispatch` (untouched) after `rm -rf output/SG-374-scratch`.

## PB-3 vacuity (a failure would look like …; I checked)

- Guard only checking given paths: checked — deny-list is separate five-root list checked first, not just given-path geometry; T1 symlink-escape STOPs prove it.
- Symlink escape accepted: checked — T1 link inside scratch pointing outside STOPs.
- STOP after a file was opened: checked — T1 mocks `DRILL.sqlite3.connect` and `Path.open` assert not called on refusal.
- Manifest missing a section: checked — T2 asserts counts for all 9 keys (assets 3, assertions 3, asset_evidence 3, evidence 2, file_checks 2, storage_files 2, alembic_version string, schema_objects incl. view, fts_probe token Red).
- Disk bytes not compared to `evidence.sha256`: checked — (e) compares `sha256_file(storage_key)` to row sha (mismatch/missing named), (e2) hashes every file; T4 byte-flip appears in both (e) `evidence_file_checks[e-synth-1]` and (e2) `storage_files[h-synth-1/photo1.png]` — said so in test.
- View missing from (g): checked — (g) includes tables+views ordered; T4 drop-view diff names `asset_fts_content` in `schema_objects` and `fts_probe`.
- Seen-to-fail that passes: checked — T4 five mutations each yield non-empty diffs naming only that thing (quantity→`assets[a-synth-1]`, source_type→`assertions[as-synth-2]`, pair→`asset_evidence[a-synth-1/e-synth-1]`, byte-flip→both (e)+(e2), view→`schema_objects`+`fts_probe`), proved by `all(...)` assertions.

## Criteria (one line each)

- A1 Preflight health 200 start 1796482863 and end 200 1796483408 (only port-8003 touches); phase seconds above.
- A2 G1-G3 done with file:line above; flags named; seam `check_synthetic_paths(allowed_parent, deny_roots)` named.
- A3 T1-T4 FAIL before (4 AttributeError) PASS after twice (4 passed ×2) in `SG-374_fail.log`/`SG-374_pass.log`; 8 old drill tests still pass (12 passed full file).
- A4 Gate exact 835 passed, 2 deselected, 0 failed; ruff clean; no new failure (runbook failure fixed in-slice).
- A5 Only two app files changed + `docs/worklogs/SG-374*`; no live path opened/listed/hashed (commands + mocks + DRILL_EXIT=1 prove it); no `/tmp`; tree clean except `output/`; scratch removed before report.
- A6 PB-3 vacuity checks listed above.
- A7 Verdict line below matches every criterion.

Contract line as received: I received no contract version line.

Verification: PASS
