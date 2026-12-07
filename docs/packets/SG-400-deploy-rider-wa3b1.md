# SG-400 — Deploy rider: serve W-a3b1 (SG-399, catalog `module=` filter, export kind and module), prove the served bytes, keep the way back

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes no product byte.** It serves the gated SG-399 work and writes only `docs/worklogs/SG-400*`, the scratch path and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: read-only only** — the schema head and a table census, no write, no migration, no data repair.
**Restart: one recreate of the backend container**, as the standing rider does.
**Provider: none.** No provider is called, no key is read or printed, no `.env` is opened by you, **no spend**.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D58 (W-a3), D69 (*"D69 - ok, but alraedy prepare the slice in this session"*); plan `docs/plans/2026-12-07-w-a3-slicing.md`; the standing deploy rule (`AGENTS.md`: every app-changing slice deployed right after it is rated). SG-399 rating (93) in `docs/ratings.md`.

## Why this exists

The live app serves `release-sg398` (`docs/releases/2026-12-07-sg398.md`), built at the commit tagged `release-2026-12-07-sg398`. Since then (SG-399) `GET /v1/assets` and `GET /v1/assets/facets` accept `module=` (an `EXISTS` on `asset_kind.module`; absent → unchanged), and `GET /v1/export` gives each asset `kind` and `module`. No screen sends `module=` yet, so nothing the owner sees should move. Expected (`UNVERIFIED` — derive it): **backend runtime** `app/api/v1/assets.py`, `app/api/v1/exports.py`, `app/services/asset_kind.py` (`git diff --name-only release-2026-12-07-sg398..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'`), plus `tests/test_sg399_module_param.py` added (SG-398 measured the image ships `tests/`); `static/` identical; **no dependency**; **no migration**. Any runtime file outside the derived set is a STOP in S0.

**Census:** enumerate from `sqlite_master` with `type IN ('table','view')`; diff the name list against `docs/worklogs/SG-398_census.txt` with a reason per difference (expected: none). Counts against SG-398's: expected identical, `reminder` as the daily pass accounts for; any other difference reported with its reason, not a STOP.

## The way back — binds every goal, wins over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the recreate | Stop. The app was never touched |
| **S1** | New container started | If it is not healthy within **120 s**, or restarts, serve the previous image **once** by the override below, prove health, report. No other retry |
| **S2** | A recovery step itself failed or was denied | Leave things as they are, report outcome `UNKNOWN`, no further attempt |

**Serving the previous image (S1):** write `output/SG-400-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg398`, then `docker compose -f docker-compose.yml -f output/SG-400-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. With no migration, the old image reads the database unchanged. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.**

## G0 — Socket first, and the pre-state

Copy these lines exactly:

```
mkdir -p output/SG-400-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-400-scratch/docker-config"
export TMPDIR="$PWD/output/SG-400-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-400/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-400/
docker version
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. Scratch stays in `output/SG-400-scratch/`; **no `/tmp`, for any command, including `curl -o`** (the lane denies it), removed by exact path at the end; never touch `output/` itself or `output/dispatch`. **Never `find /data -newer`, or any listing of live data, as proof of absence** (I72). **Run `date +%s` at the start of every goal and quote the stamps**; the report computes each phase's seconds from them.

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-12-07-sg398.md`:** container `2387173e…`, image `a1437a32…`, head `20261205_sg385_asset_kind`, restart count 0. `docker inspect` only with `--format` and named fields. A different running image you cannot account for is a STOP in S0.
- `storagegenie-backend:release-sg398` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-400-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- A **read-only census** of every table, the table and view list **enumerated from `sqlite_master`** (Census above): open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Counts only. Then the name diff, written to `docs/worklogs/SG-400_census.txt`.
- **Module count (read-only, same census connection):** `SELECT module, COUNT(*) FROM asset_kind GROUP BY module` — quote the pairs (expected NULL=3, pantry=4, SG-398; `UNVERIFIED`).
- **Surfaces before (read-only, household id from the database, never printed):** `GET /v1/assets?household_id=<id>&limit=100`, the same with `module=pantry`, with `module=clothing`, and with `module=garden`; `GET /v1/assets/facets?household_id=<id>` and the same with `module=pantry` — the status code, the number of `items`, and the `kind` dimension as `slug=count` pairs only. **Before the recreate the old code ignores `module=`, so every `module=` read equals the plain read** (census has 7 assets; the list hides ARCHIVED — quote what you measure; SG-398 measured kind `food_beverages=4, meat=1, medicine=1, unknown=1`). `GET /v1/export?household_id=<id>` — the status code, the number of `assets`, and how many asset dicts carry a `kind` key and a `module` key (expected 0 before); **never print the export body, an item name or an id; write nothing of it to disk.**
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0. If cache-satisfied, compare the image's runtime tree against the worktree; do not assume. Report where `storagegenie-backend:latest` points before and after.
- **The runtime diff** between the running image and the new one, over the whole served `/app` tree. **Derive the expected backend set yourself** with the command in § Why — my expectation, labelled as such: the three files named there. `static/` expected byte-identical. Any measured backend file outside the derived set is a STOP in S0. **To hash the new image's tree before the recreate, this command is authorised:** `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port.
- Alembic head unchanged before and after; **no migration command**.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. **Now S1.** New container id, image id, `Cmd`, restart count, health; the measured recreate-to-healthy seconds.
- **Tag what now serves:** `storagegenie-backend:release-sg400` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; `release-sg398`, `release-sg395`, `release-sg393`, `release-sg391`, `release-sg386`, `release-sg382`, `release-sg378`, `release-sg373`, `release-sg370`, `release-sg366`, `release-sg360`, `release-sg354`, `release-sg349`, `release-sg341`, `release-sg335`, `release-sg332`, `release-sg329`, `release-sg327`, `release-sg323`, `release-sg320`, `release-sg317`, `release-sg314`, `release-sg310`, `release-sg309`, `release-sg303`, `release-sg299`, `release-sg296`, `release-sg295` and `recovery-sg270` stay.

## G2 — The module filter and export keys are served, and nothing else moved

- From the **served container's own files**: `sha256sum` of each derived runtime file under `/app/` equals `sha256sum` of the same file at `HEAD`, each pair quoted; `grep -c 'only_module'` on served `app/services/asset_kind.py` and `app/api/v1/assets.py` quoted (expected 1 and 2: definition; one import, one call).
- **Surfaces after**, the same reads as G0. Expected: the plain list and plain facets **equal G0's**; `module=pantry` lists exactly the items whose module is `pantry` (expected 4, the module count from G0 — the list hides ARCHIVED, so say if one is archived) and its facet `kind` map counts only them; `module=clothing` and `module=garden` → 200 with 0 items; the export's asset count equals G0's and **every** asset dict now carries both keys. A difference from these expectations is a finding reported with both sets, not a STOP and never repaired.
- **Never change an item on the live app.** `GET /v1/taxonomy` → 200 (count of categories only).

**Honest limit:** no screen is viewed in a browser here; no screen sends `module=` yet; no item on the live app is changed here. State that.

## G3 — The app answers, and nothing moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` returns 200 — the status code only; take the household id from the database and **never print it**. Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter; the access log carries household ids in query strings (backlog W10), and none may reach your output. Census after compared with G0, every table of the enumerated list; **`reminder` may rise only as that line accounts for**; `asset`, `assertion`, `asset_kind` and `audit_event` must not move between G0 and G3; any other table moving is reported at once.

## Acceptance criteria

- **A1** — Socket-first proven with the literal block; pre-state quoted; the rollback override names `release-sg398`; no rights probe; the table and view list enumerated from `sqlite_master` and its name diff against SG-398 written with a reason per difference; the `asset_kind` module pairs quoted.
- **A2** — One build, one recreate, rc 0; no migration (head unchanged, alembic diff empty); container and image ids before and after.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted); `static/` identical; served tree equals worktree.
- **A4** — G2's served hashes equal `HEAD`'s, `only_module` counts quoted; every G0/G2 read's code, item count and facet pairs before and after quoted and compared against the expectations; the export key counts; the honest-limit sentence.
- **A5** — Health and routes 200; census compared; startup log clean.
- **A6** — `release-sg400` tag's branch stated; no tag removed or moved; the state reached (S0, S1, S1 with rollback, S2) named.
- **A7** — No name, id or field value of the owner's in any log or report (kind slugs and counts are allowed); no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a file outside the derived set, a served file whose hash differs from `HEAD`, a plain list or facet that moved, a `module=pantry` count that differs from the module pairs, an export asset without the keys, an export body on disk or in the report, a module pair copied rather than measured, a table or view list copied rather than enumerated, a moved census count, a route not 200, a restart loop, a traceback. Say which you checked.
- **A9** — the pre-push `git rev-parse HEAD origin/automation` pair quoted in the report (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD and the last publish command prints the post-push pair); phase seconds from the stamps.
- **A10** — The last line is `Verification: PASS`, `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-400*` only in git; `output/SG-400-scratch/`; the one `release-sg400` tag; the backend container, recreated once (twice only through S1's rollback).
- **No product, config, schema, migration, dependency or test byte.** No other service touched. No data repair; no script under `/app/scripts/` run. Stored photos and files untouched.
- **Stage only by the exact path `docs/worklogs/SG-400*`**, never `git add -A` or `git add .`; `git status --short` clean and `git show --stat HEAD` holding only those paths.
- **Authorised runtimes:** the docker and compose commands named here, `curl` to `127.0.0.1`, and a read-only SQLite census. Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

`docker version` **120 s**; build **900 s**; recreate **300 s**; health wait **120 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. **Publish before the bound at 1200 s.** Expected ≈330 s engine (`UNVERIFIED — my estimate`: SG-398 325 s engine, 126 s of its own stamps). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-400_report.md`, evidence beside it (`docs/worklogs/SG-400_*`), each evidence file small: the runtime diff as changed paths with both hashes, not full-tree dumps. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈250 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-400`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-400 | Report: docs/worklogs/SG-400_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or the honest stop or failure reason.
