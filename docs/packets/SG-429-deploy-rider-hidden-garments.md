# SG-429 — One stale test line, then the deploy rider: serve SG-428 (only what the Wardrobe made is hidden; Wardrobe still switched off), prove the served bytes, keep the way back

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes no product byte.** It corrects one line in each of two tests (G1), serves the gated SG-428 work, and writes only those tests, `docs/worklogs/SG-429*`, the scratch path and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: read-only only** — the schema head and a table census, no write, no migration, no data repair. The test in G1 runs on scratch files.
**Restart: one recreate of the backend container**, as the standing rider does.
**Provider: none.** No provider is called, no key is read or printed, no `.env` is opened by you, **no spend**.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54; the standing deploy rule (`AGENTS.md`: every app-changing slice deployed right after it is rated). SG-428's rating is its row in `docs/ratings.md`; its one gate failure is this packet's G1 (`docs/worklogs/SG-428_audit.md`).

## Why this exists

The live app serves `release-sg427` (`docs/releases/2026-12-19-sg427.md`), built at the commit tagged `release-2026-12-19-sg427`. Since then (SG-428) only the backend changed. Expected (`UNVERIFIED` — derive it): **backend runtime** exactly six files (`git diff --name-only release-2026-12-19-sg427..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'`): `app/api/hidden_garments.py` (new), `app/api/v1/assets.py`, `app/api/v1/exports.py`, `app/main.py`, `app/services/asset_kind.py`, `app/services/chat/service.py`. **`static/` unchanged, every file** (no frontend byte changed: `git diff --name-only release-2026-12-19-sg427..HEAD -- frontend/` empty); **no dependency**; **no migration**. Any backend runtime file outside the derived set is a STOP in S0. **This rider ships the switch off and never turns it on**; no `.env` or compose file is touched.

**Census:** enumerate from `sqlite_master` with `type IN ('table','view')`; diff the name list against `docs/worklogs/SG-427_census.txt` with a reason per difference (expected: none). Counts against SG-427's: expected identical apart from what the app's own daily pass and the owner's use account for; any difference is reported with its reason, not a STOP.

## The way back — binds every goal, wins over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the recreate | Stop. The app was never touched |
| **S1** | New container started | If it is not healthy within **120 s**, or restarts, or an item route in G3 answers differently from G0, serve the previous image **once** by the override below, prove health, report. No other retry |
| **S2** | A recovery step itself failed or was denied | Leave things as they are, report outcome `UNKNOWN`, no further attempt |

**Serving the previous image (S1):** write `output/SG-429-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg427`, then `docker compose -f docker-compose.yml -f output/SG-429-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. With no migration, the old image reads the database unchanged. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.**

## G0 — Socket first, and the pre-state

Copy these lines exactly:

```
mkdir -p output/SG-429-scratch/docker-config output/SG-429-scratch/pytest output/SG-429-scratch/db
export DOCKER_CONFIG="$PWD/output/SG-429-scratch/docker-config"
export TMPDIR="$PWD/output/SG-429-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-429/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-429/
docker version
git rev-parse HEAD origin/automation
ls -ld output/*
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. Scratch stays in `output/SG-429-scratch/`; **no `/tmp`, for any command, including `curl -o`** (the lane denies it), removed by exact path at the end; never touch `output/` itself, another slice's scratch or `output/dispatch`. **Never `find /data -newer`, or any listing of live data, as proof of absence** (I72). **Run `date +%s` at the start of every goal and quote the stamps**; the report computes each phase's seconds from them — **exact integers, never `≈`**.

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-12-19-sg427.md`:** container `75c12edf…`, image `c1aae768…`, head `20261205_sg385_asset_kind`, restart count 0. `docker inspect` only with `--format` and named fields; **quote ids by their first 12 characters only, copied from the command's output**. A different running image you cannot account for is a STOP in S0; a higher restart count on the same image is reported, not a STOP.
- `storagegenie-backend:release-sg427` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-429-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- A **read-only census** of every table, the table and view list **enumerated from `sqlite_master`**: open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Counts only. Then the name diff, written to `docs/worklogs/SG-429_census.txt`.
- **Module count (read-only, same census connection):** `SELECT module, COUNT(*) FROM asset_kind GROUP BY module` — quote the pairs (expected NULL=3, pantry=4; `UNVERIFIED`). **A `clothing` pair is a STOP in S0.** Also `SELECT COUNT(*) FROM assertion WHERE field_path = 'plugin:wardrobe/colour'` (expected 0).
- **Household count (read-only, same connection):** `SELECT COUNT(*) FROM household` — the number only.
- **Surfaces before (read-only, household id and item ids from the database, never printed):** `GET /v1/analytics/summary?household_id=<id>` — the status code and every stat's id and value only (never `source` text); `GET /v1/assets/facets?household_id=<id>` — the `kind`, `asset_type` and `status` pairs; `GET /v1/assets?household_id=<id>` — the status code and the **count** of items only; `GET /v1/taxonomy` — the status code and the count of categories; **for every item: `GET /v1/assets/<item>?household_id=<id>` — only how many answered each status code** (expected: all 200), and the same for `GET /v1/plugins/expiry-tracker/assets/<item>/classification?household_id=<id>`; one made-up id `no-such-item` → the status code; `GET /v1/export?household_id=<id>` — the status code and the number of `assets` rows only, the body never written to a file or printed; `GET /v1/wardrobe/palette`, `GET /v1/wardrobe/garments?household_id=<id>` and `GET /v1/wardrobe/garments/x?household_id=<id>` — the status code only (expected 404 each). **Never `POST`, `PATCH` or `DELETE` anything; never `POST /v1/analytics/insights`; never `POST /v1/evidence`.** Never an item name or id.
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights.

## G1 — The stale test line

`backend/tests/test_sg098_enrich_endpoint.py:167` pins the text of `main.py`'s include line, which SG-428 changed on purpose. Replace that one assertion with `assert "app.include_router(enrich_router, prefix=\"/v1\"" in source` (the same text without its closing bracket), nothing else.

**And the test that leaves files behind:** `backend/tests/test_sg409_exif_thumbnail.py:16-17` writes into the repository's `output/SG-409-scratch/` on every full run; SG-428's gate left it there and the lane refused this rider (`dirty_unattributable`, 2026-12-19). Change only its root: `TEST_ROOT = Path(tempfile.mkdtemp(prefix="storagegenie-sg409-exif-"))` with `import tempfile`, as `backend/tests/test_assertions.py:10` does, and drop `REPO_ROOT` (and its use) if nothing else needs it. Its assertions do not change. Prove it: no `output/SG-409-scratch` exists after the run below (if one exists before it, list it and say so; do not delete it).

Then from `backend/`, with `TMPDIR` on the scratch path and with `PATH` carrying `$PWD/venv/bin`, `PYTEST_ADDOPTS="--basetemp=<root>/output/SG-429-scratch/pytest"`, `DATABASE_URL` and `STORAGE_ROOT` on absolute scratch paths: `python -m pytest -q tests/test_sg098_enrich_endpoint.py tests/test_sg428_hidden_garments.py tests/test_sg409_exif_thumbnail.py` → 0 failed, counts quoted. Commit it alone. The full suite is **not** rerun: SG-428's gate passed 945 tests on this same product code with this as the only failure. **If it still fails: STOP in S0, no deploy.**

## G2 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0. If cache-satisfied, compare the image's runtime tree against the worktree; do not assume. Report where `storagegenie-backend:latest` points before and after.
- **The runtime diff** between the running image and the new one, over the whole served `/app` tree. **Derive the expected backend set yourself** with the command in § Why — my expectation, labelled as such: the six files. `static/`: every file byte-identical, the JS bundle, the CSS and both Instrument Sans `.woff2` listed with their hashes; a differing bundle name or hash is reported with the cause, a STOP in S0 only if `index.html` names a file the image lacks. Any measured backend file outside the derived set is a STOP in S0. **To hash the new image's tree before the recreate, this command is authorised:** `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` (and the same on `release-sg427`) — no mounts, no env file, no port.
- Alembic head unchanged before and after; **no migration command**.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. **Now S1.** New container id, image id, `Cmd`, restart count, health; the measured recreate-to-healthy seconds.
- **Tag what now serves:** `storagegenie-backend:release-sg429` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; every existing `release-sg*` tag and `recovery-sg270` stay.

## G3 — The new code is served, switched off, and nothing else moved

- From the **served container's own files**: `grep -c 'reject_hidden_garment'` on `/app/app/main.py` ≥ 6 (one import, five routers; adjust the path to the served tree) and `grep -c 'def exclude_hidden_garments'` on the served `asset_kind.py` = 1 — and the same two on the previous image → 0 (the control).
- **The switch is off in the running app:** `docker exec <backend container> python -c "from app.config import settings; print(settings.sg_wardrobe_enabled)"` → `False`, quoted (one boolean, no other setting printed).
- **The rule is attached in the running code:** `docker exec <backend container> python -c "…"` that imports `app.main` and prints **only** the number of routers included with the dependency or, where that is awkward, the count of `reject_hidden_garment` in `inspect.getsource(app.main)` — one integer, nothing else.
- **Surfaces after**, the same reads as G0: every status count, stat value, facet pair, the catalog count, the export row count and the taxonomy count **equal G0's**; the three Wardrobe GETs → **404**; `/wardrobe`, `/wardrobe/add`, `/wardrobe/x`, `/wardrobe/x/edit` → 200 (the app shell). **An item route that answered 200 in G0 and does not now is the S1 rollback condition**; any other difference is a finding reported with both sets, never repaired.
- **Never change an item on the live app.**

**Honest limit:** no garment exists on the live app, so hiding one is proved only by SG-428's tests; that a general item typed *shoes* now stays in the catalog is likewise proved by those tests, never by creating one here. State that.

## G4 — The app answers, and nothing moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` returns 200 — the status code only. Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter; the access log carries household ids in query strings (backlog W10), and none may reach your output. Census after compared with G0, every table of the enumerated list; **`reminder` may rise only as that line accounts for**; `asset`, `assertion`, `asset_kind`, `evidence` and `audit_event` must not move between G0 and G4; any other table moving is reported at once.

## Acceptance criteria

- **A1** — Socket-first proven with the literal block; pre-state quoted; the rollback override names `release-sg427`; no rights probe; the table and view list enumerated from `sqlite_master` and its name diff against SG-427 written; the module pairs, no `clothing` pair, the colour-fact count and the household count quoted.
- **A2** — G1's two test corrections, the three test files passing with counts, `ruff check` on both edited files clean, their own commit, and no new `output/SG-409-scratch`; then one build, one recreate, rc 0; no migration; container and image ids before and after, 12 characters each.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted); `static/` as derived; served tree equals worktree.
- **A4** — G3's greps with their control, the served `False`, the attached count, the page routes and the palette 404 quoted; every G0 surface compared after; the honest-limit sentence.
- **A5** — Health and routes 200; census compared; startup log clean.
- **A6** — `release-sg429` tag stated; no tag removed or moved; the state reached (S0, S1, S1 with rollback, S2) named.
- **A7** — No name, id or field value of the owner's in any log or report (kind slugs and counts are allowed); no key or `.env` read or printed; no provider; no browser; no live database write; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a live item that stopped answering, a backend file outside the derived set, a static file that changed, a Wardrobe API route answering 200, the switch read as `True`, a `.env` or compose change, a live POST/PATCH/DELETE, a surface count that moved, a module pair copied rather than measured, a moved census count, a route not 200, a restart loop, a traceback. Say which you checked.
- **A9** — the G0 `git rev-parse HEAD origin/automation` pair quoted in the report (the receipt note carries the Work-HEAD); phase seconds from the stamps, exact; if the wrapper's elapsed time and your stamps differ, say what ran before the first stamp.
- **A10** — The last line is `Verification: PASS`, `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/tests/test_sg098_enrich_endpoint.py` (the one assertion), `backend/tests/test_sg409_exif_thumbnail.py` (its root folder only) and `docs/worklogs/SG-429*` in git; `output/SG-429-scratch/`; the one `release-sg429` tag; the backend container, recreated once (twice only through S1's rollback).
- **No product, config, schema, migration or dependency byte.** No other service touched. No data repair; no script under `/app/scripts/` run. Stored photos and files untouched.
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean but for the untracked `output/` that was there before.
- **Authorised runtimes:** the docker and compose commands named here, `curl` to `127.0.0.1`, `grep` on the served files, a read-only SQLite census, the G1 pytest command, `ruff`, `date`, and git as in § Report (`git add` by exact path, `git commit`). Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

`docker version` **120 s**; build **900 s**; recreate **300 s**; health wait **120 s**; G1 tests **300 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. **Publish before the bound at 1200 s.** Expected ≈200 s engine (`UNVERIFIED — my estimate`: SG-427 137 s by the wrapper, plus two test files). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-429_report.md`, evidence beside it (`docs/worklogs/SG-429_*`), each evidence file small: the runtime diff as changed paths with both hashes, not full-tree dumps. **One fact per line, no paragraph over three lines.** The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈200 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-429`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-429 | Report: docs/worklogs/SG-429_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or the honest stop or failure reason.
