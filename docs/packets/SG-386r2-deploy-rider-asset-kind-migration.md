# SG-386r2 — Deploy rider: rehearse on copies, then run the one `asset_kind` migration on the live database

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This is the second rerun of SG-386** (`docs/worklogs/SG-386_report.md`, `SG-386r1_report.md`): both runs stopped in S0 with no named cause, the second after G0–G2 passed; nothing live was touched. The owner then chose this model (D61, *"D61 - O3"*). **The only allowed stops are the ones this packet names. Every stop names the check that failed and the value observed; a stop without both is not an allowed outcome.** Work through G0–G5 in order. **Expected, from SG-386r1:** the build already moved `storagegenie-backend:latest` to `sha256:51e7037f…` while the container runs `81b56ebd…`; your build may be cache-satisfied — record both ids, and the runtime diff against the running image is what counts.

**This slice changes no product or test byte.** It writes only `docs/worklogs/SG-386r2*`, the scratch path, one retained backup and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: the live app database, one approved migration.** `sqlite:////data/db/storagegenie.db`, on the host at `data/db/storagegenie.db`. A declared sensitive surface; this packet is the written plan the owner approved. **Any result other than the expected one, or any step outside this packet, stops the work and returns it to the owner.**
**Restart: one stop and one start of the backend container.**
**Provider: none.** No key is read or printed, no `.env` is opened by you, **no spend**. Scratch containers get no `env_file` and run `--network none`.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority, verbatim:** owner D61: *"D61 - O3."*; owner, 2026-12-06: *"Gemini packet review, then bring SG-386r2 to me before it runs (live database)."*; D58 (W-a slicing, S2 + B2, `docs/plans/2026-12-05-p2-wardrobe-design.md` § D58); owner D60: *"D60 - ok"* (`docs/decisions/2026-10-30-session-approvals.md`). **Runs after SG-387** (`docs/packets/SG-387-head-pins-gate.md`: the two head-pinned tests fixed and the full gate green). Shaped on SG-295 (`docs/packets/SG-295-deploy-rider-candidate-state-migration.md`, rated 97).

## Why this exists

SG-385 (rated 93, `docs/worklogs/SG-385_report.md`) built the `asset_kind` side table, `refresh_asset_kind` at four writers, and an insert-only backfill command. It is not deployed: live is `release-sg382` (`docs/releases/2026-12-05-sg382.md`), schema head `20261102_sg279_candidate_state`. SG-385's gate ended **847 passed / 2 failed** on two head-pinned tests (I81); SG-387 fixed them and ran the gate green. The new migration `backend/alembic/versions/20261205_sg385_asset_kind.py` **only creates the empty `asset_kind` table and the index `ix_asset_kind_module`**; it writes no row (the backfill is the later B2 slice, not here). **Alembic runs non-transactionally here** (`docs/worklogs/SG-279_rehearsal.log:2`), so an interrupted run can leave the table without its index and the revision unstamped. **And the migration's `upgrade()` returns early when `asset_kind` already exists** (`20261205_sg385_asset_kind.py:29-30`), so a plain re-run after such an interruption would stamp the head **without the index**. That is why S2 restores and never retries.

After the start, the table fills only when an item is written (`asset_service.py:86,128`, `candidates.py:968`, `expiry_tracker.py:650`), not at startup (`UNVERIFIED — my reading of the four call sites`; G5's census measures it).

## Recovery states — these bind every goal, and they win over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the backend is stopped | Stop. The app was never touched |
| **S1** | Backend stopped, migration command not started | **Start the previous image** by the override below. Nothing changed |
| **S2** | Migration command started, new image not started; an `asset_kind` table without its index, or the revision still old, counts | Restore the G4 backup, verify it as in G3, start the previous image |
| **S3** | New image started; writers may have run | **No restore, no retry, no restart.** Leave things as they are and report at once. A restore is the owner's decision |
| **S4** | A recovery step itself failed or was denied | Leave the app **stopped**, report outcome `UNKNOWN`, no further attempt |

**Starting the previous image (S1, S2):** write `output/SG-386r2-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg382`, then `docker compose -f docker-compose.yml -f output/SG-386r2-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. It keeps the compose file's mounts, ports, `env_file` and healthcheck. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.** A denial in S0 changes nothing. A denied live stop leaves the app running, which is S0. A denial in S1 or S2 during a recovery step is S4.

**Time guard:** do not start G4 if more than **900 s** have elapsed since your start by your stamps; report and stop, as S0. A partial slice with a receipt is a success.

## G0 — Preflight, and the gate this build rests on (no live action)

Copy these lines exactly, then `date +%s`:

```
mkdir -p output/SG-386r2-scratch/docker-config output/SG-386r2-scratch/db
export DOCKER_CONFIG="$PWD/output/SG-386r2-scratch/docker-config"
export TMPDIR="$PWD/output/SG-386r2-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-386r2/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-386r2/
docker version
curl -s -o /dev/null -w '%{http_code}
' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. **`date +%s` at the start of every goal, quoted**; the report computes each phase's seconds from them. **Run every command from the repository root.** Scratch stays in `output/SG-386r2-scratch/`; **never `/tmp`, for anything, including `curl -o`** (the lane denies it), removed by exact path at the end; never touch `output/` itself or `output/dispatch`.

**The gate this build rests on:** `docs/worklogs/SG-387_report.md` ends `Verification: PASS` and its gate log `docs/worklogs/SG-387_gate.log` shows 0 failed — **pytest prints no `failed` count when it is zero, so a summary of `849 passed, 2 deselected` with no `failed` is 0 failed**; quote both lines. Take SG-387's report commit from `git log --format=%H -1 -- docs/worklogs/SG-387_report.md`; `git diff --name-only <that commit>..HEAD` lists only `STATE.md` and paths under `docs/` (the Architect's audit and records); quote it. **Anything else — a red or missing SG-387, or a code path changed since — is a STOP in S0.** You do not run the suite here.

## G1 — Pre-state and the previous image, changing nothing live

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-12-05-sg382.md`:** container `1a3f9c25…`, image `81b56ebd…` tagged `storagegenie-backend:release-sg382`, head `20261102_sg279_candidate_state`, restart count 0, mounts `/data/db` and `/data/storage` only. `docker inspect` only with `--format` and named fields. A different running image you cannot account for, or a restart, is a STOP in S0.
- `storagegenie-backend:release-sg382` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-386r2-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- `git check-ignore -v data/db/SG-386r2-backup-probe.db` proves the backup path is ignored by `data/db/*.db` (`PG-SC-10`); otherwise STOP.
- **`output/` is not in `.gitignore`, and your scratch will hold copies of the owner's data.** Stage only by exact path, never `git add -A` or `git add .`; remove the scratch before your report commit. Do not pass `--user` to scratch containers; files they write are removable, or go through a throwaway `busybox` container (`--network none`) by exact path.
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights. `docker compose stop` on the live service cannot be proven in advance; that is accepted.
- **Never `find /data -newer` or any listing as proof of absence** (I72).

## G2 — Build the new image, no recreate

One `docker compose build backend`, rc 0; the running container is untouched. Record the new image id and where `storagegenie-backend:latest` points before and after; re-check `release-sg382` still resolves to the running image after the build.

**Runtime diff** between the running image and the new one, over the whole served `/app` tree. **Derive the expected set yourself:** `git diff --name-only release-2026-12-05-sg382..HEAD -- backend/` — my expectation, labelled: `alembic/versions/20261205_sg385_asset_kind.py`, `app/models/__init__.py`, `app/models/asset_kind.py`, `app/plugins/expiry_tracker.py`, `app/services/asset_kind.py`, `app/services/asset_service.py`, `app/services/candidates.py`, `app/services/effective_kind.py`, `scripts/backfill_asset_kind.py`, `scripts/backup_restore_drill.py`, `scripts/drill_seed.py`, plus `tests/` files only if the image ships `tests/` (say which). `static/` byte-identical (no frontend change since `release-sg382`); the two `.woff2` identical. **Any measured source file (`.py`, `alembic.ini`, `pyproject.toml`, `requirements.lock`) outside the derived set is a STOP in S0**; a differing generated file (`.pyc`, `*.egg-info`, anything under `static/`) is a finding to report with both hashes, not a STOP (SG-382 measured `static/` reproducible: served JS equal to a local build). To hash the new image's tree before any start, this command is authorised: `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port. The same for the running image's id. Evidence files hold changed paths with both hashes, not full-tree dumps.

## G3 — Live inventory, read-only, then rehearse on copies while the app keeps running

**Inventory.** Open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Record: `journal_mode`; every row of `sqlite_master` (type, name, tbl_name, sql); the table and view list **enumerated** with `type IN ('table','view')`; every table's count; the Alembic revision; `-wal` and `-shm` presence (by `test -e` on those two named paths only — never a directory listing or `find`). Name diff against `docs/worklogs/SG-382_census.txt`, a reason per difference (expected: none), written to `docs/worklogs/SG-386r2_census.txt`. **`asset_kind` must not exist live; if it does, STOP in S0.**

**Reference.** Build a reference database in scratch by running the migrations to `20261102_sg279_candidate_state` with the **new image** and scratch `DATABASE_URL`. Compare whole `sqlite_master`, whitespace normalised. **Any difference in any object is a STOP in S0**, reported verbatim; object definitions hold no owner data.

**Rehearsal.** All copies live under `output/SG-386r2-scratch/`. **They hold the owner's real data: never print a name, id or field value; counts and hashes only.** Script and output: `docs/worklogs/SG-386r2_rehearse.py` (no data; start from `docs/worklogs/SG-295_rehearse.py`) and `docs/worklogs/SG-386r2_rehearsal.log`. Take a copy of the live database with **SQLite's backup API** in a one-shot container with `data/db` mounted read-only (SG-295 proved this). Each step starts from a fresh file copy of it.

1. **Upgrade on real data:** the new image upgrades a copy to head. Compare with the copy before: the only new objects are table `asset_kind` and index `ix_asset_kind_module`; every other object's definition and every table count unchanged; `asset_kind` count 0; `integrity_check`, `foreign_key_check`; `PRAGMA foreign_key_list(asset_kind)` shows `asset` (CASCADE) and `assertion` (SET NULL). Revision `20261205_sg385_asset_kind`.
   **Then the write path:** on that upgraded copy, in a one-shot **new-image** container under the same rules as step 4, open a session, take the first `asset` row by `rowid`, call `refresh_asset_kind(db, asset)` (`backend/app/services/asset_kind.py:28`), flush, and print only: `asset_kind` count (expected 1) and whether `kind` is non-empty; then **roll back** and show the count is 0 again. No id or value printed.
2. **Interrupted migration:** run the real migration with a one-shot wrapper that kills the process with `os._exit` after `create_table` and before `create_index`, as SG-280 did at its point. **Report the damaged state that landed:** expected `asset_kind` present, `ix_asset_kind_module` absent, revision still old, exit code non-zero. **If it did not land, the rehearsal proves nothing: STOP.** Then, **on that damaged copy only**, run a plain `alembic upgrade head` once and report: revision, index present or absent. Expected, my reading: the revision moves to head and the index stays absent — the reason S2 restores. Either result is reported, not a STOP.
3. **Restore by the exact S2 procedure** on a fresh damaged copy: replace it with the backup copy, removing any `-wal` and `-shm` beside it. Prove: hash equal to the backup, `integrity_check`, `foreign_key_check`, revision `20261102_sg279_candidate_state`, all table counts.
4. **The previous image runs on it:** start `storagegenie-backend:release-sg382` on that restored file, `--network none`, no published port, scratch `STORAGE_ROOT`, no `env_file`, no real storage mount, the image's own user. **From inside it** `GET /v1/health` returns 200 and `GET /v1/households` returns 200 (status codes only). It must actually serve. Stop and remove it by name.
5. **The previous image also runs on the upgraded copy** (step 1's file): same container rules, same two 200s. This is evidence for the owner's S3 choice, not a step you act on.
6. **The check can fail (`PG-EV-01`):** give step 3's verification a deliberately truncated copy and show it refuses.

Any step not as expected (other than step 2's re-run, which is reported either way): **STOP in S0**, app untouched.

## G4 — The live migration, in this order

Before starting, confirm no dispatch-unrelated container uses the file. Then:

1. `docker compose stop backend`; confirm not running, and no restart over 15 s. **State S1.**
2. Backup with SQLite's backup API to `data/db/SG-386r2-backup-<UTC>.db`, retained, not removed by you. Restore it to a scratch path and prove `integrity_check`, `foreign_key_check`, revision and all table counts equal to the stopped live file.
3. `sha256` of the live file. **Now state S2.** One `docker compose run --rm --no-deps backend alembic upgrade head`.
4. Compare: revision `20261205_sg385_asset_kind`; the live `sqlite_master` differs from G3's inventory only by table `asset_kind` and index `ix_asset_kind_module`, with the same text as rehearsal step 1; all table counts equal; `asset_kind` count 0; `integrity_check`, `foreign_key_check`.
5. `docker compose up -d --no-deps --force-recreate backend`. **Now state S3.** New container id, image id, `Cmd`, restart count, health status; measured stop-to-healthy seconds.
6. **Tag what now serves:** `storagegenie-backend:release-sg386` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; `release-sg382`, `release-sg378`, `release-sg373` and every older `release-sg*` and `recovery-sg270` stay.

## G5 — The app answers, and nothing else moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/assets?household_id=<id>&category=food_beverages&limit=5` returns 200 — quote the status code and the number of `items` on the first page only; take the household id from the database and **never print it**. **Never change an item on the live app.** Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter (the access log carries household ids, backlog W10). Census after: the enumerated list equals G3's plus `asset_kind`; every count compared with G3; **`reminder` may rise only as the daily pass's line accounts for; `asset_kind` stays 0 unless an item was written** (say which); any other table moving is reported at once under S3. **State plainly: `asset_kind` is filled by the later B2 backfill slice, not here, and the first live write that fills a row is the owner's.**

## Scope ceiling

- **Written:** `docs/worklogs/SG-386r2*` only in git; `output/SG-386r2-scratch/`; `data/db/SG-386r2-backup-<UTC>.db`; the live schema through the one migration, and the live file through S2's restore if it fires; the one `release-sg386` tag.
- **No product, config, migration, dependency or test byte.** No backfill: **never run `backend/scripts/backfill_asset_kind.py` on any file.** No other service touched. No data repair. Stored photos and files untouched: no real storage mount in scratch containers.
- **Stage only by exact paths**; `git status --short` clean and `git show --stat HEAD` holding only `docs/worklogs/SG-386r2*` for the report commit.
- **Authorised runtimes:** the preflight, `date`, `rg`, the docker and compose commands named here, `curl` to `127.0.0.1`, read-only SQLite on the live file, the rehearsal script on scratch copies, and the git commands in § Report. Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

Preflight and `docker version` **120 s**; build **900 s**; each one-shot **300 s**; stop and start **300 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. Expected ≈800 s (`UNVERIFIED — my estimate`: SG-295's rider shape; SG-382 185 s; SG-386r1 reached G3 at ≈60 s). **At 1100 s by your stamps, start no new goal; finish the state you are in under the recovery table, publish.** The G4 time guard above binds. Downtime expected in tens of seconds; quote the measured stop-to-healthy time (SG-295: 77.9 s). Runtime against budget in the report (`PG-PR-06`).

## Acceptance criteria

- **A1** — Preflight literal; socket-first proven; health 200 start and end; `date +%s` at every goal.
- **A2** — SG-387's PASS line and 0-failed gate line quoted; the diff since its report commit is `STATE.md` and `docs/` only.
- **A3** — G1's pre-state quoted; the rollback override names `release-sg382`; backup path ignored; no rights probe on a real object.
- **A4** — G2: one build; runtime diff equals the derived set (derived list and my expectation both quoted); `static/` identical.
- **A5** — G3: inventory and census name diff written; reference comparison shown, or a STOP with the difference verbatim; the six rehearsal steps in the log — the damaged state named, the re-run result reported, the restore matched by hash, the write path made one row and rolled back, the previous image served health and a read route on the restored and on the upgraded file, the truncated copy refused.
- **A6** — G4's order held, the state named at each step; one stop, one migration, one start; the backup's path and hash reported, its restore proof shown; after the migration only `asset_kind` and its index added, counts equal; the release tag's branch stated.
- **A7** — Health and routes 200; old and new container and image ids quoted; census compared; startup log clean.
- **A8** — No name, id or field value of the owner's in any log or report; no key or `.env` read or printed; no provider; no browser; no backfill; scratch removed by exact path, the removal shown.
- **A9** — `PB-3` vacuity: a failure would look like a red or missing SG-387, a code path changed since it, a file outside the derived set, an object difference, damage that did not land, a hash mismatch, a truncated copy accepted, a count that moved, an `asset_kind` row with no write, a restart loop, a traceback. Say which you checked.
- **A10** — `HEAD` equals `origin/automation` after your push, both hashes quoted; phase seconds from the stamps. The last line is `Verification: PASS`, or `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Report

Destination: `docs/worklogs/SG-386r2_report.md`, evidence beside it (`docs/worklogs/SG-386r2_*`), each evidence file small. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈800 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-386r2`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-386r2 | Report: docs/worklogs/SG-386r2_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure:** the Architect must be able to read the state you left.
