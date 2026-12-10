# SG-406 — Deploy rider: serve W-b2 (SG-405, garment edit and the hidden-catalog filter, switched off), prove the served bytes, keep the way back

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes no product byte.** It serves the gated SG-405 work and writes only `docs/worklogs/SG-406*`, the scratch path and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: read-only only** — the schema head and a table census, no write, no migration, no data repair.
**Restart: one recreate of the backend container**, as the standing rider does.
**Provider: none.** No provider is called, no key is read or printed, no `.env` is opened by you, **no spend**.

**Contract:** recorded `0.75.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54; W-b plan `docs/plans/2026-12-07-w-b-slicing.md` (W-b2: rider after it); the standing deploy rule (`AGENTS.md`: every app-changing slice deployed right after it is rated). SG-405 rating (95) in `docs/ratings.md`.

## Why this exists

The live app serves `release-sg404` (`docs/releases/2026-12-07-sg404.md`), built at the commit tagged `release-2026-12-07-sg404`. Since then (SG-405): a Wardrobe edit route, create and edit each in one commit, and — **with `sg_wardrobe_enabled` off** — the general catalog list and facets leave clothing-module items out. **This rider ships the switch off and never turns it on**; no `.env` or compose file is touched. Nothing the owner sees changes: the live database holds no clothing-module item (SG-404 census: modules NULL=3, pantry=4), so the new filter hides nothing today. Expected (`UNVERIFIED` — derive it): **backend runtime** `app/api/v1/assets.py`, `app/api/v1/wardrobe.py`, `app/services/asset_service.py`, `app/services/wardrobe.py` (`git diff --name-only release-2026-12-07-sg404..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'`), plus `tests/test_sg405_wardrobe_patch.py` added and `tests/test_sg399_module_param.py` changed; `static/` identical; **no dependency**; **no migration**. Any runtime file outside the derived set is a STOP in S0.

**Census:** enumerate from `sqlite_master` with `type IN ('table','view')`; diff the name list against `docs/worklogs/SG-404_census.txt` with a reason per difference (expected: none). Counts against SG-404's: expected identical, `reminder` as the daily pass accounts for; any other difference reported with its reason, not a STOP.

## The way back — binds every goal, wins over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the recreate | Stop. The app was never touched |
| **S1** | New container started | If it is not healthy within **120 s**, or restarts, serve the previous image **once** by the override below, prove health, report. No other retry |
| **S2** | A recovery step itself failed or was denied | Leave things as they are, report outcome `UNKNOWN`, no further attempt |

**Serving the previous image (S1):** write `output/SG-406-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg404`, then `docker compose -f docker-compose.yml -f output/SG-406-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. With no migration, the old image reads the database unchanged. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.**

## G0 — Socket first, and the pre-state

Copy these lines exactly:

```
mkdir -p output/SG-406-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-406-scratch/docker-config"
export TMPDIR="$PWD/output/SG-406-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-406/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-406/
docker version
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. Scratch stays in `output/SG-406-scratch/`; **no `/tmp`, for any command, including `curl -o`** (the lane denies it), removed by exact path at the end; never touch `output/` itself or `output/dispatch`. **Never `find /data -newer`, or any listing of live data, as proof of absence** (I72). **Run `date +%s` at the start of every goal and quote the stamps**; the report computes each phase's seconds from them.

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-12-07-sg404.md`:** container `e8a93b2e…`, image `b6ba476a…`, head `20261205_sg385_asset_kind`, restart count 0. `docker inspect` only with `--format` and named fields. A different running image you cannot account for is a STOP in S0.
- `storagegenie-backend:release-sg404` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-406-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- A **read-only census** of every table, the table and view list **enumerated from `sqlite_master`** (Census above): open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Counts only. Then the name diff, written to `docs/worklogs/SG-406_census.txt`.
- **Module count (read-only, same census connection):** `SELECT module, COUNT(*) FROM asset_kind GROUP BY module` — quote the pairs (expected NULL=3, pantry=4; `UNVERIFIED`). **A `clothing` pair is a STOP in S0** — the new filter would hide a live item.
- **Surfaces before (read-only, household id from the database, never printed):** `GET /v1/analytics/summary?household_id=<id>` — the status code and every stat's id and value only (never `source` text); `GET /v1/assets/facets?household_id=<id>` — the `kind`, `asset_type` and `status` pairs; `GET /v1/assets?household_id=<id>` — the status code and the **count** of items only; `GET /v1/wardrobe/palette` and `GET /v1/wardrobe/garments?household_id=<id>` — the status code only (expected 404). **Never `POST`, `PATCH` or `DELETE` anything; never `POST /v1/analytics/insights`.** Never an item name or id.
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0. If cache-satisfied, compare the image's runtime tree against the worktree; do not assume. Report where `storagegenie-backend:latest` points before and after.
- **The runtime diff** between the running image and the new one, over the whole served `/app` tree. **Derive the expected backend set yourself** with the command in § Why — my expectation, labelled as such: the four files named there. `static/` expected byte-identical. Any measured backend file outside the derived set is a STOP in S0. **To hash the new image's tree before the recreate, this command is authorised:** `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port.
- Alembic head unchanged before and after; **no migration command**.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. **Now S1.** New container id, image id, `Cmd`, restart count, health; the measured recreate-to-healthy seconds.
- **Tag what now serves:** `storagegenie-backend:release-sg406` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; `release-sg404`, `release-sg402`, `release-sg400`, `release-sg398`, `release-sg395`, `release-sg393`, `release-sg391`, `release-sg386`, `release-sg382`, `release-sg378`, `release-sg373`, `release-sg370`, `release-sg366`, `release-sg360`, `release-sg354`, `release-sg349`, `release-sg341`, `release-sg335`, `release-sg332`, `release-sg329`, `release-sg327`, `release-sg323`, `release-sg320`, `release-sg317`, `release-sg314`, `release-sg310`, `release-sg309`, `release-sg303`, `release-sg299`, `release-sg296`, `release-sg295` and `recovery-sg270` stay.

## G2 — The new code is served, switched off, and nothing else moved

- From the **served container's own files**: `sha256sum` of each derived runtime file under `/app/` equals `sha256sum` of the same file at `HEAD`, each pair quoted; `grep -c 'sg_wardrobe_enabled' /app/app/config.py /app/app/api/v1/wardrobe.py /app/app/api/v1/assets.py` quoted (expected 1, 2 and 1).
- **The switch is off in the running app:** `docker exec <backend container> python -c "from app.config import settings; print(settings.sg_wardrobe_enabled)"` → `False`, quoted (it prints one boolean and nothing else; no other setting is printed).
- **Surfaces after**, the same reads as G0: the two Wardrobe GETs → **404**; every analytics stat value, the facet pairs and the catalog item count **equal G0's**. A difference is a finding reported with both sets, not a STOP and never repaired.
- **Never change an item on the live app.** `GET /v1/taxonomy` → 200 and the count of categories **equal G0's**.

**Honest limit:** no screen is viewed in a browser here; the edit route, the one-commit writes and the catalog filter's effect on a garment are proved only by SG-405's tests (no garment exists live, so the filter's live effect is nil by construction); no item on the live app is changed here. State that.

## G3 — The app answers, and nothing moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` returns 200 — the status code only; take the household id from the database and **never print it**. Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter; the access log carries household ids in query strings (backlog W10), and none may reach your output. Census after compared with G0, every table of the enumerated list; **`reminder` may rise only as that line accounts for**; `asset`, `assertion`, `asset_kind` and `audit_event` must not move between G0 and G3; any other table moving is reported at once.

## Acceptance criteria

- **A1** — Socket-first proven with the literal block; pre-state quoted; the rollback override names `release-sg404`; no rights probe; the table and view list enumerated from `sqlite_master` and its name diff against SG-404 written with a reason per difference; the `asset_kind` module pairs quoted, no `clothing` pair.
- **A2** — One build, one recreate, rc 0; no migration (head unchanged, alembic diff empty); container and image ids before and after.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted); `static/` identical; served tree equals worktree.
- **A4** — G2's served hashes equal `HEAD`'s, `sg_wardrobe_enabled` counts and the served `False` quoted; the Wardrobe 404s before and after; every stat id and value, the facet pairs and the catalog count before and after compared; taxonomy count equal; the honest-limit sentence.
- **A5** — Health and routes 200; census compared; startup log clean.
- **A6** — `release-sg406` tag's branch stated; no tag removed or moved; the state reached (S0, S1, S1 with rollback, S2) named.
- **A7** — No name, id or field value of the owner's in any log or report (kind slugs and counts are allowed); no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a file outside the derived set, a served file whose hash differs from `HEAD`, a Wardrobe route answering 200, the switch read as `True`, a `.env` or compose change, a POST/PATCH/DELETE, a stat value, facet pair, catalog count or taxonomy count that moved, an insight call, a module pair copied rather than measured, a table or view list copied rather than enumerated, a moved census count, a route not 200, a restart loop, a traceback. Say which you checked.
- **A9** — the pre-push `git rev-parse HEAD origin/automation` pair quoted in the report (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD and the last publish command prints the post-push pair); phase seconds from the stamps.
- **A10** — The last line is `Verification: PASS`, `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-406*` only in git; `output/SG-406-scratch/`; the one `release-sg406` tag; the backend container, recreated once (twice only through S1's rollback).
- **No product, config, schema, migration, dependency or test byte.** No other service touched. No data repair; no script under `/app/scripts/` run. Stored photos and files untouched.
- **Stage only by the exact path `docs/worklogs/SG-406*`**, never `git add -A` or `git add .`; `git status --short` clean and `git show --stat HEAD` holding only those paths.
- **Authorised runtimes:** the docker and compose commands named here, `curl` to `127.0.0.1`, and a read-only SQLite census. Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

`docker version` **120 s**; build **900 s**; recreate **300 s**; health wait **120 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. **Publish before the bound at 1200 s.** Expected ≈300 s engine (`UNVERIFIED — my estimate`: SG-402 271 s, SG-404 277 s engine). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-406_report.md`, evidence beside it (`docs/worklogs/SG-406_*`), each evidence file small: the runtime diff as changed paths with both hashes, not full-tree dumps. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈300 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-406`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-406 | Report: docs/worklogs/SG-406_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or the honest stop or failure reason.
