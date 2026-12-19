# SG-431 — One grid rule, then the deploy rider: serve SG-430 (the Wardrobe gallery in the approved look; Wardrobe still switched off), prove the served bytes, keep the way back

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes one product line** (G0a: one grid rule in `tokens.css`, with its test), then serves it with the gated SG-430 work. It writes only those two files, `docs/worklogs/SG-431*`, the scratch path and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: read-only only** — the schema head and a table census, no write, no migration, no data repair.
**Restart: one recreate of the backend container**, as the standing rider does.
**Provider: none.** No provider is called, no key is read or printed, no `.env` is opened by you, **no spend**.

**Contract:** recorded `0.79.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54, D82; the standing deploy rule (`AGENTS.md`: every app-changing slice deployed right after it is rated). SG-430's rating is its row in `docs/ratings.md`; the line G0a corrects is I127 in `docs/worklogs/SG-430_audit.md`.

## Why this exists

The live app serves `release-sg429` (`docs/releases/2026-12-19-sg429.md`), built at the commit tagged `release-2026-12-19-sg429`. Since then (SG-430) only the frontend changed, plus tests: `PageContainer.tsx`, `ChoiceGroup.tsx`, `GarmentTile.tsx` (new), `garmentFilters.ts` (new), `parts.ts`, `cropFrame.ts` (deleted), `WardrobeGalleryPage.tsx`, `tokens.css`. **This rider ships the switch off and never turns it on**; no `.env` or compose file is touched. Expected (`UNVERIFIED` — derive it): **backend runtime** empty (`git diff --name-only release-2026-12-19-sg429..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'`); `static/` — the JS bundle and `index.html` change; the CSS too (`tokens.css`), as derived by `git diff --name-only release-2026-12-19-sg429..HEAD -- 'frontend/src/*.css' 'frontend/src/**/*.css'` (empty → unchanged); both Instrument Sans `.woff2` byte-identical; **no dependency**; **no migration**. Any backend runtime file outside the derived set is a STOP in S0.

**Census:** enumerate from `sqlite_master` with `type IN ('table','view')`; diff the name list against `docs/worklogs/SG-429_census.txt` with a reason per difference (expected: none). Counts against SG-429's: expected identical apart from what the app's own daily pass and the owner's use account for; any difference is reported with its reason, not a STOP.

## The way back — binds every goal, wins over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the recreate | Stop. The app was never touched |
| **S1** | New container started | If it is not healthy within **120 s**, or restarts, serve the previous image **once** by the override below, prove health, report. No other retry |
| **S2** | A recovery step itself failed or was denied | Leave things as they are, report outcome `UNKNOWN`, no further attempt |

**Serving the previous image (S1):** write `output/SG-431-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg429`, then `docker compose -f docker-compose.yml -f output/SG-431-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. With no migration, the old image reads the database unchanged. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.**

## G0 — Socket first, and the pre-state

Copy these lines exactly:

```
mkdir -p output/SG-431-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-431-scratch/docker-config"
export TMPDIR="$PWD/output/SG-431-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-431/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-431/
docker version
git rev-parse HEAD origin/automation
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. Scratch stays in `output/SG-431-scratch/`; **no `/tmp`, for any command, including `curl -o`** (the lane denies it), removed by exact path at the end; never touch `output/` itself or `output/dispatch`. **Never `find /data -newer`, or any listing of live data, as proof of absence** (I72). **Run `date +%s` at the start of every goal and quote the stamps**; the report computes each phase's seconds from them — **exact integers, never `≈`**.

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-12-19-sg429.md`:** container `bbc4de0d…`, image `0d489516…`, head `20261205_sg385_asset_kind`, restart count 0. `docker inspect` only with `--format` and named fields; **quote ids by their first 12 characters only, copied from the command's output**. A different running image you cannot account for is a STOP in S0; a higher restart count on the same image is reported, not a STOP.
- `storagegenie-backend:release-sg429` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-431-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- A **read-only census** of every table, the table and view list **enumerated from `sqlite_master`** (Census above): open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Counts only. Then the name diff, written to `docs/worklogs/SG-431_census.txt`.
- **Module count (read-only, same census connection):** `SELECT module, COUNT(*) FROM asset_kind GROUP BY module` — quote the pairs (expected NULL=3, pantry=4; `UNVERIFIED`). **A `clothing` pair is a STOP in S0.**
- **Household count (read-only, same connection):** `SELECT COUNT(*) FROM household` — the number only (expected 1; `UNVERIFIED`). Any number is reported, not a STOP.
- **Surfaces before (read-only, household id from the database, never printed):** `GET /v1/analytics/summary?household_id=<id>` — the status code and every stat's id and value only (never `source` text); `GET /v1/assets/facets?household_id=<id>` — the `kind`, `asset_type` and `status` pairs; `GET /v1/assets?household_id=<id>` — the status code and the **count** of items only; `GET /v1/taxonomy` — the status code and the count of categories; `GET /v1/wardrobe/palette`, `GET /v1/wardrobe/garments?household_id=<id>` and `GET /v1/wardrobe/garments/x?household_id=<id>` — the status code only (expected 404 each). **Never `POST`, `PATCH` or `DELETE` anything; never `POST /v1/analytics/insights`; never `POST /v1/evidence`.** Never an item name or id.
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights.

## G0a — The grid rule (before the build, still S0)

On a phone-width page one garment whose name is a single long word widens its column and the whole page scrolls sideways (measured by the Architect in a browser at 375 px: the page grew to 521 px; with the rule below, 375 px and every tile 155.7 px). The cause is the bare `1fr`, which never shrinks below its content.

- In `frontend/src/theme/tokens.css`, rule `.sg414-gallery-grid` (the base rule, not the one inside `@media`): `grid-template-columns: repeat(2, 1fr);` becomes `grid-template-columns: repeat(2, minmax(0, 1fr));`. Nothing else in the file.
- First, one new test at the end of `frontend/src/routes/sg430-gallery-look.sg430.test.tsx`: it reads `src/theme/tokens.css` as `sg330-r1.sg330.test.tsx:5` does, takes the first `.sg414-gallery-grid { … }` block and asserts it holds `repeat(2, minmax(0, 1fr))`. Run it: **FAIL** before the change, **PASS** after, both quoted.
- Then, from `frontend/` (tools from `node_modules/.bin/` where `npx` is absent): vitest on `sg430 sg414 sg420 sg330 sg312 sg307 sg301 sg300 theme.test catalog.test` → 0 failed, counts quoted; `eslint` on the edited test → clean. The full suite is **not** rerun: SG-430's gate passed 802 tests on this same code and no other product line changes.
- Commit these two files alone. **If a test fails: STOP in S0, no deploy.**

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0. If cache-satisfied, compare the image's runtime tree against the worktree; do not assume. Report where `storagegenie-backend:latest` points before and after.
- **The runtime diff** between the running image and the new one, over the whole served `/app` tree. **Derive the expected backend set yourself** with the command in § Why — my expectation, labelled as such: empty. In `static/`: the JS bundle and `index.html` are expected to change, the CSS as derived; **the Instrument Sans `.woff2` files are expected byte-identical** (same names, same hashes) — list each with size. Any measured backend file outside the derived set is a STOP in S0. **To hash the new image's tree before the recreate, this command is authorised:** `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port.
- Alembic head unchanged before and after; **no migration command**.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. **Now S1.** New container id, image id, `Cmd`, restart count, health; the measured recreate-to-healthy seconds.
- **Tag what now serves:** `storagegenie-backend:release-sg431` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; every existing `release-sg*` tag and `recovery-sg270` stay.

## G2 — The new code is served, switched off, and nothing else moved

- From the **served container's own files**: the served JS bundle contains the change — `grep -cF 'garments shown'` and `grep -cF 'sg430-colour-panel'` on the served bundle file(s), each ≥ 1, and the same two on the **previous** image's bundle → 0 each (the control; read it from the running container before the recreate) — plus `grep -c 'This item changed elsewhere'` and `grep -c 'No clothes match these filters'` ≥ 1 (earlier work still present) — quoted; the served `index.html` names the same bundle file.
- **The grid rule is served:** `grep -cF 'repeat(2,minmax(0,1fr))'` on the served CSS file(s) ≥ 1 (the build strips the spaces; if the form differs, quote the served `.sg414-gallery-grid` rule itself), and 0 on the previous image's.
- **The switch is off in the running app:** `docker exec <backend container> python -c "from app.config import settings; print(settings.sg_wardrobe_enabled)"` → `False`, quoted (one boolean, no other setting printed).
- **The hidden pages:** `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8003/wardrobe`, `…/wardrobe/add`, `…/wardrobe/x` and `…/wardrobe/x/edit` → 200 each (the app shell; each page itself shows *Page not found* because the palette answers 404) — quote them; the palette 404 quoted again after the recreate.
- **Surfaces after**, the same reads as G0: the three Wardrobe GETs → **404**; every analytics stat value, the facet pairs, the catalog item count and the taxonomy count **equal G0's**. A difference is a finding reported with both sets, not a STOP and never repaired.
- **Never change an item on the live app.**

**Honest limit:** no screen is viewed in a browser here; the look is judged from pictures in a later slice, not in the live app; **no garment exists or is created on the live app, and the switch is never turned on here**; no item or file on the live app is changed. State that.

## G3 — The app answers, and nothing moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` returns 200 — the status code only; take the household id from the database and **never print it**. Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter; the access log carries household ids in query strings (backlog W10), and none may reach your output. Census after compared with G0, every table of the enumerated list; **`reminder` may rise only as that line accounts for**; `asset`, `assertion`, `asset_kind`, `evidence` and `audit_event` must not move between G0 and G3; any other table moving is reported at once.

## Acceptance criteria

- **A1** — Socket-first proven with the literal block; pre-state quoted; the rollback override names `release-sg429`; no rights probe; the table and view list enumerated from `sqlite_master` and its name diff against SG-429 written with a reason per difference; the `asset_kind` module pairs quoted, no `clothing` pair; the household count quoted.
- **A2** — One build, one recreate, rc 0; no migration (head unchanged); container and image ids before and after, 12 characters each.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted); `static/` changes named, CSS and `.woff2` as derived; served tree equals worktree.
- **A4** — G2's bundle greps with their control, the served `False`, the four page routes 200 and the palette 404 quoted; every stat id and value, the facet pairs, the catalog count and the taxonomy count before and after compared; the honest-limit sentence.
- **A5** — Health and routes 200; census compared; startup log clean.
- **A6** — `release-sg431` tag stated; no tag removed or moved; the state reached (S0, S1, S1 with rollback, S2) named.
- **A7** — No name, id or field value of the owner's in any log or report (kind slugs and counts are allowed); no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a backend file outside the derived set, a `.woff2` that changed, a bundle without the change, a Wardrobe API route answering 200, the switch read as `True`, a `.env` or compose change, a POST/PATCH/DELETE, a stat value, facet pair, catalog count or taxonomy count that moved, a module pair or household count copied rather than measured, a table or view list copied rather than enumerated, a moved census count, a route not 200, a restart loop, a traceback. Say which you checked.
- **A9** — the G0 `git rev-parse HEAD origin/automation` pair quoted in the report (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD and the last publish command prints the post-push pair); phase seconds from the stamps, exact; if the wrapper's elapsed time and your stamps differ, say what ran before the first stamp.
- **A11** — G0a: the FAIL and the PASS quoted, the named files' counts, the one-line diff of `tokens.css` quoted.
- **A10** — The last line is `Verification: PASS`, `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Scope ceiling

- **Written:** in git, the one line of `frontend/src/theme/tokens.css`, the one test added to `sg430-gallery-look.sg430.test.tsx`, and `docs/worklogs/SG-431*`; `output/SG-431-scratch/`; the one `release-sg431` tag; the backend container, recreated once (twice only through S1's rollback).
- **No other product or test byte; no config, schema, migration or dependency byte.** No other service touched. No data repair; no script under `/app/scripts/` run. Stored photos and files untouched.
- **Stage only by exact paths: the two G0a files in their own commit, then `docs/worklogs/SG-431*`**, never `git add -A` or `git add .`; `git status --short` clean and `git show --stat HEAD` holding only those paths.
- **Authorised runtimes:** vitest and `eslint` as in G0a; the docker and compose commands named here, `curl` to `127.0.0.1`, `grep` on the served files, a read-only SQLite census, `date`, and git as in § Report (`git add` by exact path, `git commit`). Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

`docker version` **120 s**; one vitest run **300 s**; build **900 s**; recreate **300 s**; health wait **120 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. **Publish before the bound at 1200 s.** Expected ≈200 s engine (`UNVERIFIED — my estimate`: SG-427 137 s by the wrapper, the same shape, plus G0a). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-431_report.md`, evidence beside it (`docs/worklogs/SG-431_*`), each evidence file small: the runtime diff as changed paths with both hashes, not full-tree dumps. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈200 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-431`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-431 | Report: docs/worklogs/SG-431_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or the honest stop or failure reason.
