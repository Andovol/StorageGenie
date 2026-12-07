# SG-395 — Deploy rider: serve the food kind at source (SG-394), prove the served bytes, keep the way back

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes no product byte.** It serves the gated SG-394 work and writes only `docs/worklogs/SG-395*`, the scratch path and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: read-only only** — the schema head and a table census, no write, no migration, no data repair.
**Restart: one recreate of the backend container**, as the standing rider does.
**Provider: none.** No provider is called, no key is read or printed, no `.env` is opened by you, **no spend**.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D65 (owner: *"D65 - O3"*); plan `docs/plans/2026-12-07-d65-food-kind-at-source.md` (SG-395); the standing deploy rule (`AGENTS.md`: every app-changing slice deployed right after it is rated). SG-394 rating (96) in `docs/ratings.md`.

## Why this exists

The live app serves `release-sg393` (`docs/releases/2026-12-07-sg393.md`), built at the commit tagged `release-2026-12-07-sg393`. Since then (SG-394) a food photo import writes `food_beverages` as a new item's kind (`backend/app/services/candidates.py`), and a repair script exists for old items (`backend/scripts/repair_food_kind.py`) — **this slice never runs that script against the live database, not even a dry run** (the live repair is SG-396, the owner's). Expected (`UNVERIFIED` — derive it): **backend runtime** `backend/app/services/candidates.py` and `backend/scripts/repair_food_kind.py` only (`git diff --name-only release-2026-12-07-sg393..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'`; SG-393 measured that the image ships `tests/`, so the two `tests/test_sg394_*` files are expected as added — say which; say whether the image ships `scripts/`); `static/` identical; **no dependency**; **no migration**. Any runtime file outside the derived set is a STOP in S0.

**Census:** enumerate from `sqlite_master` with `type IN ('table','view')`; diff the name list against `docs/worklogs/SG-393_census.txt` with a reason per difference (expected: none).

## The way back — binds every goal, wins over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the recreate | Stop. The app was never touched |
| **S1** | New container started | If it is not healthy within **120 s**, or restarts, serve the previous image **once** by the override below, prove health, report. No other retry |
| **S2** | A recovery step itself failed or was denied | Leave things as they are, report outcome `UNKNOWN`, no further attempt |

**Serving the previous image (S1):** write `output/SG-395-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg393`, then `docker compose -f docker-compose.yml -f output/SG-395-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. With no migration, the old image reads the database unchanged. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.**

## G0 — Socket first, and the pre-state

Copy these lines exactly:

```
mkdir -p output/SG-395-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-395-scratch/docker-config"
export TMPDIR="$PWD/output/SG-395-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-395/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-395/
docker version
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. Scratch stays in `output/SG-395-scratch/`; **no `/tmp`, for any command, including `curl -o`** (the lane denies it), removed by exact path at the end; never touch `output/` itself or `output/dispatch`. **Never `find /data -newer`, or any listing of live data, as proof of absence** (I72). **Run `date +%s` at the start of every goal and quote the stamps**; the report computes each phase's seconds from them.

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-12-07-sg393.md`:** container `2d845096…`, image `141a46a6…`, head `20261205_sg385_asset_kind`, restart count 0. `docker inspect` only with `--format` and named fields. A different running image you cannot account for is a STOP in S0.
- `storagegenie-backend:release-sg393` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-395-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- A **read-only census** of every table, the table and view list **enumerated from `sqlite_master`** (Census above): open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Counts only. Then the name diff, written to `docs/worklogs/SG-395_census.txt`.
- **Catalog before (read-only, household id from the database, never printed):** `GET /v1/assets/facets?household_id=<id>` — quote the `kind` dimension as `slug=count` pairs only; `GET /v1/assets?household_id=<id>&category=food_beverages&limit=50` — the number of `items` only. SG-393 measured kind `dairy=2, food_beverages=1, meat=2, medicine=1, unknown=1` and `items=1` (`UNVERIFIED` now).
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0. If cache-satisfied, compare the image's runtime tree against the worktree; do not assume. Report where `storagegenie-backend:latest` points before and after.
- **The runtime diff** between the running image and the new one, over the whole served `/app` tree. **Derive the expected backend set yourself** with the command in § Why — my expectation, labelled as such: the two files named there. `static/` expected byte-identical. Any measured backend file outside the derived set is a STOP in S0. **To hash the new image's tree before the recreate, this command is authorised:** `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port.
- Alembic head unchanged before and after; **no migration command**.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. **Now S1.** New container id, image id, `Cmd`, restart count, health; the measured recreate-to-healthy seconds.
- **Tag what now serves:** `storagegenie-backend:release-sg395` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; `release-sg393`, `release-sg391`, `release-sg386`, `release-sg382`, `release-sg378`, `release-sg373`, `release-sg370`, `release-sg366`, `release-sg360`, `release-sg354`, `release-sg349`, `release-sg341`, `release-sg335`, `release-sg332`, `release-sg329`, `release-sg327`, `release-sg323`, `release-sg320`, `release-sg317`, `release-sg314`, `release-sg310`, `release-sg309`, `release-sg303`, `release-sg299`, `release-sg296`, `release-sg295` and `recovery-sg270` stay.

## G2 — The food-kind rule is served, and the catalog did not move

- From the **served container's own files**: `sha256sum` of each derived runtime file under `/app/` equals `sha256sum` of the same file at `HEAD`, each pair quoted; `grep -c '_food_kind_value' /app/app/services/candidates.py` quoted (expected 3: one definition, two calls). If the image ships `scripts/`, the script's hash pair too; **the only command run with the script is** `docker exec storagegenie-backend-1 python /app/scripts/repair_food_kind.py --print-production-command` (it prints a line and exits before opening any database) — quote its output. No other invocation of it.
- **Catalog after**, the same two reads as G0: the `kind` facet pairs and the `category=food_beverages` item count **equal G0's** — the new rule acts only when a new photo is imported, and no import runs here, so nothing the owner sees moves. A difference is a finding reported with both sets, not a STOP and never repaired.
- **Never change an item on the live app.** `GET /v1/taxonomy` → 200 (count of categories only).

**Honest limit:** no screen is viewed in a browser here; no photo is imported (no provider); the food-kind behaviour's proof is SG-394's tests; no item on the live app is changed here. State that.

## G3 — The app answers, and nothing moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` returns 200 — the status code only; take the household id from the database and **never print it**. Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter; the access log carries household ids in query strings (backlog W10), and none may reach your output. Census after compared with G0, every table of the enumerated list; **`reminder` may rise only as that line accounts for**; `asset`, `assertion`, `asset_kind` and `audit_event` must not move; any other table moving is reported at once.

## Acceptance criteria

- **A1** — Socket-first proven with the literal block; pre-state quoted; the rollback override names `release-sg393`; no rights probe; the table and view list enumerated from `sqlite_master` and its name diff against SG-391 written with a reason per difference.
- **A2** — One build, one recreate, rc 0; no migration (head unchanged, alembic diff empty); container and image ids before and after.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted); `static/` identical; served tree equals worktree.
- **A4** — G2's served hashes equal `HEAD`'s, `_food_kind_value` count quoted, the script's print-only output quoted (or *scripts not shipped*); catalog facet pairs and category count before and after quoted and compared; the honest-limit sentence.
- **A5** — Health and routes 200; census compared; startup log clean.
- **A6** — `release-sg395` tag's branch stated; no tag removed or moved; the state reached (S0, S1, S1 with rollback, S2) named.
- **A7** — No name, id or field value of the owner's in any log or report (kind slugs and counts are allowed); no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a file outside the derived set, a served file whose hash differs from `HEAD`, the repair script run in any way but `--print-production-command`, a catalog count that moved, a table or view list copied rather than enumerated, a moved census count, a route not 200, a restart loop, a traceback. Say which you checked.
- **A9** — `HEAD` equals `origin/automation` after your push, both hashes quoted; phase seconds from the stamps.
- **A10** — The last line is `Verification: PASS`, `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-395*` only in git; `output/SG-395-scratch/`; the one `release-sg395` tag; the backend container, recreated once (twice only through S1's rollback).
- **No product, config, schema, migration, dependency or test byte.** No other service touched. No data repair. Stored photos and files untouched.
- **Stage only by the exact path `docs/worklogs/SG-395*`**, never `git add -A` or `git add .`; `git status --short` clean and `git show --stat HEAD` holding only those paths.
- **Authorised runtimes:** the docker and compose commands named here, `curl` to `127.0.0.1`, and a read-only SQLite census. Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

`docker version` **120 s**; build **900 s**; recreate **300 s**; health wait **120 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. **Publish before the bound at 1200 s.** Expected ≈250 s (`UNVERIFIED — my estimate`: SG-393 246 s). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-395_report.md`, evidence beside it (`docs/worklogs/SG-395_*`), each evidence file small: the runtime diff as changed paths with both hashes, not full-tree dumps. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈250 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-395`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-395 | Report: docs/worklogs/SG-395_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or the honest stop or failure reason.
