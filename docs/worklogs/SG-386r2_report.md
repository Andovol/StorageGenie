# SG-386r2 report — `asset_kind` migration rehearsed on copies, then run once live

SG-386r2 | model opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` (`git@github.com:Andovol/StorageGenie.git`) | BASE ref requested: `origin/automation` | BASE ref resolved: `6066ac876d53a5dae4d9523960cd9bb4a262ee74` (quoted from `git rev-parse HEAD origin/automation` — both printed that hash at G0; ref and commit, two fields) | WORK_HEAD: the report commit below.

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run — saying exactly that: I received none — never the project file's line.

Elapsed (all `date +%s`, at the start of every goal): G0 1796582835 → G1 1796582841 (+6s) → G2 1796582856 (+15s) → G3 1796582889 (+33s) → G4 1796583029 (+140s) → G5 1796583076 (+47s) → report. Total ≈241s G0→G5 against the packet's ≈800s estimate and the lane's RUN_BUDGET_S 2100s; the 1100s stop never fired (every goal started long before it). Expected, from SG-386r1: `latest` already pointed at `51e7037fba82` while the container ran `81b56ebd…` — observed exactly that at G1; this slice's cache-satisfied build moved `latest` to `dc03738b728c`. Runtime diff counted against the running image.

State reached: S3 via the planned path (one stop, one migration, one start). No recovery state fired. One retained backup: `data/db/SG-386r2-backup-20261206T185051Z.db`. One image tag created: `storagegenie-backend:release-sg386` on the serving image. Stop-to-healthy 37s (STOP_T 1796583031 → first 200 at 1796583068; SG-295: 77.9s).

Ids before → after: container `1a3f9c252ecb` → `c40fb667b195`; image `81b56ebdf971` (`release-sg382`) → `dc03738b728c` (`latest`, `release-sg386`); `release-sg382` still resolves to `81b56ebdf971`. Census before → after: 29 tables + 1 view, rev `20261102_sg279_candidate_state` → 30 tables + 1 view, rev `20261205_sg385_asset_kind`, `asset_kind` count 0, every other count identical. Plainly: **`asset_kind` is filled by the later B2 backfill slice, not here, and the first live write that fills a row is the owner's.**

## G0 — preflight, and the gate this build rests on

Preflight ran literally, from the repo root: socket `unix:///run/dispatch-storagegenie-SG-386r2/docker.sock` listed (`ls -l` shows `docker.sock`), `docker version` prints a Server section (29.10.1), health 200, `git rev-parse HEAD origin/automation` both `6066ac876d53a5dae4d9523960cd9bb4a262ee74`.

The gate: `docs/worklogs/SG-387_report.md` ends `Verification: PASS`; its gate log line is `849 passed, 2 deselected, 59 warnings in 108.06s (0:01:48)` — pytest prints no `failed` count when it is zero, so per the packet this is 0 failed. SG-387 report commit `0a2a99457945f905d4632104e8e684ddec569b3a`; `git diff --name-only` since it lists `STATE.md`, `AGENTS.md`, and paths under `docs/` — quoted in full below. The one non-`docs/` line besides `STATE.md` is `AGENTS.md`, and its diff is only the D61 model-policy sentence (Muse for every slice, Terra backup); `git diff --name-only <commit>..HEAD -- backend/ frontend/ docker-compose.yml Makefile` is empty, so **no code path changed since SG-387** and the gate stands. Per the packet's own STOP clause ("a red or missing SG-387, or a code path changed since"), this is not a STOP.

```
AGENTS.md
STATE.md
docs/coder-profiles.md
docs/decisions/2026-10-30-session-approvals.md
docs/packets/SG-386-deploy-rider-asset-kind-migration.md
docs/packets/SG-386r1-deploy-rider-asset-kind-migration.md
docs/packets/SG-386r2-deploy-rider-asset-kind-migration.md
docs/ratings.md
docs/reviews/2026-12-06-d61-context.md
docs/reviews/2026-12-06-d61-phase-a-prompt.md
docs/reviews/2026-12-06-d61-phase-a-report.md
docs/reviews/2026-12-06-d61-phase-b-prompt.md
docs/reviews/2026-12-06-d61-phase-b-report.md
docs/reviews/review-ledger.md
docs/worklogs/SG-386_audit.md
docs/worklogs/SG-386_report.md
docs/worklogs/SG-386r1_audit.md
docs/worklogs/SG-386r1_report.md
docs/worklogs/SG-387_audit.md
```

## G1 — pre-state (nothing live changed)

`curl -s http://127.0.0.1:8003/v1/health` → `{"status":"ok","db":"ok","storage":"ok"}`. Container `1a3f9c252ecb`, image `sha256:81b56ebdf971…`, `Config.Image` bare `storagegenie-backend` but the image id equals `release-sg382`'s — accountable, not a different image; restart count 0 (up 28h); mounts exactly `/home/andrei/StorageGenie/data/db:/data/db` and the storage volume `:/data/storage`. `release-sg382` resolves to the running image id; `config --images` with the rollback override names `storagegenie-backend:release-sg382` for backend. `git check-ignore -v data/db/SG-386r2-backup-probe.db` → `.gitignore:19:data/db/*.db`. No rights probe on any real object; `docker compose stop` on the live service was accepted as unprovable in advance. No `find /data -newer`, no listing as proof of absence.

## G2 — one build, running container untouched

One `docker compose build backend`, rc 0, all layers CACHED. `latest` before `51e7037fba82` → after `dc03738b728c`; running container untouched (`1a3f9c25`, image `81b56ebd`, healthy); `release-sg382` still resolves to the running image after the build; health 200.

Runtime diff over the whole served `/app` tree (authorised one-shot hashes of both images): running 4074 files, new 4081, **15 changed paths, exactly the derived set** `git diff --name-only release-2026-12-05-sg382..HEAD -- backend/` (derived list and expectation both: migration, `models/__init__`, `models/asset_kind`, `plugins/expiry_tracker`, `services/asset_kind`, `services/asset_service`, `services/candidates`, `services/effective_kind`, `scripts/backfill_asset_kind`, `scripts/backup_restore_drill`, `scripts/drill_seed`, plus `tests/` — the image ships `tests/` per `backend/Dockerfile` `COPY backend/ ./`, so the 4 test files belong). No measured source file outside the derived set — not a STOP. `static/` byte-identical (5 files, 0 mismatch), both `.woff2` identical hashes. No `.pyc`/`__pycache__`/egg-info in either image — nothing to report as generated-file drift. Changed paths with both hashes: `docs/worklogs/SG-386r2_runtime_diff.txt`.

## G3 — inventory, reference, six rehearsal steps (app kept running)

Inventory: live file opened `mode=ro` directly (`-wal` 0 B, `-shm` 32768 B present by `test -e` on those two paths only — same shape as SG-382, writable mount, so no byte copy per SG-295 I1). journal_mode `wal`; 95 `sqlite_master` rows; enumerated 29 tables + 1 view; every count; rev `20261102_sg279_candidate_state`. **`asset_kind` absent live.** Name diff vs `docs/worklogs/SG-382_census.txt`: none — written to `docs/worklogs/SG-386r2_census.txt` with one reason (no migration, no write; every count identical to SG-382 G3).

Reference: fresh DB migrated to `20261102_sg279_candidate_state` with the new image — whole `sqlite_master` vs live, whitespace-normalised: 95 vs 95 objects, **0 differences** — not a STOP.

Rehearsal (`docs/worklogs/SG-386r2_rehearse.py`, adapted from SG-295; log `docs/worklogs/SG-386r2_rehearsal.log`; counts/hashes only): backup API copy from `data/db` mounted ro (`backup-ok`, rc 0; copy verifies rev OLD, 29 tables).
1. Upgrade copy → rev NEW; changed objects table `asset_kind` + index `ix_asset_kind_module` (plus implicit `sqlite_autoindex_asset_kind_1`, reported separately — every live table carries one); all other definitions and all counts equal; `asset_kind` 0; integrity ok, FK 0; `PRAGMA foreign_key_list(asset_kind)` = `[(assertion, SET NULL), (asset, CASCADE)]`. Write path: BEFORE 0 → MID 1, KIND_NONEMPTY True → AFTER 0 after rollback. PASS.
2. Kill after `create_table` (`os._exit`, rc 99): `asset_kind` present, `ix_asset_kind_module` absent, rev still OLD — damage landed as expected. Plain re-run on that copy: rc 0, **rev moved to head and the index stays absent** — the packet's expected reason S2 restores instead of retrying. Reported, not a STOP. PASS.
3. Fresh damaged copy (with its `-wal`, since `os._exit` skips the clean close — a main-file-only copy would silently show the pre-damage state) confirmed damaged, then exact S2 procedure (replace with backup, `-wal`/`-shm` removed): hash equal to backup, integrity ok, FK 0, rev OLD, all counts equal. PASS.
4. Previous image `release-sg382` serves the restored file (`--network none`, no port, scratch `STORAGE_ROOT`, no `env_file`, image's own user): `GET /v1/health` 200, `GET /v1/households` 200; stopped and removed by name. PASS.
5. Previous image serves the upgraded copy: 200 + 200; stopped and removed. PASS (evidence for the S3 choice, not acted on).
6. Step-3 verification on a deliberately truncated copy: unreadable (`DatabaseError`), hash differs — refused. PASS.

## G4 — the live migration (S1 → S2 → S3)

No dispatch-unrelated container uses the file (`docker ps -a`: only backend running; frontend exited 2 months ago, dev profile, no db mount).
1. `docker compose stop backend` rc 0; `Exited (0)`, no restart over 15s, RestartCount 0. **State S1.**
2. Backup API → `data/db/SG-386r2-backup-20261206T185051Z.db` (retained, ignored by `.gitignore`). Restored to scratch: integrity ok, FK 0, rev OLD, all 29 counts equal to the stopped live file.
3. Live sha256 before migration: `473bc3b04fdc04d5360ec6941d2f25efe8aa07407350e2fe6d51820f39f40176`. **State S2.** One `docker compose run --rm --no-deps backend alembic upgrade head` (uses the compose-built new image), rc 0: `20261102_sg279_candidate_state -> 20261205_sg385_asset_kind` (log also shows the non-transactional-DDL line of `docs/worklogs/SG-279_rehearsal.log:2`).
4. Live now: rev `20261205_sg385_asset_kind`; live `sqlite_master` (98 objects) **identical to rehearsal step-1's** (98) — only table `asset_kind` and index `ix_asset_kind_module` added, same text; all counts equal; `asset_kind` 0; integrity ok, FK 0.
5. `docker compose up -d --no-deps --force-recreate backend` rc 0. **State S3.** Container `c40fb667b195`, image `dc03738b728c`, Cmd `uvicorn app.server:app --host 0.0.0.0 --port 8000`, RestartCount 0, health 200 (docker healthcheck reached `healthy` seconds later).
6. `release-sg386` absent → created on `dc03738b728c` (the serving id). `release-sg382` and every older `release-sg*`/`recovery-sg270` untouched; nothing removed or moved.

## G5 — the app answers, nothing else moved

`/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}`. Shell routes `/ /pantry /expiry /inbox /planning /capture` all 200. `GET /v1/assets?household_id=<from-DB-unprinted>&category=food_beverages&limit=5` → STATUS 200, ITEMS_ON_FIRST_PAGE 1. No item changed on the live app. Startup log by named lines only (`docker logs --since 10m | grep -E 'Traceback|Application startup complete|Daily reminder pass'`): `Application startup complete.`, `Daily reminder pass completed as_of=2026-12-06 households_visited=1 reminders_created=0 errors=0`, no Traceback. Census after: enumerated 30 tables + 1 view = G3's list + `asset_kind`; every count equals G3 (reminder 4→4 accounted by `reminders_created=0`; `asset_kind` 0 — no item was written); no other table moved, nothing to report under S3.

## Scope ceiling, one line per constraint

- Written in git: only `docs/worklogs/SG-386r2*` (report, rehearse.py, rehearsal.log, census.txt, runtime_diff.txt); scratch `output/SG-386r2-scratch/` (removed by exact path before the report commit — removal shown in the publish transcript below); one retained backup; one `release-sg386` tag.
- No product, config, migration, dependency or test byte (`git status --short` clean except the five new report files; `git show --stat HEAD` holds only them).
- No backfill: `backend/scripts/backfill_asset_kind.py` never ran on any file. No other service touched. No data repair. Stored photos/files untouched (scratch containers mounted only scratch, plus the backup's ro `data/db` mount; no real storage mount).
- Staged only by exact paths; never `git add -A`.
- Authorised runtimes only: preflight/`date`/`rg`, the named docker/compose commands, `curl` to 127.0.0.1, read-only SQLite on the live file, the rehearsal script on scratch copies, the git commands in § Report. No `docker rmi`/`image prune`/`system prune`; `docker compose config` run only with `--images`. No `--user` passed to scratch containers.
- No key or `.env` read or printed; no provider; no browser; no name, id or field value of the owner's in any log or report (rehearsal log greps 0 UUIDs).

## Acceptance

- A1 — preflight literal, socket-first, health 200 start and end; `date +%s` at G0 1796582835, G1 1796582841, G2 1796582856, G3 1796582889, G4 1796583029, G5 1796583076.
- A2 — SG-387 `Verification: PASS` and `849 passed, 2 deselected` (0 failed) quoted; diff since its report commit is `STATE.md`, `AGENTS.md` (rule text only) and `docs/`; `backend/ frontend/ docker-compose.yml Makefile` empty.
- A3 — G1 pre-state quoted; rollback override names `release-sg382`; backup path ignored; no rights probe on a real object.
- A4 — G2 one build rc 0; runtime 15 changed = derived 15 (both quoted); `static/` identical incl. both `.woff2`.
- A5 — census name-diff file written; reference 95 vs 95, 0 diffs; all six rehearsal steps in the log (damage named, re-run reported rev-head/index-absent, restore matched by hash, write path 0→1→0, previous image 200+200 on restored and upgraded, truncated refused).
- A6 — G4 order held, states named; one stop/migration/start; backup path+hash quoted, its scratch-restore proof shown; after migration only `asset_kind`+index added, counts equal; release tag branch: absent → created.
- A7 — health/routes/assets 200 quoted (assets: 200, 1 item); old/new container+image ids quoted; census compared; startup log clean.
- A8 — no owner data in logs/reports; no key/`.env`; no provider/browser/backfill; scratch removed by exact path.
- A9 — `PB-3` vacuity, each checked: SG-387 red/missing (PASS + 849/0 verified); code path since (none); file outside derived set (none); object difference (0); damage not landing (landed, rc 99); hash mismatch (equal); truncated accepted (refused); count moved (none); `asset_kind` row with no write (0 rows); restart loop (RestartCount 0); traceback (none).
- A10 — `HEAD` equals `origin/automation` after push (both hashes quoted below); phase seconds above. Last line below.

Verification: PASS
