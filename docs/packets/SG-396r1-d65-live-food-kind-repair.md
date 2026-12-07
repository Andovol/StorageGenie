# SG-396r1 — D65 live repair (re-scoped by D68): the 3 old `dairy`/`meat` items whose kind is only proposed take the food kind, rehearsed on a copy, then once on the live database with the app stopped

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes no product, test or schema byte.** It writes only `docs/worklogs/SG-396r1*`, the scratch path, one retained backup, and — in the live database, through the shipped script — the repair of the selected items.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: the live app database, one approved write.** `sqlite:////data/db/storagegenie.db`, on the host at `data/db/storagegenie.db`. A declared sensitive surface; this packet is the written plan the owner approved. **Any result other than the expected one, or any step outside this packet, stops the work and returns it to the owner. The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**
**Restart: one stop and one start of the backend container, no recreate, no build.**
**Provider: none.** No key is read or printed, no `.env` is opened or printed by you (the `docker compose run` commands load it into their container, as SG-388's did; that is expected), **no spend**. Scratch containers get no `env_file` and run `--network none`.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority, verbatim:** owner D65: *"D65 - O3"*; owner's word for this slice: D67 (*"D67 - ok"*) and D68 (*(filled in from the owner's reply before dispatch)*). SG-396 stopped in S0 on the selection (`docs/worklogs/SG-396_report.md`, audit `SG-396_audit.md`); this re-run takes its measured selection. Plan `docs/plans/2026-12-07-d65-food-kind-at-source.md` § SG-396r1.

## Why this exists

`release-sg395` (`docs/releases/2026-12-07-sg395.md`) makes every new food import write the kind `food_beverages`. Items imported before it keep the extractor's sub-kind: SG-393 measured the catalog's kind facet as `dairy=2, food_beverages=1, meat=2, medicine=1, unknown=1`. Only `food_beverages` maps to the Pantry module, so the `dairy`/`meat` items would fall outside Pantry in W-a3. The shipped script `backend/scripts/repair_food_kind.py` (built and proven on scratch by SG-394, served by SG-395, hash `07d759a0…`) repairs them: it selects items whose `asset_type` is exactly `dairy` or `meat`, whose `asset_kind.source_assertion_id` is NULL, and that have no **accepted** `asset_type` fact; per item it supersedes the open proposed `asset_type` fact, adds a proposed one with value `food_beverages` and `source_type="repair:d65"`, sets `asset.asset_type`, writes one audit event (actor `repair-d65`), and refreshes `asset_kind` — all in one transaction. Dry run by default; `--allow-live` needed for the live path. **The app is stopped for the live write**, as SG-388 did, so the backup equals the state the script reads and no item write can race it.

**Expected (measured by SG-396's rehearsal):** `selected=3 skipped_owner_confirmed=1`, by old kind `dairy=2, meat=1`. The skipped `meat` item carries an **accepted** `asset_type` fact and stays as it is (D68). **Any other selection is a STOP in S0**, reported with the counts only.

## Recovery states — these bind every goal, and they win over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the backend is stopped | Stop. The app was never touched |
| **S1** | Backend stopped, the live `--apply` not started | `docker compose start backend`, prove health. Nothing changed |
| **S2** | Live `--apply` started, backend not started | **If `--apply` exited non-zero:** prove the live file's whole-table checksums of `asset`, `assertion`, `asset_kind`, `audit_event` and `integrity_check` equal G3's pre-apply values (the transaction rolled back), start the backend, report — **no retry**. **If it exited 0 but any G3 after-check fails:** restore the G3 backup by the exact rehearsed procedure, verify as in G2 step 6, start the backend, report |
| **S3** | Backend started | **No restore, no retry, no restart.** Report at once. A restore is the owner's decision |
| **S4** | A recovery step itself failed or was denied | Leave the app **stopped**, report outcome `UNKNOWN`, no further attempt |

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.** A denied live stop leaves the app running, which is S0. A denial during a recovery step is S4.

**Time guard:** do not start G3 if more than **900 s** have elapsed by your stamps; report and stop, as S0. **At 1100 s start no new goal**; finish the state you are in under the table above, publish.

## G0 — Preflight (no live action)

Copy these lines exactly, then `date +%s`:

```
mkdir -p output/SG-396r1-scratch/docker-config output/SG-396r1-scratch/db
export DOCKER_CONFIG="$PWD/output/SG-396r1-scratch/docker-config"
export TMPDIR="$PWD/output/SG-396r1-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-396r1/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-396r1/
docker version
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. **`date +%s` at the start of every goal, quoted.** **Run every command from the repository root.** Scratch stays in `output/SG-396r1-scratch/`; **never `/tmp`, for anything, including `curl -o`**; removed by exact path at the end; never touch `output/` itself or `output/dispatch`.

- **Pre-state, hypotheses from `docs/releases/2026-12-07-sg395.md`:** container `9d3db10f…`, image `de005222…` = `storagegenie-backend:release-sg395`, restart count 0, mounts `/data/db` and `/data/storage` only. `docker inspect` only with `--format` and named fields. A different image or a restart is a STOP in S0.
- The script in the serving image equals the repo's: one-shot `docker run --rm --network none --entrypoint sh storagegenie-backend:release-sg395 -c 'sha256sum /app/scripts/repair_food_kind.py'` equals `sha256sum backend/scripts/repair_food_kind.py` (expected `07d759a0…`); otherwise STOP in S0.
- `git check-ignore -v data/db/SG-396r1-backup-probe.db` proves the backup path is ignored (`PG-SC-10`).
- **`output/` is not in `.gitignore`, and your scratch will hold copies of the owner's data.** Stage only by exact path, never `git add -A` or `git add .`. Do not pass `--user` to scratch containers.
- **No rights probe on any real object** (`PG-PR-01`). **Never `find /data -newer` or any listing of `/data` as proof of anything** (I72).

## G1 — The check script, written and proven able to fail (scratch only)

Write `docs/worklogs/SG-396r1r1_check.py` (no data in it; start from SG-396r1's `docs/worklogs/SG-396r1_check.py`, which proved it can fail). Run it inside a one-shot `storagegenie-backend:release-sg395` container (`--network none`, no `env_file`, no real storage mount, `DATABASE_URL` and `STORAGE_ROOT` set to the scratch file and a scratch folder, the file's folder mounted), on a named file. It computes the **target set** with the script's own predicate (import `select` from `/app/scripts/repair_food_kind.py`, never a second copy of the rule) — or, after a repair, takes it from a target-set file written to scratch before the repair (ids stay in scratch, never printed). It prints **counts and hashes only, never an id or value**:

- `assets`, `assertions`, `asset_kind_rows`, `audit_events`, `targets`; by kind on `asset_kind` (kind slugs are taxonomy words; quote them) and by module;
- the parity of `docs/worklogs/SG-388_parity.py` (a)(b)(c) mismatch counts — reuse it;
- `sha256` over **non-target rows** of `asset`, `assertion`, `asset_kind` (all columns, ordered by `id`) and over every `audit_event` row that existed before (ordered by `id`);
- for target rows: count with `asset.asset_type == "food_beverages"`; count of `asset_kind` rows with `kind=food_beverages, module=pantry, source_assertion_id IS NULL`; count of `asset_type` assertions by `review_state` and `source_type`; count of `classification` assertions; count of audit events with actor `repair-d65`;
- `integrity_check`; `foreign_key_check` count; Alembic revision.

**It can fail (`PG-EV-01`):** on a repaired scratch copy, change one **non-target** asset's `display_name`, and separately one target's `asset_kind.module` to NULL — show the first moves the non-target `asset` hash and the second makes the pantry count 3; discard that copy.

## G2 — Rehearse on a copy while the app keeps running

Script and log: `docs/worklogs/SG-396r1r1_rehearse.py` (start from `docs/worklogs/SG-396r1_rehearse.py`), `docs/worklogs/SG-396r1_rehearsal.log`. **The copies hold the owner's real data: counts and hashes only.**

1. A copy of the live database with **SQLite's backup API** in a one-shot container with `data/db` mounted read-only (SG-388 did this). Check on it: parity (a)(b)(c) 0; write the target-set file; quote the targets' `asset_type` assertions by `review_state`, the targets' counts by `status` (enum counts only), and how many items have an accepted classification whose kind falls back (malformed or no `category`). **A target holding an `asset_type` assertion in a state other than `proposed` or `superseded` (for example `needs_evidence`) is a STOP in S0** — the script supersedes only `proposed` rows (D67-A).
2. On that copy, in a one-shot `release-sg395` container: `python /app/scripts/repair_food_kind.py --db <copy>` (dry run) — quote its output; it must say `selected=3 skipped_owner_confirmed=1` and by old kind `dairy=2, meat=1`, else **STOP in S0**; the copy's hash is unchanged.
3. `--apply` → `APPLIED repaired=3`; then `--apply` again → `repaired=0`.
4. Check after: all 3 targets `asset_type=food_beverages`; 3 `asset_kind` rows `food_beverages`/`pantry`/NULL source; asset_kind kinds `food_beverages=4, meat=1, medicine=1, unknown=1` (SG-396 measured this on its scratch apply); parity (a)(b)(c) 0; **non-target hashes equal step 1**; prior `audit_event` hash equal; audit events +3, all actor `repair-d65`; assertions + exactly 3 (one `repair:d65` proposed per target), and every target's earlier proposed `asset_type` row now `superseded` (count quoted); 0 `classification` assertions added; `assets` and `asset_kind_rows` counts unchanged; integrity ok, FK 0, revision unchanged.
5. **The skipped item's provenance (read-only, on the copy; enum values, counts and an ordering only — never an id, name or value):** for the one item counted as `skipped_owner_confirmed`, its `asset_type` assertions by `review_state` and `source_type`; the `audit_event` rows on that item and on those assertions by `actor` and `action`; whether the accepted `asset_type` row was created before or after the item's own `asset.create` event, and the calendar date (`YYYY-MM-DD` only) it was created. This is information for the owner, never a stop.
6. **The restore works:** take the step-1 copy as "the backup", replace a damaged copy with it (removing any `-wal`/`-shm`), prove hash equal to the backup, integrity ok, FK 0, counts equal; a deliberately truncated copy is refused.

**Any check in step 4 that differs is a STOP in S0**, with the failing check and its value — never an id.

## G3 — The live repair, in this order

0. `docker compose config --images` names the backend image, and that tag resolves to `de005222…` (= `release-sg395`, the serving image); otherwise STOP in S0 — **`docker compose run` must never build**. The script does not open `STORAGE_ROOT`.
1. Census before (read-only, enumerated `type IN ('table','view')`, every count). **Catalog before** (household id from the database, never printed): `GET /v1/assets/facets?household_id=<id>` — the `kind` dimension as `slug=count` pairs; `GET /v1/assets?household_id=<id>&category=food_beverages&limit=50` — the number of `items` only.
2. `docker compose stop backend`; confirm not running, no restart over 15 s. **State S1.**
3. Backup with SQLite's backup API to `data/db/SG-396r1-backup-<UTC>.db`, retained, not removed by you; restore it to scratch and prove integrity, FK, revision and all counts equal to the stopped live file. Run the check script on the scratch restore of that backup (never on the live file itself) and write the target-set file; its numbers equal the rehearsal's step 1. `sha256` of the live file.
4. Dry run on the live file: `docker compose run --rm --no-deps backend python scripts/repair_food_kind.py --db /data/db/storagegenie.db --allow-live` — must say `selected=3 skipped_owner_confirmed=1`, by old kind `dairy=2, meat=1`; the live file's hash is unchanged. Otherwise `docker compose start backend` and STOP (S1).
5. **Now state S2.** One `docker compose run --rm --no-deps backend python scripts/repair_food_kind.py --db /data/db/storagegenie.db --apply --allow-live`. Quote `APPLIED repaired=<n>`.
6. After-checks on a fresh backup-API copy of the live file in scratch (never the live file itself): every check of G2 step 4, with step 3's numbers as the "before" (G2 step 5's provenance read is not repeated); a second dry run says `selected=0 skipped_owner_confirmed=1`.
7. `docker compose start backend`. **Now state S3.** Container id (expected unchanged, `9d3db10f…`), image id, restart count, health; measured stop-to-healthy seconds.

## G4 — The app answers, and nothing else moved

`/v1/health` six times; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200. **Catalog after**, the same two reads as G3 step 1: the `kind` pairs are expected `food_beverages=4, meat=1, medicine=1, unknown=1` (`dairy` gone, one `meat` stays); the `category=food_beverages` item count is expected **unchanged** (it lists accepted categories only, decision text `docs/reviews/2026-12-07-i88-d65-final.md`) — any other result is a finding reported with both sets, under S3, never repaired. **Never change an item on the live app.** Startup log **by named lines only** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`. Census after: the same enumerated list as G3 step 1; **`assertion` +3, `audit_event` +3; `asset` and `asset_kind` counts unchanged; `reminder` may rise only as the daily pass's line accounts for; any other table moving is reported at once under S3.**

## Scope ceiling

- **Written:** `docs/worklogs/SG-396r1*` only in git; `output/SG-396r1-scratch/`; `data/db/SG-396r1-backup-<UTC>.db`; in the live database, only what the one `--apply` writes (and the live file through S2's restore if it fires).
- **No product, config, schema, migration, dependency or test byte. No build, no recreate, no image tag.** No other service touched. No other repair: a mismatch is reported, never fixed. Stored photos and files untouched.
- **Stage only by exact paths**; `git status --short` clean and `git show --stat HEAD` holding only `docs/worklogs/SG-396r1*` for the report commit.
- **Authorised runtimes:** the preflight, `date`, `rg`, the docker and compose commands named here, `curl` to `127.0.0.1`, read-only SQLite on the live file, `ls`, `grep`, `sha256sum`, the check and rehearsal scripts on scratch copies only, the repair script on scratch copies, the named live repair commands (G3 steps 4–6: dry run, apply, second dry run), and the git commands in § Report. Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

Preflight and `docker version` **120 s**; each one-shot **300 s**; stop and start **300 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. Expected ≈450 s (`UNVERIFIED — my estimate`: SG-388 ≈200 s engine for a comparable rehearsal and live run, plus a new check script). Downtime expected ≈80 s (SG-388 stop-to-healthy ≈78 s). Runtime against budget in the report (`PG-PR-06`).

## Acceptance criteria

- **A1** — Preflight literal; socket-first; health 200 start and end; `date +%s` at every goal.
- **A2** — Pre-state quoted; the served script's hash equals the repo's; backup path ignored; no rights probe.
- **A3** — Check script prints counts and hashes only; each planted change shown caught.
- **A4** — Rehearsal: selection 3/1 (dairy 2, meat 1); dry run wrote nothing; apply 3; second apply 0; every step-4 check as expected; restore matched by hash; truncated copy refused.
- **A5** — Live: order held, state named at each step; one stop, one apply, one start; backup path and hash, its restore proof; dry run 3/1; `repaired=3`; every after-check as expected; second dry run 0.
- **A6** — Health and routes 200; container and image ids before and after; catalog pairs and food-category count before and after; census: only `assertion` +3 and `audit_event` +3; startup log clean.
- **A7** — No name, id or field value of the owner's in any log or report (kind slugs and counts are allowed); no key or `.env`; no provider; no browser; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a served script that differs, a check that cannot catch a planted change, a selection other than 3/1, a dry run that wrote, a second apply that repaired, a non-target hash that moved, a `classification` row added, a count that moved beyond +3/+3, a restart loop, a traceback. Say which you checked.
- **A9** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or `Verification: STOPPED in S<n> — <check> = <value>`, or `FAIL`.

## Report

Destination: `docs/worklogs/SG-396r1_report.md`, evidence beside it (`docs/worklogs/SG-396r1_*`), each evidence file small. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It gives engine elapsed against ≈450 s, every phase's seconds, the state reached, the counts before and after, and one line per constraint.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-396r1`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-396r1 | Report: docs/worklogs/SG-396r1_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
