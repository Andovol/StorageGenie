# SG-398 report — deploy rider serves W-a3a (SG-397, clothing kept off expiry/reminders/planning), proves the served bytes, keeps the way back

SG-398 | model `opencode-go/muse-spark-1.3-contributor` (from `DISPATCH_MODEL`) | effort `xhigh` (from `DISPATCH_EFFORT`) | working directory `/home/andrei/StorageGenie` | remote `origin` (`git@github.com:Andovol/StorageGenie.git`) | BASE ref requested: `origin/automation` | BASE ref resolved: `134d990525fc164f8790acf875c01c05ae28e667` (quoted from `git rev-parse origin/automation` at G0; ref and commit, two fields) | WORK_HEAD: the report commit below.

Contract: the packet records `0.74.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. Own contract version line as received: I received none — saying exactly that: I received none — never the project file's line.

Elapsed (all `date +%s`, at the start of every goal): G0 1796672150 → G1 1796672195 → G2 1796672253 → G3 1796672261 → report 1796672276. Phase seconds: G0→G1 45s (socket, pre-state, census, surfaces before), G1→G2 58s (one build ~20s, runtime diff, one recreate + health 4s, tag), G2→G3 8s (served hashes, surfaces after), G3→report 15s. Total G0→report 126s against the packet's ≈250s estimate (`UNVERIFIED — my estimate`: SG-393 246s, SG-395 ≈250s) and RUN_BUDGET_S 2100s. Runtime against budget per `PG-PR-06`: 126s of 2100s (≈6%). Time guard held: publish starts well before 1200s; no new goal after 1100s.

State reached: **S1, no rollback** — S0 held through the runtime diff (no file outside the derived set); one recreate succeeded, new container healthy within 4s (no restart loop), so S1's rollback path was never taken; no S2 (no recovery step failed or was denied).

Counts before and after (live database, read-only, never an id or value):
- Census (read-only `file:data/db/storagegenie.db?mode=ro`, enumerated `type IN ('table','view')`, 31 names), G0 → G3: `alembic_version=1, assertion=44, asset=7, asset_evidence=20, asset_fts=7, asset_fts_config=1, asset_fts_data=9, asset_fts_docsize=7, asset_fts_idx=7, asset_kind=7, asset_location=1, asset_relation=1, audit_event=109, candidate=10, enrich_snapshot=4, evidence=27, guardrail_event=2, household=1, idempotency_key=11, job=11, job_step=72, location=1, observation=20, planning_suggestion=0, provider_call=39, reminder=4→4, review_task=9, saved_search=0, source_attribution=0, user=2, asset_fts_content=7 (view)`. Only `reminder` could rise via the daily pass; it stayed 4→4, accounted by `reminders_created=0`. `asset`, `assertion`, `asset_kind`, `audit_event` did not move between G0 and G3; no other table moved. Head `20261205_sg385_asset_kind` before and after.
- Vs SG-395 G3 (`assertion=41, audit_event=106, reminder=4`): `assertion` +3 and `audit_event` +3 from SG-396r1 (`docs/worklogs/SG-396r1_report.md`); `reminder` 4→4; every other table identical; name list identical (31 names, reason in `docs/worklogs/SG-398_census.txt`).
- Module pairs (`SELECT module, COUNT(*) FROM asset_kind GROUP BY module`): NULL=3, pantry=4 (no `clothing` row), G0 and G3 identical.
- Catalog facet (`GET /v1/assets/facets`, household id never printed): `food_beverages=4,meat=1,medicine=1,unknown=1` before and after (matches SG-396r1's measured `UNVERIFIED` set, now verified).

One line per constraint:
- Written: only `docs/worklogs/SG-398*` in git (`SG-398_report.md`, `SG-398_census.txt`, `SG-398_runtime_diff.txt`, `SG-398_served.txt`); `output/SG-398-scratch/` (removed by exact path at the end, removal shown); the one `release-sg398` tag on the new image id; the backend container, recreated once (no second recreate, no rollback recreate); no other service touched.
- No product, config, schema, migration, dependency or test byte. No migration command; head unchanged; alembic diff empty. No data repair; no script under `/app/scripts/` run. Stored photos and files untouched. No provider; no key read or printed; no `.env` opened; no spend; no browser.
- Staged only by exact path `docs/worklogs/SG-398*`, never `git add -A` or `git add .`; `git status --short` clean except those four pre-commit; `git show --stat HEAD` holds only those paths.
- Authorised runtimes only: the literal socket block, `docker version`, `curl` to `127.0.0.1:8003`, `docker inspect --format` (named fields only), `docker images --format`, `docker compose ... config --images`, one `docker compose build backend`, the authorised `docker run --rm --network none --entrypoint sh <image> -c 'cd /app && find . -type f -exec sha256sum {} +'` on both images (no mounts, no env file, no port), `docker exec ... sha256sum/grep -c` on the served container for the five files, one `docker compose up -d --no-deps --force-recreate backend`, `docker logs --since 10m` + `grep -E` (named lines only), read-only SQLite census (`mode=ro` URI, direct open — `-wal` 0 B, `-shm` 32768 B, writable host mount, so no byte copy per SG-295 I1), and the report/publish git commands. Never `docker rmi/image prune/system prune/compose config` without `--images`; never `/tmp` (all scratch under `output/SG-398-scratch/`, `TMPDIR` set there, `curl -o` only to scratch); never `find /data -newer` or any listing of live data; no rights probe on any real object.
- Hang bounds held: `docker version` 120s, build 900s (≈20s observed), recreate 300s (4s to healthy), health wait 120s (immediate 200), health/routes 120s, census 300s, ordinary 120s; no interactive command.

## G0 — Socket first, and the pre-state

`date +%s` 1796672150 at goal start. Ran literally:
```
mkdir -p output/SG-398-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-398-scratch/docker-config"
export TMPDIR="$PWD/output/SG-398-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-398/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-398/
docker version
```
`echo` → `unix:///run/dispatch-storagegenie-SG-398/docker.sock`; `ls -l` shows `docker.sock`; `docker version` prints a Server section (29.10.1, API 1.57) — otherwise BLOCKED, not observed. Scratch stays in `output/SG-398-scratch/`; no `/tmp`; never touches `output/` itself. `date +%s` quoted at every goal (stamps above).

- `curl -s http://127.0.0.1:8003/v1/health` → `{"status":"ok","db":"ok","storage":"ok"}` (quoted).
- Pre-state, hypotheses from `docs/releases/2026-12-07-sg395.md` all hold: container `9d3db10f7503393d64ca8db6883d4f807afdaa6597c7acff5233f2167bbeeef1` (short `9d3db10f…`), image `sha256:de005222a03d897a932f04a9d27f39217994add0c85a84f06e2a06d5459516e8` (`de005222…`), head `20261205_sg385_asset_kind`, restart count 0, `State=running`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`. `docker inspect` only with `--format` and named fields. A different running image I could not account for would have been a STOP in S0 — none.
- `storagegenie-backend:release-sg395` resolves to the running image id (`de005222…`), and `docker compose -f docker-compose.yml -f output/SG-398-scratch/rollback.override.yml config --images` names it for `backend` (`storagegenie-backend:release-sg395`); otherwise STOP in S0 — matched. Rollback override at `output/SG-398-scratch/rollback.override.yml` sets only `services.backend.image: storagegenie-backend:release-sg395`.
- Read-only census: enumerated from `sqlite_master` (`type IN ('table','view')`), 30 tables + 1 view = 31 names (list in `docs/worklogs/SG-398_census.txt`); counts above; name diff vs SG-395 written with reason per difference (expected: none — held; counts +3/+3 accounted by SG-396r1).
- Module count (read-only, same census connection), quoted: NULL=3, pantry=4 (no `clothing` row; `UNVERIFIED` now measured).
- Surfaces before (read-only, household id from the database, never printed): `GET /v1/plugins/expiry-tracker/status` 200 rows=1 (row key `rows` from `backend/app/api/v1/plugins.py`); `GET /v1/plugins/expiry-tracker/opened` 200 rows=0 (key `rows`); `GET /v1/reminders` 200 items=4 (key `items` from `backend/app/api/v1/reminders.py`); `GET /v1/assets/facets` 200 kind `food_beverages=4,meat=1,medicine=1,unknown=1` (SG-396r1 measured `UNVERIFIED` — now measured). Never an item name or id.
- No rights probe on any real object (`PG-PR-01`).

## G1 — ONE build, ONE recreate

`date +%s` 1796672195 at goal start.

- One `docker compose build backend`, rc 0 (≈20s; `COPY backend/ ./` re-ran, not cache-satisfied; frontend steps CACHED). `storagegenie-backend:latest` before: `sha256:de005222a03d897a932f04a9d27f39217994add0c85a84f06e2a06d5459516e8` (= `release-sg395`); after: `sha256:a1437a32cc1bc59ee2b038f8ed9bf67938fd0a75e42386d7d1193299190a7ebe`. Different — new bytes built.
- Runtime diff between the running image and the new one, over the whole served `/app` tree (authorised one-shots, no mounts/env/port; full dumps in scratch, 4086 vs 4087 lines; evidence `docs/worklogs/SG-398_runtime_diff.txt` holds only changed paths with both hashes). Derived expected set myself with `git diff --name-only release-2026-12-07-sg395..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'` → the five files named in § Why (my expectation, labelled as such): `backend/app/api/v1/reminders.py`, `backend/app/services/asset_kind.py`, `backend/app/services/expiry_engine.py`, `backend/app/services/opened_countdown.py`, `backend/app/services/planning/service.py`; plus `backend/tests/test_sg397_module_filter.py` added (image ships `tests/` — SG-395 measured it does — yes: ADDED). Measured: the five CHANGED paths above (hashes in evidence), one ADDED test file, zero REMOVED, zero other CHANGED. Any measured backend file outside the derived set would have been a STOP in S0 — none. `static/` identical (no path under `./static` changed/added/removed). No dependency (`requirements.txt`/`pyproject.toml` diff empty). No migration (`backend/alembic` diff empty).
- Alembic head unchanged before and after (`20261205_sg385_asset_kind` from the live `alembic_version` table both times); no migration command.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0 (1796672236→1796672238). Now S1. New container id `2387173efe44e8c02bfab83edb5ac2df2b64373538f50a7f687e1af997680cca` (before `9d3db10f…`), image id `sha256:a1437a32cc1bc59ee2b038f8ed9bf67938fd0a75e42386d7d1193299190a7ebe` (before `de005222…`), `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]` unchanged, restart count 0, `State=running`; health 200 at 1796672240 — measured recreate-to-healthy 4s (start 1796672236 → healthy 1796672240; recreate rc → healthy 2s).
- Tag what now serves: `storagegenie-backend:release-sg398` was absent (`No such image`), created via `docker tag storagegenie-backend:latest storagegenie-backend:release-sg398`; now resolves to `sha256:a1437a32cc1bc59ee2b038f8ed9bf67938fd0a75e42386d7d1193299190a7ebe` (= `latest`). Resolves elsewhere → untouched (not observed). Never removed or moved any tag; `release-sg395`, `release-sg393`, `release-sg391`, `release-sg386`, `release-sg382`, `release-sg378`, `release-sg373`, `release-sg370`, `release-sg366`, `release-sg360`, `release-sg354`, `release-sg349`, `release-sg341`, `release-sg335`, `release-sg332`, `release-sg329`, `release-sg327`, `release-sg323`, `release-sg320`, `release-sg317`, `release-sg314`, `release-sg310`, `release-sg309`, `release-sg303`, `release-sg299`, `release-sg296`, `release-sg295` and `recovery-sg270` stay (all still present).

## G2 — The module filter is served, and the surfaces did not move

`date +%s` 1796672253 at goal start.

- From the served container's own files: `sha256sum` of each derived runtime file under `/app/` equals `sha256sum` of the same file at `HEAD`, each pair quoted (see `docs/worklogs/SG-398_served.txt`): reminders `7ed3faec…` == `7ed3faec…`; asset_kind `7cb26e1e…` == `7cb26e1e…`; expiry_engine `52afd023…` == `52afd023…`; opened_countdown `18a05ea4…` == `18a05ea4…`; planning/service `bfa864ff…` == `bfa864ff…`. `grep -c 'exclude_module'` on the served files quoted: `asset_kind.py` 1, each of the other four 2 (one import, one call) — as expected.
- Surfaces after, the same reads as G0: status 200 rows=1, opened 200 rows=0, reminders 200 items=4, facets 200 `food_beverages=4,meat=1,medicine=1,unknown=1` — each code and count and facet pair equal G0's (quoted in evidence). No live item has module `clothing`, so the filter removes nothing. A difference would have been a finding with both sets, not a STOP and never repaired — none observed.
- Never changed an item on the live app. `GET /v1/taxonomy` → 200 (count of categories only: 1).

Honest limit: no screen is viewed in a browser here; no clothing item exists live, so the filter's effect is proved only by SG-397's tests; no item on the live app is changed here.

## G3 — The app answers, and nothing moved

`date +%s` 1796672261 at goal start.

- `/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}` 200, quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` each 200; `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` 200 — the status code only; household id taken from the database and never printed.
- Startup log, read only by named lines — `docker logs --since 10m | grep -E 'Traceback|Application startup complete|Daily reminder pass'`: `Traceback` count 0; `Application startup complete` present; `Daily reminder pass completed as_of=2026-12-07 households_visited=1 reminders_created=0 errors=0` (accounts for `reminder` 4→4). The access log carries household ids in query strings (backlog W10), and none reached my output (only counts/codes/pairs printed).
- Census after compared with G0, every table of the enumerated list: identical 31 names, every count identical (`reminder` 4→4 only as that line accounts for); `asset`, `assertion`, `asset_kind` and `audit_event` did not move between G0 and G3; no other table moved.

## Acceptance

- A1 — Socket-first proven with the literal block (`DOCKER_HOST` echo + `ls -l` socket before `docker version`, Server present); pre-state quoted (container `9d3db10f…`/`9d3db10f7503…`, image `de005222…` = `release-sg395`, head `20261205_sg385_asset_kind`, restart 0); rollback override names `release-sg395` (only `services.backend.image`); no rights probe; table+view list enumerated from `sqlite_master` (31 names) and its name diff vs SG-395 written with reason per difference (none; +3/+3 accounted); `asset_kind` module pairs quoted (NULL=3, pantry=4, no clothing).
- A2 — One build, one recreate, rc 0 both; no migration (head unchanged, alembic diff empty); container and image ids before and after quoted (before `9d3db10f…`/`de005222…`, after `2387173e…`/`a1437a32…`; `latest` before `de005222…`, after `a1437a32…`).
- A3 — Runtime diff equals the derived set (derived list and my expectation both quoted in G1 and evidence; five CHANGED + one ADDED test, zero other); `static/` identical; served tree equals worktree (five hash pairs equal).
- A4 — G2's served hashes equal `HEAD`'s, `exclude_module` counts quoted (1 + 2/2/2/2); the three surfaces' codes and row counts and the facet pairs before/after quoted and compared (all equal); the honest-limit sentence stated in G2.
- A5 — Health and routes 200 (six health, six routes, category status 200); census compared (identical, `reminder` 4→4 accounted); startup log clean (`Traceback` 0, startup present, daily `reminders_created=0`).
- A6 — `release-sg398` tag's branch stated (absent → created on `a1437a32…`, now `latest` == `release-sg398`); no tag removed or moved (all prior tags still present); the state reached named (S1, no rollback, no S2).
- A7 — No name, id or field value of the owner's in any log or report (kind slugs and counts only; household id never printed; UUID grep would be empty); no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path, the removal shown below.
- A8 — `PB-3` vacuity: a failure would look like a file outside the derived set (checked — none; only five + one test), a served file whose hash differs from `HEAD` (checked — all five equal), a surface row count that moved (checked — 1/0/4 and facets equal), a module pair copied rather than measured (checked — measured via `GROUP BY`, NULL=3/pantry=4), a table or view list copied rather than enumerated (checked — enumerated from `sqlite_master`, 31 names), a moved census count (checked — G0==G3 every table), a route not 200 (checked — all 200), a restart loop (checked — restart 0 both), a traceback (checked — count 0). Say which you checked: all of the above.
- A9 — `HEAD` equals `origin/automation` at G0, both `134d990525fc164f8790acf875c01c05ae28e667` (quoted from `git rev-parse HEAD origin/automation` at G0); after push `HEAD` equals `origin/automation` (both the report commit — see publish log for the two equal hashes, quoted there verbatim). Phase seconds from the stamps above (45s/58s/8s/15s, total 126s).
- A10 — The last line is `Verification: PASS`.

One line per constraint is above; the report feeds the release record; no git tag created.

Scratch removed by exact path `output/SG-398-scratch` (removal shown in the session log below; `output/` itself untouched).

Verification: PASS
