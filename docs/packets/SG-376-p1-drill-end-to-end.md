# SG-376 — P1 restore drill 3/3: seed a scratch app, stop it, back up, restore into an empty place, boot the restored copy and read it back

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full backend suite runs and must stay at its current failures (listed below), no new ones.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: synthetic scratch databases only.** **No live database or stored photo is read or written — not even read-only.** The live database (`/data/db`, `data/db/storagegenie.db`) and the live photo store (`/data/storage`, the `storage_data` volume, `data/storage`, `backend/data/`) are never opened, listed, hashed or copied. **This includes proof of absence: never run `find`, `ls`, `stat`, `du` or any other command on a live path to show it was not touched** — SG-375 ran `find /data -newer` as such a proof, which lists the live store (I72). Proof is by construction: quote the paths your commands used. Port **8003** is never connected to except the health probe in G0. **No migration**, **no app code change** (only the files the scope names).
**Restart: none.** No deploy, no container touched; P1 has no rider (plan P1: *"scripts, not the live app"*).
**Provider: none.** `SG_PROVIDER_ID=fake`, every key blank; no `.env` opened; no spend.

**Never import or start the app on its defaults** (P1 Phase B): `backend/app/config.py` defaults to `./data/db/storagegenie.db` and `./data/storage` and reads `.env` from the working directory, and `backend/app/db.py` builds its engine **at import time**. So every command or test that imports `app` runs with `cwd=backend` **and** `DATABASE_URL` and `STORAGE_ROOT` already pointing into this slice's scratch, plus `SG_PROVIDER_ID=fake`, `OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY=` and `SG_MODEL_ID=` set explicitly; **in tests**, because an earlier test may already have imported `app.db`, environment variables alone are not enough: use the pattern the existing tests use — `app.dependency_overrides[get_db]` to a session on a scratch engine and `monkeypatch.setattr(settings, …)` for `storage_root` and, where this slice needs them, `sg_consent`, `sg_provider_id` and the keys (`backend/tests/test_asset_facets.py:~37-54`) — never a process-wide environment change that other tests would inherit — — or a subprocess with the environment set. If you find an import path that would still reach the defaults, that is a STOP for that step.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** P1 Phase A (blind, Gemini 4 Hydrogen high, local) `docs/worklogs/P1-A_gemini_report.md`; Phase B on these packets: `docs/worklogs/P1-B_gemini_report.md`.

**Approval:** owner 2026-11-27, *"Both approved."* (D48: restore proof only, then Wardrobe; plan `docs/plans/2026-11-27-wardrobe-phased-plan.md` P1); owner 2026-12-02: *"draft the P1 restore-drill packets with their second opinion and bring them to me before they run"* — **the owner's yes on these packets is recorded before dispatch.**

**The existing drill is the starting point** (`G-A10`): `backend/scripts/backup_restore_drill.py` (SG-086, re-proven SG-126) and `backend/tests/test_backup_drill.py`. Its current CLI (`--prod-db`, `--prod-storage`, `--work-dir`) and its 8 tests keep working unchanged; P1 adds a **synthetic mode** beside it. The README runbook (`README.md:~117-136`, `~508-512`) is not changed in this slice.

## Why this exists

The end-to-end proof P1 promises (plan P1, items 1–3): a scratch app seeded through its API (SG-375), **writes paused by stopping it**, a consistent backup (SG-374 drill, synthetic mode), a restore into a **second, empty** scratch place, manifests equal, and — beyond the plan's minimum (Phase A whole-approach check) — **the app booted on the restored copy answers the same**. Read `backend/scripts/backup_restore_drill.py`, `backend/scripts/drill_seed.py`, and how SG-345 ran a scratch app (`docs/packets/SG-345-mock-shelf-trial.md:~43-60`).

## The run — in order, each step's stamp quoted

| ID | Step |
|---|---|
| **G1** | **Scratch place A:** `output/SG-376-scratch/A/db/storagegenie.db` by `alembic upgrade head` (`cwd=backend`, `DATABASE_URL` pointing there), storage `output/SG-376-scratch/A/storage`. Start the backend from `cwd=backend` with `DATABASE_URL`, `STORAGE_ROOT` set to A, `SG_PROVIDER_ID=fake`, `SG_CONSENT=true` (fake provider only, as SG-375 established), `SG_MODEL_ID=`, `OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY=`, on **port 8013** (never 8003), in the background with its PID in `output/SG-376-scratch/A.pid` and log in `output/SG-376-scratch/logs/`. Health 200 within 60 s. |
| **G2** | **Seed** with `drill_seed.py` against `http://127.0.0.1:8013`. Record the API read-back **R0**: `GET /v1/assets?household_id=…&limit=100` (ids, names, `kind`, quantities, units — the household id never printed), one detail per item, one FTS search (`q=` a seeded name token), and the sha256 of every `GET /v1/evidence/{id}/file` body. |
| **G3** | **Pause writes:** `SIGTERM` the PID; wait for exit (≤ 30 s, else `SIGKILL` and report it); prove no process holds A's database (`fuser` or a `/proc/*/fd` scan — say which) and report whether `-wal`/`-shm` remain and their sizes. |
| **G4** | **Backup and restore** with the drill's synthetic mode: `--scratch-root output/SG-376-scratch`, source A, work dir `output/SG-376-scratch/work`, `--restore-dir output/SG-376-scratch/B` (SG-374's flag), which must not exist before (prove it). The drill's manifest comparison A vs B must be empty; quote section counts. Then the live-path refusal **seen-to-fail on this host**: run the drill once with `--source-db /data/db/storagegenie.db` **as a string** and a fresh `--restore-dir output/SG-376-scratch/refusal-probe` — it must `STOP` on the deny-list (the guard checks the deny-list first) before opening anything (whether the path exists does not matter; never `ls` or open it yourself). |
| **G5** | **Boot B:** start the backend on B (`DATABASE_URL`, `STORAGE_ROOT` → B) on **port 8014**, health 200; record **R1** exactly as R0. **R1 must equal R0** — items, details, FTS result ids, photo bytes. Stop it the same way. |
| **G6** | **Seen-to-fail on the restore:** flip one byte of one photo in B, re-run the manifest comparison A vs B → differences that all name that one file (in (e) and/or (e2)) and nothing else; restore the byte. |
| **G7** | **The gate (G8 below) runs here, before clean-up.** |
| **G9** | **Clean up last:** both servers stopped (PIDs gone), ports 8013/8014 free, then `output/SG-376-scratch` removed by exact path — after the gate, so nothing recreates it. |

Evidence in `docs/worklogs/SG-376_*`: section counts, R0/R1 digests (one sha256 over each canonical JSON, plus counts), the stop/WAL lines, the refusal line — **nothing beyond the synthetic seed; the household id never printed.**

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-376-scratch/docker-config output/SG-376-scratch/logs output/SG-376-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-376-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-376/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-376-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-376-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-376/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end (the only touch of port 8003). **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-376-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root**, except anything that imports `app` (pytest, `alembic`, the seeder, the backend): run those in a subshell `(cd backend && …)` with the scratch environment set. `output/` itself and `output/dispatch` never touched.

## G8 — The gate

Run `(cd backend && python -m pytest -q tests/test_backup_drill.py tests/test_drill_seed.py)` twice, with the scratch environment set. **The full backend suite runs only if you changed code** (below) — then as: `cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`, whose image step builds a Docker image — not authorised). Known failures before this slice, if still present: `test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error`, `test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` (SG-369's new `kind` key; aligned by SG-372 — if SG-372 has landed they pass). Any other failure is a defect of this slice. `ruff check` on changed files. Logs `docs/worklogs/SG-376_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** No code changes are expected; if a defect in SG-374/SG-375 blocks the run, fix it **only** in those two scripts and their tests, test-first, and name it.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G9 done in order with stamps; ports 8013/8014 only; the stop proof and WAL state quoted.
- **A3** — A vs B manifest comparison empty with section counts; R0 = R1 (digests and counts quoted); the photo seen-to-fail names only that file; the `/data/db` refusal `STOP`s before any open.
- **A4** — Gate counts exact; no new failure.
- **A5** — No live database or photo path opened, listed, hashed or copied; port 8003 touched only by the two health probes; no provider; no `/tmp`; no container or image touched; scratch removed by exact path, the removal shown; tree clean except `output/`.
- **A6** — `PB-3` vacuity: a failure would look like a backup taken while the server ran, place B pre-existing, a comparison that skipped a section, R1 read from A, an empty FTS result counted as equal, a refusal that opened the path. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Written in git:** `docs/worklogs/SG-376*` only, plus fixes confined to `backend/scripts/backup_restore_drill.py`, `backend/scripts/drill_seed.py` and their two test files if a defect blocks the run.
- **Authorised runtimes:** the preflight, `alembic upgrade head` on scratch files, two scratch backends on 8013/8014 started and stopped by this slice, `curl` to `127.0.0.1:8013`/`8014` (and the 8003 health probe), the drill and the seeder, pytest, `ruff`, `fuser` or a `/proc` scan. No Docker, no browser, no deploy.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; a scratch server start **60 s**, its stop **30 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-376_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; changed files; your contract line or its absence; R0/R1 digests and counts; the A-vs-B section counts; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-376`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-376 | Report: docs/worklogs/SG-376_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
