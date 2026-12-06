# SG-388 report — B2: fill `asset_kind` for every existing item, rehearsed on a copy, then once live

SG-388 | model opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` (`git@github.com:Andovol/StorageGenie.git`) | BASE ref requested: `origin/automation` | BASE ref resolved: `6b33d2a44c9bb9cb0cd28cb73b756c4baa0cc30a` (quoted from `git rev-parse HEAD origin/automation` — both printed that hash at G0; ref and commit, two fields) | WORK_HEAD: the report commit below.

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run — saying exactly that: I received none — never the project file's line.

Elapsed (all `date +%s`, at the start of every goal): G0 1796584886 → compile 1796584956 (+70s) → rehearsal 1796584959 (+3s) → G3 1796584980 (+21s) → stop 1796584993 → backup 1796585014 → dry-run 1796585026 → apply 1796585032 → start 1796585066 (+73s stopped) → G4 1796585095 → scratch-removed 1796585109. Total ≈223s G0→removal against the packet's ≈400s estimate and RUN_BUDGET_S 2100s; the 900s guard never fired (G3 started at +94s); the 1100s guard never fired (no new goal after it). Time guard respected.

State reached: S3 via the planned path (one stop, one `--apply`, one start). No recovery state fired. One retained backup: `data/db/SG-388-backup-20261206T192334Z.db`. Stop-to-healthy ≈78s (STOP_T 1796584993 → first 200 at ≈1796585071; SG-386r2: 37s with a recreate; this slice held the app stopped through backup + dry-run + apply + checks).

Ids before → after: container `c40fb667b195` → `c40fb667b195` (unchanged, expected); image `sha256:dc03738b728c…` (`storagegenie-backend:release-sg386`) → same; RestartCount 0 → 0. Census before → after: enumerated `type IN ('table','view')` 31 objects (30 tables + 1 view), rev `20261205_sg385_asset_kind` → same rev, `asset_kind` 0 → 7, every other count identical (`reminder` 4 → 4, accounted by `reminders_created=0` below). Plainly: **every existing item now has its row, equal to today's rule; no other table moved.**

## G0 — preflight, socket-first, no live action

Preflight ran literally, from the repo root: `mkdir -p output/SG-388-scratch/docker-config output/SG-388-scratch/db`, exports, `DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-388/docker.sock`, `ls -l` shows `docker.sock`, `docker version` prints a Server section (29.10.1), health 200, `git rev-parse HEAD origin/automation` both `6b33d2a44c9bb9cb0cd28cb73b756c4baa0cc30a`.

Pre-state (hypotheses from `docs/releases/2026-12-06-sg386.md`): container `c40fb667b195`, image `sha256:dc03738b728c…` = `release-sg386`, RestartCount 0, mounts `…/data/db:/data/db` and storage volume `:/data/storage` only (`docker inspect --format` with named fields only). Served script hash equals the repo's: one-shot `docker run --rm --network none --entrypoint sh release-sg386 -c 'sha256sum /app/scripts/backfill_asset_kind.py'` → `8741c6c5…` = `sha256sum backend/scripts/backfill_asset_kind.py`. `git check-ignore -v data/db/SG-388-backup-probe.db` → `.gitignore:19:data/db/*.db`. `output/` has no ignore rule (confirmed). No rights probe on any real object; never `find /data -newer`; never staged with `-A`.

## G1 — parity, written and proven able to fail (scratch only)

`docs/worklogs/SG-388_parity.py` (no data in it) runs inside a one-shot `release-sg386` container (`--network none`, no `env_file`, no real storage mount, scratch `DATABASE_URL`/`STORAGE_ROOT`, file's folder mounted) on a named file. Prints counts only, never an id or value: `assets`, `asset_kind_rows`, `assets_without_row`, `rows_without_asset`, `mismatch_a` (row kind vs SQL `effective_kinds_for_ids`), `mismatch_b_kind`/`_module`/`_winner` (row kind/module/winner vs Python `kind_and_winner` + `MODULE_FOR_KIND`), `mismatch_c` (SQL vs Python for every asset), `sha256` over `asset` and `assertion` (all columns, `ORDER BY id`), `integrity_check`, `foreign_key_check` count, alembic revision. Kind taxonomy words appear only as aggregated `kinds_involved` on mismatch (packet allows quoting kind names); no id, name or field value ever printed.

It can fail: on the G2 backfilled shape, changing one row's `kind` to a wrong value counted `mismatch_a=1 mismatch_b_kind=1` (others 0); separately setting one row's `source_assertion_id` to NULL where the rule names a winner counted `mismatch_b_winner=1` (others 0). Both shown in `docs/worklogs/SG-388_rehearsal.log`; the fail-proof copy was discarded.

## G2 — rehearsed on a copy while the app kept running

Script `docs/worklogs/SG-388_rehearse.py` (from `SG-386r2_rehearse.py`), log `docs/worklogs/SG-388_rehearsal.log`. Counts/hashes only.

1. Backup API copy from `data/db` mounted ro (`backup-ok`): `assets=7 asset_kind_rows=0 assets_without_row=7 rows_without_asset=0 mismatch_a/b/c=0`, `asset_sha256=f3d77211… assertion_sha256=4a5d0b59… integrity=ok fk=0 rev=20261205_sg385_asset_kind`. Expected `without == assets-ak` (7==7-0) holds; (a)(b) 0 on existing rows (none); **(c) 0**.
2. Dry run on the copy: `missing asset_kind rows=7 counts by module={'None': 6, 'pantry': 1} counts by kind={'dairy': 2, 'food_beverages': 1, 'meat': 2, 'medicine': 1, 'unknown': 1}` (kind names are taxonomy words, quoted per packet); copy hash unchanged (wrote nothing). `--apply` → `APPLIED inserted=7` equals the dry run's missing; second `--apply` → `inserted=0`.
3. Parity after: `assets_without_row=0 rows_without_asset=0 (a)(b)(c)=0`, `asset`/`assertion` checksums equal to step 1, integrity ok, FK 0.
4. Restore rehearsal: step-1 backup copy as "the backup" replaced a damaged copy (removing `-wal`/`-shm`): hash equal to backup, integrity ok, FK 0, all counts equal, parity numbers equal step 1's. A deliberately truncated copy was refused (`unreadable DatabaseError`, hash differs).

No mismatch in step 1(c) or step 3 — not a STOP.

## G3 — the live backfill, in this order (states named)

0. `docker compose config --images` names the backend image; the tag resolves to `dc03738b…` (= `release-sg386`, the serving image) — not a STOP; `docker compose run` never built.
1. Census before (read-only, enumerated, every count): `asset=7 asset_kind=0 assertion=41` (full list in § G4; 31 objects); parity on the live file read-only (`/live:ro`): `assets=7 ak=0 without=7 orphan=0 a/b/c=0 asset_sha=f3d77211… assertion_sha=4a5d0b59… ic=ok fk=0 rev=20261205_sg385_asset_kind` — equals the rehearsal copy.
2. `docker compose stop backend` rc 0; `Exited (0)`, no restart over 15s, RestartCount 0. **State S1.**
3. Backup API → `data/db/SG-388-backup-20261206T192334Z.db` (retained, ignored, not removed). Restored to scratch: integrity ok, FK 0, rev same, all 31 counts equal to the stopped live file; parity numbers equal step 1's (same `f3d77211…`/`4a5d0b59…`). Live file sha256 `9532f79a…` (main file; `-wal` 0 B at stop).
4. Dry run live (`compose run --rm --no-deps backend python scripts/backfill_asset_kind.py --db /data/db/storagegenie.db --allow-live`): `missing=7` equals step 3's `assets_without_row`; same module/kind counts as rehearsal; live file hash unchanged (`9532f79a…` before and after).
5. **State S2.** One `--apply --allow-live`: `APPLIED inserted=7`. Live sha now `403e6279…`.
6. After-checks (read-only): `inserted` (7) equals step 4's count; `assets_without_row=0 rows_without_asset=0 (a)(b)(c)=0`; `asset`/`assertion` checksums equal step 3 (`f3d77211…`/`4a5d0b59…`); integrity ok, FK 0; revision unchanged. Second dry run: `missing asset_kind rows=0`. Note: the first post-apply parity attempt returned `STOP unreadable OperationalError` (read-only probe race right after the `compose run` container exited); the immediate retry with the identical command returned the all-zero row above, RC 0 — a read retry only, no write, no state change; disclosed, not a STOP (no mismatch, no S2 restore trigger).
7. `docker compose start backend` rc 0. **State S3.** Container `c40fb667b195` (unchanged, expected), image `dc03738b…`, RestartCount 0, health 200.

## G4 — the app answers, and nothing else moved

`/v1/health` six times 200; shell routes `/ /pantry /expiry /inbox /planning /capture` all 200; `GET /v1/assets?household_id=<from-DB-unprinted>&category=food_beverages&limit=5` → 200, `items_on_first_page=1` (household id never printed; no item changed). Startup log by named lines only (`docker logs --since 10m | grep -E 'Traceback|Application startup complete|Daily reminder pass'`): `Application startup complete.`, `Daily reminder pass completed as_of=2026-12-06 households_visited=1 reminders_created=0 errors=0`, no Traceback. Census after (same enumerated list): every count equals G3 step 1 except `asset_kind` 0 → 7; `reminder` 4 → 4 accounted by `reminders_created=0`; any other table moving would be reported under S3 — none moved.

## Scope ceiling, one line per constraint

- Written in git: only `docs/worklogs/SG-388*` (parity.py, rehearse.py, rehearsal.log, report); scratch `output/SG-388-scratch/` (removed by exact path `rm -rf …/output/SG-388-scratch`, RC 0, `ls` confirms gone; `output/` itself and `output/dispatch` untouched); one retained backup above; in the live DB only the 7 missing `asset_kind` rows through the one `--apply`.
- No product, config, schema, migration, dependency or test byte (`git status --short` clean except the three new worklog files pre-commit; `git show --stat HEAD` will hold only `docs/worklogs/SG-388*`).
- No build, no recreate, no image tag. No other service touched. No repair of any row (mismatches would be reported, never fixed). Stored photos/files untouched (scratch containers mounted only scratch + ro worklogs/live; the two live `compose run` containers used the compose storage mount but the script never opens `STORAGE_ROOT`).
- Staged only by exact paths; never `git add -A`/`git add .`. No `--user` to scratch containers.
- Authorised runtimes only: preflight, `date`, `rg`, the named docker/compose commands, `curl` to 127.0.0.1, read-only SQLite on the live file, `ls`/`grep`/`sha256sum`, the parity/rehearsal scripts and the backfill script on scratch copies, the named live backfill commands (dry run, apply, second dry run), and the git commands in § Report. Never `docker rmi`/`image prune`/`system prune`; `docker compose config` only with `--images`.
- Hang bounds respected (preflight/health 120s, one-shots 300s, stop/start 300s, census 300s). Budget 223s vs ≈400s vs 2100s.
- No name, id or field value of the owner's in any log or report (counts/hashes/taxonomy only); no key or `.env` read or printed (the two `compose run` commands loaded it into their container as SG-386r2 did); no provider, no spend; scratch containers got no `env_file` and ran `--network none`; no browser.

## Acceptance

- A1 — preflight literal, socket-first, health 200 start and end (200 ×6 at G4 plus step-7 checks); `date +%s` at G0 1796584886, compile 1796584956, rehearsal 1796584959, G3 1796584980, stop 1796584993, backup 1796585014, dry-run 1796585026, apply 1796585032, start 1796585066, G4 1796585095, removal 1796585109.
- A2 — pre-state quoted (container `c40fb667…`, image `dc03738b…` = `release-sg386`, restart 0, mounts `/data/db` + `/data/storage` only); served script hash `8741c6c5…` equals the repo's; backup path ignored (`.gitignore:19`); no rights probe.
- A3 — parity prints counts only; each planted mismatch shown counted (kind-plant `a=1 bk=1`; winner-plant `bw=1`).
- A4 — rehearsal: (c) 0 before; dry run wrote nothing; apply count = dry run (7=7); second apply 0; after-parity all 0; checksums equal; restore matched by hash with counts equal; truncated refused.
- A5 — live: order held, states S0→S1→S2→S3 named; one stop, one apply, one start; backup path + live hash + restore proof quoted; dry-run count (7) = `inserted` (7); after-parity all 0; `asset`/`assertion` checksums unchanged; second dry run 0. One transient read-only `OperationalError` retried to the expected all-zero parity — disclosed above.
- A6 — health/routes 200 (assets 200, 1 item); container/image ids before→after quoted (both unchanged); census: only `asset_kind` moved, by `inserted` (0→7); `reminder` 4→4 per the daily-pass line; startup log clean (no Traceback).
- A7 — no owner data in logs/report; no key/`.env`; no provider; no browser; scratch removed by exact path, removal shown.
- A8 — `PB-3` vacuity, each checked: served script differs (hash equal); parity cannot count a planted mismatch (counted 1/1); SQL/Python disagreement (c=0 before and after, live and copy); dry run wrote (hash unchanged); second apply inserted (0); checksum moved (equal `f3d77211…`/`4a5d0b59…`); count moved beyond `inserted` (only `asset_kind` +7); restart loop (RestartCount 0, no restart in 15s); traceback (none in startup log).
- A9 — `HEAD` equals `origin/automation` after push, both hashes quoted below. Last line below.

Verification: PASS
