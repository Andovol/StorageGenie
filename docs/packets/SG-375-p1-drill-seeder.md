# SG-375 — P1 restore drill 2/3: a synthetic seeder that fills every manifest section through the app's own API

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

The drill must run on data made the way the app makes it — real uploads, links and facts — not hand-inserted rows (P1 Phase A Q5: seeding through the API creates real `Evidence` files, `asset_evidence` links and `Assertion` rows; direct SQL skips the storage writer and FTS triggers). SG-374 built the manifest (`backend/scripts/backup_restore_drill.py`, read it).

Hypotheses (`PB-1`): evidence upload `POST /v1/evidence` (`backend/app/api/v1/evidence.py:~44`, multipart, `household_id` query); asset create `POST /v1/assets` with `evidence_ids` (`backend/app/api/v1/assets.py:~76`); classification `POST /v1/assets/{id}/classification` (`backend/app/api/v1/plugins.py:~130`); an edit that records an assertion `PATCH /v1/assets/{id}` (`backend/app/services/asset_service.py:~109-133`); a photo-read (`extraction`-sourced) fact through the import/candidate flow with the **fake** provider (`backend/app/api/v1/candidates.py`, `jobs.py` — establish the route); the reader skips AI steps unless `SG_CONSENT=true` (`backend/app/services/providers/reader.py:~106`). **`SG_CONSENT=true` is authorised here only together with `SG_PROVIDER_ID=fake` and every key blank** — first establish from the code that the fake provider makes no network call; if it does, that goal is a STOP. Whether one evidence may link to two assets through the API — establish it; if not, say how a shared photo arises in the app.

## Goals

| ID | Change |
|---|---|
| **G1** | **The seeder** — new `backend/scripts/drill_seed.py`: given a base URL (or, for tests, a FastAPI `TestClient`), it creates through the API only — **starting with its own household** (`POST /v1/households`, `backend/app/api/v1/households.py:~17`; a fresh `alembic upgrade head` database has none): **≥ 6 items**, among them ≥ 2 **sharing one photo**, items with and without quantity/unit, ≥ 1 classified (user, accepted), ≥ 1 with an edited field (a second assertion), ≥ 1 with a photo-read fact from the fake provider (`extraction` or the source type the code uses), ≥ 1 gone (`POST /v1/assets/{id}/gone`); photos are **generated PNGs** (Pillow, distinct bytes, written under the scratch root). Deterministic: a fixed seed gives the same names and bytes. It **refuses any base URL whose port is 8003, whatever the host**, and any host other than `127.0.0.1` or `localhost`; a `TestClient` is the only other target. |
| **G2** | **It fills the manifest.** After seeding, SG-374's manifest has every section populated: ≥ 6 assets, ≥ 2 `source_type`s and ≥ 2 `review_state`s among assertions, ≥ 1 evidence linked to ≥ 2 assets, every evidence file passing SG-374's (e) check (byte hash for photos; existence for `transcript` rows, whose row hash is not the file's bytes). |

## Tests — first, FAIL then PASS

New `backend/tests/test_drill_seed.py`, on a scratch database made by `alembic upgrade head` and a scratch storage root, app built with `TestClient` and `SG_PROVIDER_ID=fake`, `SG_CONSENT=true` (fake only, as above), every key blank, `DATABASE_URL`/`STORAGE_ROOT` pointing into the pytest `tmp_path`:

- **T1** seeding yields the G2 counts (assert each).
- **T2** two runs with the same seed on two fresh scratch pairs → manifests equal except generated ids/timestamps (say which keys you normalise and why).
- **T3** a base URL on port 8003 or a non-local host → refused before any request.

Logs `docs/worklogs/SG-375_fail.log`, `SG-375_pass.log`; new tests twice.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-375-scratch/docker-config output/SG-375-scratch/logs output/SG-375-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-375-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-375/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-375-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-375-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-375/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end (the only touch of port 8003). **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-375-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root**, except anything that imports `app` (pytest, `alembic`, the seeder, the backend): run those in a subshell `(cd backend && …)` with the scratch environment set. `output/` itself and `output/dispatch` never touched.

## G3 — The gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`, whose image step builds a Docker image — not authorised). Known failures before this slice, if still present: `test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error`, `test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` (SG-369's new `kind` key; aligned by SG-372 — if SG-372 has landed they pass). Any other failure is a defect of this slice. `ruff check` on changed files. Logs `docs/worklogs/SG-375_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.**

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G2 done with file and line; every route used named; how the shared photo arises named.
- **A3** — T1–T3 FAIL before, PASS after, twice.
- **A4** — Gate counts exact; no new failure.
- **A5** — Only `backend/scripts/drill_seed.py`, `backend/tests/test_drill_seed.py` (plus `docs/worklogs/SG-375*`); no live database or photo opened; no provider; no `/tmp`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like rows inserted by SQL, a shared photo faked by a second upload of the same bytes, a manifest section left empty, a seeder that would accept port 8003. Say which you checked.
- **A7** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`.

## Scope ceiling

- **Files:** new `backend/scripts/drill_seed.py`, new `backend/tests/test_drill_seed.py`. A change needed in app code is a STOP for that item — report it.
- **Authorised runtimes:** the preflight, pytest, `alembic upgrade head` on a scratch file only, `ruff`. No server (tests use `TestClient`), no Docker, no browser, no deploy.
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; a scratch server start **60 s**, its stop **30 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-375_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-375`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-375 | Report: docs/worklogs/SG-375_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
