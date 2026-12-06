# SG-388 — B2: fill `asset_kind` for every existing item, rehearsed on a copy, then once on the live database with the app stopped

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes no product, test or schema byte.** It writes only `docs/worklogs/SG-388*`, the scratch path, one retained backup, and the missing `asset_kind` rows in the live database through the existing script.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: the live app database, one approved insert-only write.** `sqlite:////data/db/storagegenie.db`, on the host at `data/db/storagegenie.db`. A declared sensitive surface; this packet is the written plan the owner approved. **Any result other than the expected one, or any step outside this packet, stops the work and returns it to the owner. The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**
**Restart: one stop and one start of the backend container, no recreate, no build.**
**Provider: none.** No key is read or printed, no `.env` is opened or printed by you (the two `docker compose run` commands load it into their container, as SG-386r2's migration run did; that is expected), **no spend**. Scratch containers get no `env_file` and run `--network none`.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority, verbatim:** owner, 2026-12-06: *"After it: the B2 backfill slice (to me first)"*; D58 (`docs/plans/2026-12-05-p2-wardrobe-design.md` § D58: *"fresh backup, restore it to scratch, dry-run the backfill there with zero differences against today's rule, then run live; asset/assertion counts and checksums unchanged"*); owner D62: *"D62 - ok. You are in L3 mode. Proceed"* (`docs/decisions/2026-10-30-session-approvals.md`).

## Why this exists

`release-sg386` (`docs/releases/2026-12-06-sg386.md`) put the `asset_kind` table live, empty. New item writes insert a row; existing items have none. Before any reader moves to the table (W-a2), every item needs its row, equal to today's rule. The tool exists in the serving image (its printed `docker exec` command needs a running app; with the app stopped, the same script runs through `docker compose run`, as SG-386r2's migration did): `backend/scripts/backfill_asset_kind.py` — dry run by default; `--apply` inserts only missing rows in one transaction; never updates a row, never writes `asset` or `assertion`; refuses a live path without `--allow-live`. **The app is stopped for the live write** so the backup equals the state the script reads and no item write can race it (review B2-A).

**Today's rule, two ways (both must agree with every row):** SQL — `effective_kinds_for_ids` (`backend/app/services/effective_kind.py:55`); Python — `kind_and_winner` (`effective_kind.py:81`) with `MODULE_FOR_KIND` (`backend/app/services/asset_kind.py:17`), which also names the winning assertion (`source_assertion_id`).

## Recovery states — these bind every goal, and they win over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the backend is stopped | Stop. The app was never touched |
| **S1** | Backend stopped, the live `--apply` not started | `docker compose start backend`, prove health. Nothing changed |
| **S2** | Live `--apply` started, backend not started | **If `--apply` exited non-zero:** prove `asset_kind` count, `asset`/`assertion` checksums and `integrity_check` equal to G3's pre-apply values (the transaction rolled back), start the backend, report — **no retry**. **If it exited 0 but any G3 after-check fails:** restore the G3 backup by the exact rehearsed procedure, verify as in G2 step 4, start the backend, report |
| **S3** | Backend started | **No restore, no retry, no restart.** Report at once. A restore is the owner's decision |
| **S4** | A recovery step itself failed or was denied | Leave the app **stopped**, report outcome `UNKNOWN`, no further attempt |

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.** A denied live stop leaves the app running, which is S0. A denial during a recovery step is S4.

**Time guard:** do not start G3 if more than **900 s** have elapsed by your stamps; report and stop, as S0. **At 1100 s start no new goal**; finish the state you are in under the table above, publish.

## G0 — Preflight (no live action)

Copy these lines exactly, then `date +%s`:

```
mkdir -p output/SG-388-scratch/docker-config output/SG-388-scratch/db
export DOCKER_CONFIG="$PWD/output/SG-388-scratch/docker-config"
export TMPDIR="$PWD/output/SG-388-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-388/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-388/
docker version
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. **`date +%s` at the start of every goal, quoted.** **Run every command from the repository root.** Scratch stays in `output/SG-388-scratch/`; **never `/tmp`, for anything, including `curl -o`**; removed by exact path at the end; never touch `output/` itself or `output/dispatch`.

- **Pre-state, hypotheses from `docs/releases/2026-12-06-sg386.md`:** container `c40fb667…`, image `dc03738b…` = `storagegenie-backend:release-sg386`, restart count 0, mounts `/data/db` and `/data/storage` only. `docker inspect` only with `--format` and named fields. A different image or a restart is a STOP in S0.
- The script in the serving image equals the repo's: `sha256sum` of `/app/scripts/backfill_asset_kind.py` (one-shot `docker run --rm --network none --entrypoint sh storagegenie-backend:release-sg386 -c 'sha256sum /app/scripts/backfill_asset_kind.py'`) equals `sha256sum backend/scripts/backfill_asset_kind.py`; otherwise STOP in S0.
- `git check-ignore -v data/db/SG-388-backup-probe.db` proves the backup path is ignored (`PG-SC-10`).
- **`output/` is not in `.gitignore`, and your scratch will hold copies of the owner's data.** Stage only by exact path, never `git add -A` or `git add .`. Do not pass `--user` to scratch containers.
- **No rights probe on any real object** (`PG-PR-01`). **Never `find /data -newer` or any listing as proof of absence** (I72).

## G1 — The parity check, written and proven able to fail (scratch only)

Write `docs/worklogs/SG-388_parity.py` (no data in it). Run inside a one-shot `storagegenie-backend:release-sg386` container (`--network none`, no `env_file`, no real storage mount, `DATABASE_URL` and `STORAGE_ROOT` set to the scratch file and a scratch folder, the file's folder mounted), on a named file. It prints **counts only, never an id or value**:

- `assets`, `asset_kind_rows`, `assets_without_row`, `rows_without_asset`;
- per asset with a row: **(a)** row `kind` vs SQL `effective_kinds_for_ids`; **(b)** row `kind`, `module`, `source_assertion_id` vs Python `kind_and_winner` + `MODULE_FOR_KIND`; **(c)** SQL vs Python kind for every asset, row or not — each as a mismatch count;
- `sha256` over `asset` and over `assertion`, all columns, rows ordered by `id`; `integrity_check`; `foreign_key_check` count; Alembic revision.

**It can fail (`PG-EV-01`):** on a scratch copy prepared as in G2, after the backfill, change one row's `kind` to a wrong value, and separately one row's `source_assertion_id` to NULL where the rule names a winner — show each makes the right mismatch count 1; discard that copy.

## G2 — Rehearse on a copy while the app keeps running

Script and log: `docs/worklogs/SG-388_rehearse.py` (start from `docs/worklogs/SG-386r2_rehearse.py`), `docs/worklogs/SG-388_rehearsal.log`. **The copies hold the owner's real data: counts and hashes only.**

1. A copy of the live database with **SQLite's backup API** in a one-shot container with `data/db` mounted read-only (SG-386r2 proved this on this WAL file). Parity on it: expected `assets_without_row` = `assets` − `asset_kind_rows` (rows may already exist from item writes since the deploy), (a)(b) 0 on existing rows, **(c) 0**.
2. On that copy, in a one-shot `release-sg386` container: `python /app/scripts/backfill_asset_kind.py --db <copy>` (dry run) — quote its counts by module and kind (kind names are taxonomy words, not owner data; quote them) and that it wrote nothing (copy hash unchanged). Then `--apply` → `inserted` equals the dry run's missing count; then `--apply` again → `inserted=0`.
3. Parity after: `assets_without_row` 0, `rows_without_asset` 0, **(a) (b) (c) all 0**, `asset`/`assertion` checksums equal to step 1, integrity ok, FK 0.
4. **The restore works:** take the step-1 backup copy as "the backup", replace a damaged copy with it (removing any `-wal`/`-shm`), prove hash equal to the backup, integrity ok, FK 0, counts equal; a deliberately truncated copy is refused.

**Any mismatch in step 1(c) or step 3 is a STOP in S0**, with the mismatch counts by check (a)/(b)/(c) and, for each, the kind names involved — never an id. That is the evidence that the rule and the table would disagree.

## G3 — The live backfill, in this order

0. `docker compose config --images` names the backend image, and that tag resolves to `dc03738b…` (= `release-sg386`, the serving image); otherwise STOP in S0 — **`docker compose run` must never build**. The script does not open `STORAGE_ROOT`; the compose run's storage mount is untouched by it.
1. Census before (read-only, enumerated `type IN ('table','view')`, every count) and parity on the live file (read-only, on a byte copy if WAL sits in a read-only mount).
2. `docker compose stop backend`; confirm not running, no restart over 15 s. **State S1.**
3. Backup with SQLite's backup API to `data/db/SG-388-backup-<UTC>.db`, retained, not removed by you; restore it to scratch and prove integrity, FK, revision and all counts equal to the stopped live file; its parity numbers equal step 1's. `sha256` of the live file.
4. Dry run on the live file: `docker compose run --rm --no-deps backend python scripts/backfill_asset_kind.py --db /data/db/storagegenie.db --allow-live` — its missing count equals step 3's `assets_without_row`; the live file's hash is unchanged.
5. **Now state S2.** One `docker compose run --rm --no-deps backend python scripts/backfill_asset_kind.py --db /data/db/storagegenie.db --apply --allow-live`. Quote `inserted`.
6. After-checks on the live file (parity, read-only): `inserted` equals step 4's count; `assets_without_row` 0; `rows_without_asset` 0; **(a)(b)(c) 0**; `asset`/`assertion` checksums equal to step 3; integrity ok, FK 0; revision unchanged. A second dry run says `missing asset_kind rows=0`.
7. `docker compose start backend`. **Now state S3.** Container id (expected unchanged, `c40fb667…`), image id, restart count, health; measured stop-to-healthy seconds.

## G4 — The app answers, and nothing else moved

`/v1/health` six times; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/assets?household_id=<id>&category=food_beverages&limit=5` → 200 and the number of items on the first page (household id from the database, **never printed**); **never change an item on the live app.** Startup log **by named lines only** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`. Census after: the same enumerated list as G3 step 1; **`asset_kind` rose by exactly `inserted`; `reminder` may rise only as the daily pass's line accounts for; any other table moving is reported at once under S3.**

## Scope ceiling

- **Written:** `docs/worklogs/SG-388*` only in git; `output/SG-388-scratch/`; `data/db/SG-388-backup-<UTC>.db`; in the live database, only the missing `asset_kind` rows, through the one `--apply` (and the live file through S2's restore if it fires).
- **No product, config, schema, migration, dependency or test byte. No build, no recreate, no image tag.** No other service touched. No repair of any row: a mismatch is reported, never fixed. Stored photos and files untouched.
- **Stage only by exact paths**; `git status --short` clean and `git show --stat HEAD` holding only `docs/worklogs/SG-388*` for the report commit.
- **Authorised runtimes:** the preflight, `date`, `rg`, the docker and compose commands named here, `curl` to `127.0.0.1`, read-only SQLite on the live file, `ls`, `grep`, `sha256sum`, the parity and rehearsal scripts and the backfill script on scratch copies, the named live backfill commands (G3 steps 4–6: dry run, apply, second dry run), and the git commands in § Report. Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

Preflight and `docker version` **120 s**; each one-shot **300 s**; stop and start **300 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. Expected ≈400 s (`UNVERIFIED — my estimate`: SG-386r2 took 319 s for a larger rehearsal). Downtime expected under a minute (SG-386r2: 37 s with a recreate). Runtime against budget in the report (`PG-PR-06`).

## Acceptance criteria

- **A1** — Preflight literal; socket-first; health 200 start and end; `date +%s` at every goal.
- **A2** — Pre-state quoted; the served script's hash equals the repo's; backup path ignored; no rights probe.
- **A3** — Parity script prints counts only; each planted mismatch shown counted.
- **A4** — Rehearsal: (c) 0 before; dry run wrote nothing; apply count equals dry run; second apply 0; after-parity all 0; checksums equal; restore matched by hash; truncated copy refused.
- **A5** — Live: order held, state named at each step; one stop, one apply, one start; backup path and hash, its restore proof; dry-run count = `inserted`; after-parity all 0; `asset`/`assertion` checksums unchanged; second dry run 0.
- **A6** — Health and routes 200; container and image ids before and after; census: only `asset_kind` moved, by `inserted`; startup log clean.
- **A7** — No name, id or field value of the owner's in any log or report; no key or `.env`; no provider; no browser; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a served script that differs, a parity check that cannot count a planted mismatch, a SQL/Python disagreement, a dry run that wrote, a second apply that inserted, a checksum that moved, a count that moved beyond `inserted`, a restart loop, a traceback. Say which you checked.
- **A9** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or `Verification: STOPPED in S<n> — <check> = <value>`, or `FAIL`.

## Report

Destination: `docs/worklogs/SG-388_report.md`, evidence beside it (`docs/worklogs/SG-388_*`), each evidence file small. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It gives engine elapsed against ≈400 s, every phase's seconds, the state reached, the counts before and after, and one line per constraint.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-388`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-388 | Report: docs/worklogs/SG-388_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
