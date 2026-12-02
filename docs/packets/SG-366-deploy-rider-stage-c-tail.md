# SG-366 — Deploy rider: serve the stage C tail (SG-364, SG-365), prove the served bytes, diff the census table names, keep the way back

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes no product byte.** It serves the gated SG-364–SG-365 work and writes only `docs/worklogs/SG-366*`, the scratch path and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: read-only only** — the schema head and a table census, no write, no migration, no data repair.
**Restart: one recreate of the backend container**, as the standing rider does.
**Provider: none.** No provider is called, no key is read or printed, no `.env` is opened by you, **no spend**.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** stage C (*"d14 ok"*, L3); owner 2026-12-02: *"the tail slice for I44–I51 …, its gate slice and a rider (the rider diffs census table names vs SG-354, I52)"*; the standing deploy rule (`AGENTS.md`). SG-364 95, SG-365 (gate green: frontend 621/621) — ratings in `docs/ratings.md`.

## Why this exists

The live app serves `release-sg360` (`docs/releases/2026-11-29-sg360.md`), built at the commit tagged `release-2026-11-29-sg360` (`8d9b0177`). Since then only the frontend changed (SG-364–SG-365: `App.tsx`, `AssetForm.tsx`, `CandidateCard.tsx`, `EvidenceGallery.tsx`, `ProductGrid.tsx`, `AppHeader.tsx`, `AssetDetailPage.tsx`, `CapturePage.tsx`, tests), expected (`UNVERIFIED` — derive it): **backend** none (`git diff --name-only 8d9b0177..HEAD -- backend/ ':!backend/alembic'` empty); **no dependency**; **no migration**. So the expected runtime change is `static/` only: the JS bundle and `index.html`; **the CSS is expected byte-identical** (no stylesheet changed — derive it, a differing CSS is a finding, not a STOP); both `.woff2` files expected byte-identical. Any backend file in the runtime diff is a STOP in S0.

**I52 (from SG-360's audit):** SG-360's census listed 29 tables where SG-354's listed 30 (one FTS shadow table missing) without comment. This rider **enumerates the table list from `sqlite_master`** (`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`), not from memory or a previous file, and **diffs the name list against SG-354's** (`docs/worklogs/SG-354_census.txt`, BEFORE block) and SG-360's (`docs/worklogs/SG-360_census.txt`): every name present in one and not the other is listed with which file has it and why (e.g. a virtual table's shadow tables, a query filter).

## The way back — binds every goal, wins over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the recreate | Stop. The app was never touched |
| **S1** | New container started | If it is not healthy within **120 s**, or restarts, serve the previous image **once** by the override below, prove health, report. No other retry |
| **S2** | A recovery step itself failed or was denied | Leave things as they are, report outcome `UNKNOWN`, no further attempt |

**Serving the previous image (S1):** write `output/SG-366-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg360`, then `docker compose -f docker-compose.yml -f output/SG-366-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. With no migration, the old image reads the database unchanged. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.**

## G0 — Socket first, and the pre-state

Copy these lines exactly:

```
mkdir -p output/SG-366-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-366-scratch/docker-config"
export TMPDIR="$PWD/output/SG-366-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-366/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-366/
docker version
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. Scratch stays in `output/SG-366-scratch/`; **no `/tmp`, for any command, including `curl -o`** (the lane denies it), removed by exact path at the end; never touch `output/` itself or `output/dispatch`. **Run `date +%s` at the start of every goal and quote the stamps**; the report computes each phase's seconds from them.

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-11-29-sg360.md`:** container `d9b62817…`, image `6ddd6de8…`, head `20261102_sg279_candidate_state`, restart count 0. `docker inspect` only with `--format` and named fields. A different running image you cannot account for is a STOP in S0.
- `storagegenie-backend:release-sg360` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-366-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- A **read-only census** of every table, the list **enumerated from `sqlite_master`** (I52 above): open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Counts only. Then the I52 name diff against SG-354's and SG-360's lists, written to `docs/worklogs/SG-366_census.txt`.
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0. If cache-satisfied, compare the image's runtime tree against the worktree; do not assume. Report where `storagegenie-backend:latest` points before and after.
- **The runtime diff** between the running image and the new one, over the whole served `/app` tree. **Derive the expected backend set yourself:** `git diff --name-only 8d9b0177..HEAD -- backend/ ':!backend/alembic'` — my expectation, labelled as such: **empty**. Then only `static/` may differ: the JS bundle and `index.html` are expected to change, the CSS expected identical; **the Instrument Sans `.woff2` files are expected byte-identical** (same names, same hashes) — list each with size. Any measured backend file is a STOP in S0. **To hash the new image's tree before the recreate, this command is authorised:** `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port.
- Alembic head unchanged before and after; **no migration command**.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. **Now S1.** New container id, image id, `Cmd`, restart count, health; the measured recreate-to-healthy seconds.
- **Tag what now serves:** `storagegenie-backend:release-sg366` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; `release-sg360`, `release-sg354`, `release-sg349`, `release-sg341`, `release-sg335`, `release-sg332`, `release-sg329`, `release-sg327`, `release-sg323`, `release-sg320`, `release-sg317`, `release-sg314`, `release-sg310`, `release-sg309`, `release-sg303`, `release-sg299`, `release-sg296`, `release-sg295` and `recovery-sg270` stay.

## G2 — The new behaviour is in the served artifact

From the **served container's own files**: the served JS differs from the old one (hashes quoted) and **its name and hash equal what a local `vite build` of `HEAD` produces into scratch** (build with the image's own `VITE_API_BASE`, read from the Dockerfile). Counts before and after in the served JS: *Swipe for more* (0 before, ≥ 1 after); *candidate-date-words* or the review card's date words testid (0 before, ≥ 1 after — quote the string you counted); *Use it up* (quote both; the heading is gone, the word may remain elsewhere — say where); *Add several from photos* (≥ 1 both); *Finish checking this item in the Inbox first* (≥ 1 both). In the served CSS: its hash before and after (expected equal). The before/after numbers are my expectation, labelled: a string that another page still uses may stay — say which page, not a STOP. `GET /assets/<the woff2 the CSS names>` on `127.0.0.1:8003` returns 200 — quote the content type (W11, not a STOP).

**Honest limit:** no screen is viewed in a browser here; the screens are not yet photographed (a shots slice follows); the change's tests are SG-364–SG-365's; no item on the live app is changed here. State that.

## G3 — The app answers, and nothing moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/assets?household_id=<id>&category=food_beverages&limit=5` and `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` each return 200 — quote the status codes and the number of `items` on the first page only (the response has no `total`); take the household id from the database and **never print it**. Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter; the access log carries household ids in query strings (backlog W10), and none may reach your output. Census after compared with G0, every table of the enumerated list; **`reminder` may rise only as that line accounts for**; any other table moving is reported at once.

## Acceptance criteria

- **A1** — Socket-first proven with the literal block; pre-state quoted; the rollback override names `release-sg360`; no rights probe; the table list enumerated from `sqlite_master` and its name diff against SG-354 and SG-360 written with a reason per difference (I52).
- **A2** — One build, one recreate, rc 0; no migration (head unchanged, alembic diff empty); container and image ids before and after.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted); no backend file, the JS changed and equals a local build of HEAD, the CSS and `.woff2` files with sizes and hashes; served tree equals worktree.
- **A4** — G2's strings quoted from the served artifact; the honest-limit sentence.
- **A5** — Health and routes 200; census compared; startup log clean.
- **A6** — `release-sg366` tag's branch stated; no tag removed or moved; the state reached (S0, S1, S1 with rollback, S2) named.
- **A7** — No name, id or field value of the owner's in any log or report; no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like an extra file in the runtime diff, an unchanged JS hash, *Swipe for more* missing, a changed CSS with no reason, a changed `.woff2`, a table list copied rather than enumerated, a name difference without a reason, a moved count, a route not 200, a restart loop, a traceback. Say which you checked.
- **A9** — `HEAD` equals `origin/automation` after your push, both hashes quoted; phase seconds from the stamps.
- **A10** — The last line is `Verification: PASS`, `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Scope ceiling

- **Written:** `docs/worklogs/SG-366*` only in git; `output/SG-366-scratch/`; the one `release-sg366` tag; the backend container, recreated once (twice only through S1's rollback).
- **No product, config, schema, migration, dependency or test byte.** No other service touched. No data repair. Stored photos and files untouched.
- **Stage only by the exact path `docs/worklogs/SG-366*`**, never `git add -A` or `git add .`; `git status --short` clean and `git show --stat HEAD` holding only those paths.
- **Authorised runtimes:** the docker and compose commands named here, `curl` to `127.0.0.1`, and a read-only SQLite census. Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

`docker version` **120 s**; build **900 s**; recreate **300 s**; health wait **120 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. **Publish before the bound at 1200 s.** Expected ≈300 s (`UNVERIFIED — my estimate`: SG-360 ≈298 s, SG-354 ≈241 s). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-366_report.md`, evidence beside it (`docs/worklogs/SG-366_*`), each evidence file small: the runtime diff as changed paths with both hashes, not full-tree dumps. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈300 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-366`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-366 | Report: docs/worklogs/SG-366_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or the honest stop or failure reason.
