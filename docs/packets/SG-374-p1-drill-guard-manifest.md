# SG-374 — P1 restore drill 1/3: the synthetic mode refuses any live path and compares a full semantic manifest

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full backend suite runs and must stay at its current failures (listed below), no new ones.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: synthetic scratch databases only.** **No live database or stored photo is read or written — not even read-only.** The live database (`/data/db`, `data/db/storagegenie.db`) and the live photo store (`/data/storage`, the `storage_data` volume, `data/storage`, `backend/data/`) are never opened, listed, hashed or copied. Port **8003** is never connected to except the health probe in G0. **No migration**, **no app code change** (only the files the scope names).
**Restart: none.** No deploy, no container touched; P1 has no rider (plan P1: *"scripts, not the live app"*).
**Provider: none.** `SG_PROVIDER_ID=fake`, every key blank; no `.env` opened; no spend.

**Never import or start the app on its defaults** (P1 Phase B): `backend/app/config.py` defaults to `./data/db/storagegenie.db` and `./data/storage` and reads `.env` from the working directory, and `backend/app/db.py` builds its engine **at import time**. So every command or test that imports `app` runs with `cwd=backend` **and** `DATABASE_URL` and `STORAGE_ROOT` already pointing into this slice's scratch, plus `SG_PROVIDER_ID=fake`, `OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY=` and `SG_MODEL_ID=` set explicitly; **in tests**, because an earlier test may already have imported `app.db`, environment variables alone are not enough: use the pattern the existing tests use — `app.dependency_overrides[get_db]` to a session on a scratch engine and `monkeypatch.setattr(settings, …)` for `storage_root` and, where this slice needs them, `sg_consent`, `sg_provider_id` and the keys (`backend/tests/test_asset_facets.py:~37-54`) — never a process-wide environment change that other tests would inherit — — or a subprocess with the environment set. If you find an import path that would still reach the defaults, that is a STOP for that step.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** P1 Phase A (blind, Gemini 4 Hydrogen high, local) `docs/worklogs/P1-A_gemini_report.md`; Phase B on these packets: `docs/worklogs/P1-B_gemini_report.md`.

**Approval:** owner 2026-11-27, *"Both approved."* (D48: restore proof only, then Wardrobe; plan `docs/plans/2026-11-27-wardrobe-phased-plan.md` P1); owner 2026-12-02: *"draft the P1 restore-drill packets with their second opinion and bring them to me before they run"* — **the owner's yes on these packets is recorded before dispatch.**

**The existing drill is the starting point** (`G-A10`): `backend/scripts/backup_restore_drill.py` (SG-086, re-proven SG-126) and `backend/tests/test_backup_drill.py`. Its current CLI (`--prod-db`, `--prod-storage`, `--work-dir`) and its 8 tests keep working unchanged; P1 adds a **synthetic mode** beside it. The README runbook (`README.md:~117-136`, `~508-512`) is not changed in this slice.

## Why this exists

P1 must prove a backup comes back **on made-up data only** before real clothes photos go in. The existing drill compares per-table counts and bytes (`backup_restore_drill.py:~57-215`) and its guard `_guard` (`:~115-129`) only refuses overlap with the paths it is **given**. This slice adds the two pieces everything else rests on: a guard that refuses any live path, and a manifest that compares what the owner would lose.

Hypotheses (`PB-1` — establish each from the code): models `backend/app/models/asset.py:~21-30`, `assertion.py:~13-25`, `evidence.py:~8-27` (`asset_evidence` table and `Evidence` with `sha256`, `storage_key`, `size_bytes`, `media_type`); FTS objects from `backend/app/services/fts.py` (`asset_fts` virtual table, `asset_fts_content` **view**); config defaults `backend/app/config.py:~12-13`.

## Goals

| ID | Change |
|---|---|
| **G1** | **Synthetic mode + live-path refusal.** A new mode, e.g. `--synthetic --scratch-root <dir> --source-db <file> --source-storage <dir> --work-dir <dir> --restore-dir <dir>` (name the flags); `--restore-dir` must **not exist** before the run (the restore goes into an empty place) and is where the restored database and storage land. **Allow-list:** every path argument must `resolve()` (symlinks followed) **inside `--scratch-root`**, and `--scratch-root` itself must resolve inside the repository's `output/` directory. **Tests** reach the guard through its Python function with an explicit `allowed_parent` argument (a `tmp_path`); **the CLI exposes no way to change the allowed parent.** **Deny-list:** refuse any path that resolves to or inside `/data/db`, `/data/storage`, `<repo>/data`, `<repo>/backend/data`, or `/var/lib/docker/volumes`, or whose `st_dev`/`st_ino` equals one of those paths' when that path exists. **The deny-list is checked first**, before the allow-list and before any existence check. Refusals print `STOP: …` naming the path and exit non-zero **before any file is opened**. The old non-synthetic mode is untouched. |
| **G2** | **The semantic manifest.** A function producing a canonical, sorted, JSON-serialisable manifest from a database file + storage dir, opened **read-only** (`mode=ro`): (a) every `asset` row — `id, household_id, display_name, asset_type, status, quantity, unit, condition, version`; (b) every `assertion` — `id, asset_id, field_path, value_json` (parsed and re-serialised with sorted keys), `source_type, review_state, confidence, source_evidence_ids`; (c) every `asset_evidence` pair; (d) every `evidence` row — `id, household_id, sha256, storage_key, size_bytes, media_type`; (e) **for each evidence row, the sha256 of the file at `storage_key` on disk equals `evidence.sha256`** — except the kinds whose row hash is not the file's bytes (`_ARTIFACT_DIGEST_SOURCE_KINDS` in `backend/app/api/v1/evidence.py:~32`, `transcript`): for those, (e) checks only that the file exists and byte equality is left to (e2) (a missing or differing file is a named mismatch); (e2) **every file under the storage root** with its sha256 (catches thumbnails and unreferenced files); (f) `alembic_version`; (g) the `sqlite_master` names with their `type` (tables **and** views); (h) one FTS probe: `SELECT rowid FROM asset_fts WHERE asset_fts MATCH ?` for a token taken from the first asset's name, its rowid set — **a probe that errors is a named difference, never repaired by a rebuild inside the drill.** Excluded as noise: `-wal`/`-shm` files, file mtimes, the database file's own hash. |
| **G3** | **Compare and say what differs.** `compare_manifests(before, after)` returns an empty list on equality, else one line per difference naming the section and key (never a bare "differs"). |

## Tests — first, FAIL then PASS

In `backend/tests/test_backup_drill.py` (**append only; the 8 existing tests unchanged**) — build a small synthetic database **by `alembic upgrade head` on a scratch file** (as SG-345 did) plus ORM inserts for the fixtures, and a storage dir with two real files:

- **T1** a scratch root inside `tmp_path` and paths inside it → accepted; a source path outside it → `STOP`; a symlink inside the root pointing outside → `STOP`; each deny-list path (simulated with a `tmp_path` stand-in passed through the same check function, never the real `/data`) → `STOP`; nothing opened before the STOP (prove by a mock on the open/connect call — name it).
- **T2** manifest of a fixture with 3 assets, 2 sharing one evidence, assertions of two `source_type`s and two `review_state`s → every section populated (assert counts per section).
- **T3** manifest(before) vs manifest(a `sqlite3` backup-API copy + copied storage) → equal.
- **T4** seen-to-fail, one per section: change one asset's `quantity`, one assertion's `source_type`, drop one `asset_evidence` pair, flip one byte of one stored file, drop the view → each yields differences that all name that one changed thing (a flipped photo byte may appear in both (e) and (e2) — say so) and nothing else.

Logs `docs/worklogs/SG-374_fail.log`, `SG-374_pass.log`; new tests twice.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-374-scratch/docker-config output/SG-374-scratch/logs output/SG-374-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-374-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-374/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-374-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-374-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-374/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end (the only touch of port 8003). **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-374-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root**, except anything that imports `app` (pytest, `alembic`, the seeder, the backend): run those in a subshell `(cd backend && …)` with the scratch environment set. `output/` itself and `output/dispatch` never touched.

## G4 — The gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`, whose image step builds a Docker image — not authorised). Known failures before this slice, if still present: `test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error`, `test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` (SG-369's new `kind` key; aligned by SG-372 — if SG-372 has landed they pass). Any other failure is a defect of this slice. `ruff check` on changed files. Logs `docs/worklogs/SG-374_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.**

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G3 done with file and line; flags named; the test seam named.
- **A3** — T1–T4 FAIL before, PASS after, twice; the 8 old drill tests still pass unchanged.
- **A4** — Gate counts exact; no new failure.
- **A5** — Only `backend/scripts/backup_restore_drill.py` and `backend/tests/test_backup_drill.py` changed (plus `docs/worklogs/SG-374*`); **no live database or photo path opened, listed or hashed** (say how you know: the commands you ran); no `/tmp`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like a guard that only checks the given paths, a symlink escape accepted, a STOP after a file was opened, a manifest missing a section, disk bytes not compared to `evidence.sha256`, a view missing from (g), a seen-to-fail case that passes. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files:** `backend/scripts/backup_restore_drill.py`, `backend/tests/test_backup_drill.py`. Any other file is a STOP for that item (`PG-EV-03`).
- **Authorised runtimes:** the preflight, pytest, `alembic upgrade head` **on a scratch file only** (`DATABASE_URL=sqlite:///$PWD/output/SG-374-scratch/...`, `cwd=backend`), `ruff`. No server, no Docker, no browser, no deploy.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; a scratch server start **60 s**, its stop **30 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-374_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-374`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-374 | Report: docs/worklogs/SG-374_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
