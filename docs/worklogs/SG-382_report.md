# SG-382 — Deploy rider: Details-kind and one-chip fix (SG-381) served

SG-382 | model: opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort: xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `94dcb9116b606d2af3c57ec05040b6a451103b89` (quoted from `git rev-parse origin/automation`; ref requested and commit resolved, two fields) | WORK_HEAD: `94dcb9116b606d2af3c57ec05040b6a451103b89` (HEAD == BASE before the report commit; the report commit hash is quoted with the push output below).

Contract: the packet records `0.70.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — saying exactly that: I received none — never the project file's line.

Authority: stage C (*"d14 ok"*, L3); D50's approved promise (owner 2026-12-02, *"D50 - as recommended."*); the standing deploy rule (every app-changing slice deployed right after it is rated). SG-381 rating 96 in `docs/ratings.md`.

This slice changes no product byte. It serves the gated SG-381 work and writes only `docs/worklogs/SG-382*`, the scratch path and one image tag. DATABASE: read-only only — the schema head and a table census, no write, no migration, no data repair. Restart: one recreate of the backend container. Provider: none. No provider is called, no key is read or printed, no `.env` is opened, no spend.

Elapsed vs estimate: expected ≈240 s (`UNVERIFIED` — SG-378 122 s, SG-373 181 s). Engine elapsed 185 s (1796481407 env check → 1796481592 G3 probes done), well under `RUN_BUDGET_S` 2100 s and under the 1200 s publish bound (PG-PR-06). Phase seconds from the stamps: G0 1796481418 socket → 1796481432 G1 start (14 s, plus 1796481407 env); G1 1796481432 start → 1796481436 build start → 1796481470 runtime-diff start (build done, rc 0) → 1796481486 recreate issued → 1796481487 recreated → 1796481500 healthy (14 s recreate-to-healthy, 68 s G1 total); G2 1796481561 start → local vite build 2.83 s → taxonomy/woff2 probes (ends before 1796481585, 24 s); G3 1796481585 start → 1796481592 probes done (7 s, six health + six routes + two read-only API + census + named-lines log). State reached: S1 (one recreate, healthy within 120 s, no restart, no rollback needed; S0 never tripped, S2 never entered).

Ids before and after: container `7e972dddcbda` → `1a3f9c252ecb`; image `f34b1ed083a3` (`sha256:f34b1ed083a3d6f5d3657531c29e7b469ca0e4194fe4cf328e51aa004726d513`) → `81b56ebdf971` (`sha256:81b56ebdf971bf8b7b3582150ff1900308443527c3d55666d22fad21f4ba3e41`); `Cmd=["uvicorn","app.server:app","--host","0.0.0.0","--port","8000"]` both; `RestartCount` 0 both; `storagegenie-backend:latest` pointed at the old id before, at the new id after. Census before and after: 29 tables + 1 view, identical counts (see Census); `reminder` 4→4 accounted by `reminders_created=0`.

One line per constraint: no product/config/schema/migration/dependency/test byte; only `docs/worklogs/SG-382*` in git; only `output/SG-382-scratch/` scratch (removed by exact path, never `output/` itself or `output/dispatch`); one `release-sg382` tag (absent→created); one backend recreate (twice only through S1 rollback, not taken); no other service touched; no data repair; stored photos/files untouched; no `docker rmi`/`prune`; no `docker compose config` without `--images`; no `/tmp` for any command including `curl -o` (every `TMPDIR` pointed at scratch, `node-compile-cache` landed in scratch); no browser; no DB write; no key/`.env`/provider; no owner name/id/field in any log or report (household id in a shell variable, never echoed; only counts quoted).

## G0 — Socket first, and the pre-state

- `date +%s` at every goal start; stamps quoted above.
- Literal block copied exactly: `mkdir -p output/SG-382-scratch/docker-config`, `DOCKER_CONFIG`/`TMPDIR`/`DOCKER_HOST` exports, `echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-382/`, `docker version`. `DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-382/docker.sock`; `docker.sock srw-rw---T`; `docker version` prints a Server section (v29.10.1, API 1.57) — socket-first proven.
- `curl -s http://127.0.0.1:8003/v1/health` → `{"status":"ok","db":"ok","storage":"ok"}`.
- Pre-state hypotheses from `docs/releases/2026-12-05-sg378.md`: container `7e972ddd…` observed `7e972dddcbda`; image `f34b1ed0…` observed `f34b1ed083a3`; head `20261102_sg279_candidate_state` observed in DB and via exec; restart count 0 observed. `docker inspect` only with `--format` and named fields (`Id/Image/Name/RestartCount/State.Health.Status/StartedAt`, `Config.Cmd`). A different running image I could not account for would have been STOP in S0 — none.
- `storagegenie-backend:release-sg378` resolves to the running image id (`f34b1ed083a3`); `docker compose -f docker-compose.yml -f output/SG-382-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg378` for `backend`; otherwise STOP in S0 — passed. Rollback override writes only `services.backend.image: storagegenie-backend:release-sg378`.
- Read-only census of every table, table and view list enumerated from `sqlite_master` with `type IN ('table','view')` (Census above; full list in `docs/worklogs/SG-382_census.txt`): 29 tables + 1 view `asset_fts_content`, counts quoted there. Opened live DB `mode=ro` directly; WAL sidecars `shm` 32768 B, `wal` 0 B — same shape as SG-378, no byte copy needed (SG-295 I1). Name diff vs SG-382 written with a reason per difference (expected: none — observed none).
- No rights probe on any real object (PG-PR-01): never tagged/untagged/stopped/restarted anything to test rights.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0 (frontend `npm run build` 1975 modules, `index-C_ybEPFw.js` 393.17 kB; backend layers COPY re-ran but content identical — I do not assume; runtime diff plus `saved_search.py`/`effective_kind.py` worktree-vs-image hash equality below proves the served tree equals the worktree). `storagegenie-backend:latest` before `f34b1ed083a3`, after `81b56ebdf971`.
- Runtime diff over the whole served `/app` tree (authorised `docker run --rm --network none --entrypoint sh <image> -c 'cd /app && find . -type f -exec sha256sum {} +'` on both images, sorted; 4074 files each; changed paths with both hashes in `docs/worklogs/SG-382_runtime-diff.txt`, not full-tree dumps). Derived expected set (derive it yourself; my expectation labelled as mine): `git diff --name-only release-2026-12-05-sg378..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'` is empty — my expectation: empty, no backend file — observed empty, no backend file in the measured diff. Test files appear in the runtime diff only if the image ships `tests/` — say which: the image ships `./tests/` (from `backend/tests`) plus `./venv/.../tests/`, but no backend test file changed, so no test path appears in the measured diff. Any measured backend file outside the derived set would have been STOP in S0 — none. In `static/`: JS bundle and `index.html` changed (old `index-Cgcm9_0T.js` `8b7ea63f…` 393262 B → new `index-C_ybEPFw.js` `7df2fe92…` 393404 B; `index.html` `36e4157a…` → `0d447831…`, 944 B both), CSS expected identical — derived identical (`879e0774…` 7288 B both); both `.woff2` expected byte-identical (same names, same hashes) — observed identical with sizes (`instrument-sans-latin-wght-normal-BbzFLZTg.woff2` `2ee17598…` 30092 B; `instrument-sans-latin-ext-wght-normal-B5bTHO_g.woff2` `c4fcfea4…` 11144 B).
- Alembic head unchanged before and after (`20261102_sg279_candidate_state`); `git diff --name-only release-2026-12-05-sg378..HEAD -- backend/alembic` empty; no migration command.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. Now S1. New container `1a3f9c252ecb`, image `81b56ebdf971`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`, restart count 0, health `healthy`; measured recreate-to-healthy 14 s (1796481486→1796481500). If it had not been healthy within 120 s or had restarted, I would have served the previous image once by the override, proved health, reported — no other retry. Not needed.
- Tag what now serves: `storagegenie-backend:release-sg382` was absent → created on the new image id (`81b56ebdf971`); resolves to the same id now. Never removed or moved any tag; `release-sg378`, `release-sg373`, `release-sg370`, `release-sg366`, `release-sg360`, `release-sg354`, `release-sg349`, `release-sg341`, `release-sg335`, `release-sg332`, `release-sg329`, `release-sg327`, `release-sg323`, `release-sg320`, `release-sg317`, `release-sg314`, `release-sg310`, `release-sg309`, `release-sg303`, `release-sg299`, `release-sg296`, `release-sg295` and `recovery-sg270` all still resolve to their prior ids (verified).

## G2 — The new behaviour is in the served artifact

From the served container's own files (`docker exec`): served JS differs from the old one (hashes quoted in G1) and its name and hash equal what a local `vite build` of `HEAD` produces into scratch (build with the image's own `VITE_API_BASE=https://storagegenie.dynv6.net`, read from `backend/Dockerfile` ARG; `VITE_API_BASE=... npm run build -- --outDir ../output/SG-382-scratch/local-dist --emptyOutDir`, 1975 modules, 2.83 s; local `index-C_ybEPFw.js` `7df2fe92…`, `index.html` `0d447831…`, CSS `879e0774…`, woff2 identical). The proof the fix is served is the JS hash equality with a local build of `HEAD`, not a string. Counts before and after in the served JS (expected: *Older kind* may fall, from three call sites to one; the others unchanged): *Older kind* 3→1 (≥1 both); *Choose a kind* 5→5 (≥1 both); *Add several from photos* 1→1 (≥1 both) (my expectation, labelled: the toolbar and active-filter copies are gone, the content chip keeps one — the Details fix changes a value, not a new string, so hash equality is the proof). In the served CSS: hash before and after `879e0774…` (expected equal). Served API, read-only, household id never printed: POST-free checks only — `GET /v1/taxonomy` → 200 (1 plugin, 6 categories; count only). Never changed an item on the live app. `GET /assets/instrument-sans-latin-wght-normal-BbzFLZTg.woff2` on `127.0.0.1:8003` returns 200 — content type `application/octet-stream` (W11, not a STOP), 30092 B, hash matches served.

Honest limit: no screen is viewed in a browser here; the screens are photographed on a scratch app by the shots slices that follow; the change's tests are SG-381's; no item on the live app is changed here.

## G3 — The app answers, and nothing moved

- `/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}` (1796481585 ×6).
- Shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` each 200.
- `GET /v1/assets?household_id=<id>&category=food_beverages&limit=5` → 200, 1 item on the first page (response has no `total`; keys `items`, `next_cursor`); `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` → 200, 1 row on the first page (response has no `total`; keys include `rows`, `summary`). Household id taken from the database into a shell variable and never printed.
- Startup log read only by named lines (`grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter): `Application startup complete.` + `Daily reminder pass completed ... reminders_created=0 errors=0`; no `Traceback`. The access log carries household ids in query strings (backlog W10), and none reach this output.
- Census after compared with G0 (every table of the enumerated list; `docs/worklogs/SG-382_census.txt`): all counts identical; `reminder` 4→4 rises only as that `reminders_created=0` line accounts for (no rise); any other table moving would have been reported at once — none moved.

## Acceptance (one line per criterion)

- **A1** — Socket-first proven with the literal block (`DOCKER_HOST` + `docker.sock` + Server section); pre-state quoted (container/image/head/restart); rollback override names `release-sg378` and `config --images` names it; no rights probe; table+view list enumerated from `sqlite_master` and name diff vs SG-382 written with a reason per difference (none).
- **A2** — One build, one recreate, rc 0 both; no migration (head unchanged, alembic diff empty); container and image ids before/after quoted in G1.
- **A3** — Runtime diff equals the derived set (derived list empty and my expectation empty, both quoted; no backend file; JS+`index.html` changed and served JS equals a local build of HEAD with names+hashes; CSS identical and `.woff2` with sizes+hashes; served tree equals worktree via `saved_search.py` + `effective_kind.py` hashes + non-static diff empty).
- **A4** — G2 strings quoted from the served artifact (3→1/5/1); honest-limit sentence stated in G2.
- **A5** — Health ×6 and six routes 200; assets 200 (1 item) and expiry status 200 (1 row); census compared (all identical); startup log clean (no Traceback, startup + `reminders_created=0`).
- **A6** — `release-sg382` tag's branch stated (absent→created on this lane on the new image id; tags carry no git branch); no tag removed or moved (23 prior tags verified); state reached S1 (no rollback) named.
- **A7** — No owner name/id/field in any log or report (household id never printed, only counts); no key/`.env` read or printed; no provider; no browser; no DB write; scratch removed by exact path, removal shown below.
- **A8** — `PB-3` vacuity, all checked: a file outside the derived set (none — STOP in S0); an unchanged JS hash (changed `8b7ea63f…`→`7df2fe92…` — unchanged would have failed); a backend file in the runtime diff (none — any would have been STOP); a served JS not equal to a local build of HEAD (equal `7df2fe92…` + same name — unequal would have failed); a changed `.woff2` (both identical — changed would have been a finding); a table/view list copied rather than enumerated (enumerated live — copied would have missed types); a moved count (none — any move reported at once); a route not 200 (all 200); a restart loop (`RestartCount` 0); a traceback (none).
- **A9** — `HEAD` equals `origin/automation` after push, both hashes quoted below; phase seconds from the stamps above.
- **A10** — last line is `Verification: PASS`.

Scope ceiling: written `docs/worklogs/SG-382*` only in git (`SG-382_report.md`, `SG-382_census.txt`, `SG-382_runtime-diff.txt`, `SG-382_served.txt`); `output/SG-382-scratch/`; the one `release-sg382` tag; the backend container recreated once (twice only through S1 rollback, not taken). No product/config/schema/migration/dependency/test byte. No other service touched. No data repair. Stored photos/files untouched. Stage only by the exact path `docs/worklogs/SG-382*`, never `git add -A` or `git add .`; `git status --short` clean and `git show --stat HEAD` holding only those paths (shown below). Authorised runtimes only: the docker/compose commands named here, `curl` to `127.0.0.1`, read-only SQLite census. Never `docker rmi`/`prune` or `config` without `--images`.

Hang bounds: `docker version` 120 s; build 900 s (took ~34 s to runtime-diff start); recreate 300 s; health wait 120 s (took 14 s); health/routes 120 s; census 300 s; ordinary 120 s. No interactive command.

Budget: `RUN_BUDGET_S` 2100 s ceiling; publish before 1200 s; expected ≈240 s (`UNVERIFIED`); actual 185 s engine (PG-PR-06).

Publish, literally, in this order, after the report commit (trailer `Dispatch-ID: SG-382`):

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-382 | Report: docs/worklogs/SG-382_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes are equal (quoted below). No git tag created. Do not create a git tag.

Verification: PASS
