# SG-370 report — deploy rider: serve the D50 server change (SG-369)

SG-370 | model `opencode-go/muse-spark-1.3-contributor` effort `xhigh` (read from `DISPATCH_MODEL`/`DISPATCH_EFFORT`) | workdir `/home/andrei/StorageGenie` | remote `git@github.com:Andovol/StorageGenie.git` | BASE ref `origin/automation` resolved to `eeaadd3fd796e9539d72861beb9929a8f009c4e0` | WORK-HEAD (pre-report-commit) `eeaadd3fd796e9539d72861beb9929a8f009c4e0`.

Contract: recorded `0.70.0` (`AGENTS.md`). The lane denies reading the contract folder; I did not try. My own contract's version line, as I received it: I received none. The denial is expected and is not a STOP.

Elapsed: engine ≈140 s vs ≈280 s estimate (UNVERIFIED — my estimate: SG-366 ≈241 s, SG-360 ≈298 s); phases G0 42 s (1796225753→1796225795), G1 56 s (1796225795→1796225851), G2 21 s (1796225851→1796225872), G3 19 s (1796225872→1796225891), all from `date +%s` stamps quoted in the goals. Runtime against budget well inside the lane's `RUN_BUDGET_S=2100` and the 1200 s publish bound. State reached: **S1, no rollback** — new container healthy 3 s after `up`, restart count 0, never unhealthy, so the rollback override stayed written-but-unused. (S0 passed before the recreate: runtime diff equals the derived set, `static/` identical, rollback tag resolved, no rights probe.)

Ids before → after: container `8d2c61271e30` → `1841b011d298` (name `storagegenie-backend-1` both); image `a0eaac1b4e05` (`sha256:a0eaac1b4e05b508026eee6b069588df0c16496cb25a59111ebf221e9be53f47`) → `53b3ffed1c6d8` (`sha256:53b3ffed1c6d82585c85506b79c1237866d85650ae21dbae709c49646d74f566`); `Cmd` `[uvicorn app.server:app --host 0.0.0.0 --port 8000]` both; `RestartCount` 0 both; health `healthy` both (docker health `starting`→healthy; app `/v1/health` ok 3 s after recreate). `storagegenie-backend:latest` pointed at `a0eaac1b…` before the build and `53b3ffed…` after. `release-sg370` was ABSENT → created on the new image id; it resolves to the same id as `latest`. Untouched: `release-sg366` still `a0eaac1b4e05`, plus `release-sg360`, `release-sg354`, `release-sg349`, `release-sg341`, `release-sg335`, `release-sg332`, `release-sg329`, `release-sg327`, `release-sg323`, `release-sg320`, `release-sg317`, `release-sg314`, `release-sg310`, `release-sg309`, `release-sg303`, `release-sg299`, `release-sg296`, `release-sg295` and `recovery-sg270` — no tag removed or moved.

Census before → after: IDENTICAL in every table and the one view (29 tables + 1 view; `reminder` 4 → 4, accounted by `reminders_created=0`); head `20261102_sg279_candidate_state` both. Full tables in `docs/worklogs/SG-370_census.txt`.

Constraints, one line each: this slice changes no product byte (report + `SG-370_*` evidence only in git; one image tag; one backend recreate); database read-only only (schema head + table census, `mode=ro`, counts only, WAL sidecars 32768/0 B at G0, live DB opened `mode=ro` directly, no write/migration/repair); one recreate of the backend container (twice only through S1's rollback — not taken); no provider called and no key read or printed (no `.env` opened by me); no spend; contract 0.70.0 recorded, own line received none, contract folder never touched; stage C authority (`d14 ok`, L3; owner 2026-12-02 D50 as recommended); no second copy of shared rules; no data repair; stored photos/files untouched; health proves database plus storage; second-opinion rule not triggered (no 🟠/🔴 item); scratch in `output/SG-370-scratch/` only (no `/tmp`, including `curl -o`), removed by exact path with removal shown; never `output/` itself or `output/dispatch`; no `docker rmi`/`image prune`/`system prune`/`config` without `--images`.

## G0 — socket first, and the pre-state

Literal block run first (stamp 1796225753): `mkdir -p output/SG-370-scratch/docker-config`, the three exports (`DOCKER_CONFIG`, `TMPDIR`, `DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-370/docker.sock"`), `echo "$DOCKER_HOST"` → `unix:///run/dispatch-storagegenie-SG-370/docker.sock`, `ls -l /run/dispatch-storagegenie-SG-370/` (socket `srw-rw---- … docker.sock`), `docker version` printing a **Server** section (Community 29.10.1, server API 1.57).

- `curl -s http://127.0.0.1:8003/v1/health` → `{"status":"ok","db":"ok","storage":"ok"}`.
- Pre-state hypotheses from `docs/releases/2026-12-02-sg366.md`: container `8d2c6127…` (full `8d2c61271e30d2be6a87a01a75404934c3be2b9f6c303ea05ad2e36f7cd57626`, name `storagegenie-backend-1`) ✓, image `a0eaac1b…` (full `sha256:a0eaac1b4e05b508026eee6b069588df0c16496cb25a59111ebf221e9be53f47`) ✓, head `20261102_sg279_candidate_state` (in DB, `mode=ro`) ✓, restart count 0 ✓. `docker inspect` used only with `--format` and named fields. A different running image I could not account for would have been a STOP in S0 — none found.
- `storagegenie-backend:release-sg366` resolves to the running image id (`a0eaac1b4e05…` both); `docker compose -f docker-compose.yml -f output/SG-370-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg366` for `backend` — rollback path proven before the recreate, otherwise STOP in S0. Override file sets only `services.backend.image: storagegenie-backend:release-sg366`.
- No rights probe on any real object — never tagged, untagged, stopped or restarted anything to test rights.
- Read-only census enumerated from `sqlite_master` with `type IN ('table','view')`: 29 tables + 1 view (`asset_fts_content` as `view`, 7 rows), counts in `docs/worklogs/SG-370_census.txt`; name diff against SG-366's list written there with a reason per difference (expected: SG-366's 29 tables plus the one view).

## G1 — one build, one recreate

- One `docker compose build backend`, rc 0 (stamp window 1796225795→1796225851 start; build itself ≈40 s). Frontend layers CACHED; fresh from `COPY backend/ ./`. `:latest` before `a0eaac1b…`, after `53b3ffed…` (full ids above). Not cache-satisfied, so no worktree-vs-runtime assumption was needed — the runtime diff below proves equality instead.
- Runtime diff over the whole served `/app` tree (4071 → 4073 files, authorised command `docker run --rm --network none --entrypoint sh <image> -c 'cd /app && find . -type f -exec sha256sum {} +'` on both images, no mounts/env/port): added=2, removed=0, changed=2 — full list in `docs/worklogs/SG-370_diff.txt`. Derived set (my derivation): `git diff --name-only release-2026-12-02-sg366..HEAD -- backend/ ':!backend/alembic'` = `backend/app/api/v1/assets.py`, `backend/app/schemas/asset.py`, `backend/app/services/effective_kind.py`, `backend/tests/test_sg369_effective_kind.py`; my expectation, labelled as such: the three app files above (plus the test file if `tests/` ships — it does ship). Changed paths equal the derived set: CHANGED `./app/api/v1/assets.py`, CHANGED `./app/schemas/asset.py`, ADDED `./app/services/effective_kind.py`, ADDED `./tests/test_sg369_effective_kind.py` (old/new hashes in `SG-370_diff.txt`; new hashes equal the worktree hashes `c7eb8749…`, `22afcace…`, `0191a259…`, `e2e061d3…`). Any file outside the derived set would have been a STOP in S0 — none found.
- `static/` expected byte-identical: JS `efe6c598…`, `index.html` `a3ffe4e7…`, CSS `879e0774…`, both `.woff2` (`c4fcfea4…`, `2ee17598…`) — each identical old vs new, listed with hash in `docs/worklogs/SG-370_static.txt`.
- Alembic head unchanged (`20261102_sg279_candidate_state` in DB before and after); `git diff` set above holds no `backend/alembic` byte; no migration command.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0 (recreate issued 1796225839, healthy 1796225842 → 3 s recreate-to-healthy, inside 120 s). Now S1. New container/image/Cmd/restart/health quoted above.
- Tag `storagegenie-backend:release-sg370` on the new image id: ABSENT before → created (`docker tag …:latest …:release-sg370`, rc 0); resolves to the same id as `latest`. Branch: created on this lane on the new image id (tags have no branch; no existing tag moved). Protected tags listed above — none removed or moved.

## G2 — the new behaviour is in the served app

From the served container's own files (`docker exec storagegenie-backend-1 sha256sum /app/app/services/effective_kind.py`): served hash `0191a2592cf4f790ebcfd869d20921ce2077d95f7c2e3e059aa18875ff73d850` equals worktree `backend/app/services/effective_kind.py` — equal; file present (`-rw-r--r-- … 4403 …`).

Against `127.0.0.1:8003`, household id taken from the database and never printed (counts and slugs only in `docs/worklogs/SG-370_checks.txt`):

- `GET /v1/assets?household_id=<id>&limit=20` → 200; items=7, items_with_kind/items = 7/7; items with `kind != asset_type` = 1 (a count, no names).
- `GET /v1/assets/facets?household_id=<id>` → 200; response has the four keys `asset_type`, `status`, `has_evidence`, `kind`; sum of the `kind` counts = 7; live items `SELECT count(*) FROM asset WHERE household_id=? AND status != 'ARCHIVED'` (read-only) = 7 — equal.
- Most frequent `kind` key in the facet: `dairy` (category slug, not personal), facet count 2. `GET /v1/assets?household_id=<id>&kind=dairy&limit=100` → 200, pages=1, filtered items=2, facet count=2 — equal (no `next_cursor` beyond page 1).

Honest limit: no screen changes in this release — the screens still read `asset_type` until the D50 screens build ships; no item on the live app is changed (asset count 7 before and after; census identical).

## G3 — the app answers, and nothing moved

- `/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}` (from stamp 1796225872).
- Shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` each return 200.
- `GET /v1/assets?household_id=<id>&category=food_beverages&limit=5` → 200, `items` on the first page 1 (response has no `total`). `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` → 200, `rows` on the first page 1. Household id taken from the database, never printed; only status codes and counts quoted, no names, ids or field values.
- Startup log read only by named lines (`grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter): `Application startup complete.` present; `Daily reminder pass completed … reminders_created=0 errors=0` present; no `Traceback`. The access log carries household ids in query strings (backlog W10) — no access-log line was read or quoted.
- Census after compared with G0: every table of the enumerated list identical (29 tables + 1 view; `reminder` 4 → 4, accounted for by `reminders_created=0`); any other table moving would have been reported at once — none moved. Head still `20261102_sg279_candidate_state`.

## Acceptance

- **A1** — Socket-first proven with the literal block (`DOCKER_HOST` echoed, socket listed, `docker version` Server section); pre-state quoted (all four hypotheses matched); rollback override names `release-sg366` (`config --images` proves it); no rights probe; table+view list enumerated from `sqlite_master` (`type IN ('table','view')`, 30 names) and its name diff against SG-366 written to `SG-370_census.txt` with a reason per difference.
- **A2** — One build, one recreate, rc 0 both; no migration (head unchanged, derived set holds no alembic byte); container and image ids before/after quoted.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted; old/new hashes per path in `SG-370_diff.txt`); `static/` byte-identical with hashes (`SG-370_static.txt`); served tree equals worktree (four new hashes equal worktree).
- **A4** — G2's three checks quoted with their numbers (7/7, 7=7, 2=2; top key `dairy`); the honest-limit sentence stated in G2.
- **A5** — Health ×6 and six routes quoted 200; category + expiry-tracker 200 with first-page counts; census compared identical; startup log clean by named lines.
- **A6** — `release-sg370` tag's branch stated (created on this lane on the new image id; tags carry no git branch); no tag removed or moved (20 protected tags listed still present); the state reached (S1, no rollback) named.
- **A7** — No name, id or field value of the owner in any log or report (household id never printed; only counts/slugs); no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path (removal shown below).
- **A8** — `PB-3` vacuity, one line each, all checked: no file outside the derived set (4 paths only); `static/` unchanged (a change would have failed); every item carries `kind` (7/7 — a missing key would have failed); facet carries `kind` (present — absent would have failed); `kind` sum 7 equals live 7 (unequal would have failed); `kind=dairy` count 2 equals facet 2 (unequal would have failed); table/view list enumerated live (not copied — a copied list would have missed the `table`→`view` typing); no moved count (all identical — a move would have been reported); every route 200 (a non-200 would have failed); no restart loop (`RestartCount` 0); no traceback.
- **A9** — `HEAD` equals `origin/automation` after push, both hashes quoted below; phase seconds from the stamps above.
- **A10** — last line is `Verification: PASS`.

Publish, literally, in this order, after the report commit (trailer `Dispatch-ID: SG-370`):

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-370 | Report: docs/worklogs/SG-370_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes are equal (quoted below). No git tag created.

Verification: PASS
