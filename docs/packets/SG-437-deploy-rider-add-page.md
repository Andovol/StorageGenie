# SG-437 — Three corrections, then the deploy rider: serve SG-436 (the add page; Wardrobe still switched off), prove the served bytes, keep the way back

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice changes two product files in the few lines G0a names**, with their tests, then serves them with the gated SG-436 work. It writes only those files, `docs/worklogs/SG-437*`, the scratch path and one image tag.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: read-only only** — the schema head and a table census, no write, no migration, no data repair.
**Restart: one recreate of the backend container**, as the standing rider does.
**Provider: none.** No provider is called, no key is read or printed, no `.env` is opened by you, **no spend**.

**Contract:** recorded `0.79.2` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54, D82; the standing deploy rule (`AGENTS.md`: every app-changing slice deployed right after it is rated). SG-436's rating is its row in `docs/ratings.md`; G0a corrects I139, I140 and I141 of `docs/worklogs/SG-436_audit.md`.

## Why this exists

The live app serves `release-sg435` (`docs/releases/2026-12-23-sg435.md`), built at the commit tagged `release-2026-12-23-sg435`. Since then only the frontend changed, plus tests and documents: `frontend/src/routes/WardrobeAddPage.tsx`, `frontend/src/components/wardrobe/CropBox.tsx` and `ChoiceGroup.tsx`, and `frontend/src/theme/tokens.css`; G0a changes the first two again. **This rider ships the switch off and never turns it on**; no `.env` or compose file is touched. Expected (`UNVERIFIED` — derive it): **backend runtime** empty (`git diff --name-only release-2026-12-23-sg435..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'`); `static/` — the JS bundle, the CSS bundle and `index.html` change; the CSS as derived by `git diff --name-only release-2026-12-23-sg435..HEAD -- 'frontend/src/*.css' 'frontend/src/**/*.css'` (expected `frontend/src/theme/tokens.css` → one CSS bundle changes); both Instrument Sans `.woff2` byte-identical; **no dependency**; **no migration**. Any backend runtime file outside the derived set is a STOP in S0.

**Census:** enumerate from `sqlite_master` with `type IN ('table','view')`; diff the name list against `docs/worklogs/SG-435_census.txt` with a reason per difference (expected: none). Counts against SG-435's: expected identical apart from what the app's own daily pass and the owner's use account for; any difference is reported with its reason, not a STOP. **Write one count for every name in the list, the view `asset_fts_content` included**.

## The way back — binds every goal, wins over any other instruction here (`PG-IC-03`)

| State | When | On failure |
|---|---|---|
| **S0** | Before the recreate | Stop. The app was never touched |
| **S1** | New container started | If it is not healthy within **120 s**, or restarts, serve the previous image **once** by the override below, prove health, report. No other retry |
| **S2** | A recovery step itself failed or was denied | Leave things as they are, report outcome `UNKNOWN`, no further attempt |

**Serving the previous image (S1):** write `output/SG-437-scratch/rollback.override.yml` setting only `services.backend.image: storagegenie-backend:release-sg435`, then `docker compose -f docker-compose.yml -f output/SG-437-scratch/rollback.override.yml up -d --no-build --no-deps --force-recreate backend`. With no migration, the old image reads the database unchanged. **Never run `docker compose config` without `--images`:** it prints the resolved `.env` values.

**A denial is a STOP (`PB-2`, `PG-PR-03`), never a reason to try another route.**

## G0 — Socket first, and the pre-state

Copy these lines exactly:

```
mkdir -p output/SG-437-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-437-scratch/docker-config"
export TMPDIR="$PWD/output/SG-437-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-437/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-437/
docker version
git rev-parse HEAD origin/automation
```

`docker version` prints a **Server** section; otherwise STOP as BLOCKED with the verbatim error. Scratch stays in `output/SG-437-scratch/`; **no `/tmp`, for any command, including `curl -o`**, removed by exact path at the end; never touch `output/` itself or `output/dispatch`. **Never `find /data -newer`, or any listing of live data, as proof of absence** (I72). **Run `date +%s` at the start of every goal and quote the stamps**; the report computes each phase's seconds from them — **exact integers, never `≈`**.

- `curl -s http://127.0.0.1:8003/v1/health` quoted.
- **Pre-state, hypotheses from `docs/releases/2026-12-23-sg435.md`:** container `bcd70398…`, image `d90fb21c…`, head `20261205_sg385_asset_kind`, restart count 0. `docker inspect` only with `--format` and named fields; **quote ids by their first 12 characters only, copied from the command's output**. A different running image you cannot account for is a STOP in S0; a higher restart count on the same image is reported, not a STOP.
- `storagegenie-backend:release-sg435` resolves to the running image id, and `docker compose -f docker-compose.yml -f output/SG-437-scratch/rollback.override.yml config --images` names it for `backend`; otherwise STOP in S0.
- A **read-only census** of every table, the table and view list **enumerated from `sqlite_master`**: open the live database read-only, on a byte copy if WAL files sit in a read-only mount (SG-295 I1). Counts only. Then the name diff, written to `docs/worklogs/SG-437_census.txt`.
- **Module count (same connection):** `SELECT module, COUNT(*) FROM asset_kind GROUP BY module` — quote the pairs (expected NULL=3, pantry=4; `UNVERIFIED`). **A `clothing` pair is a STOP in S0.**
- **Household count (same connection):** `SELECT COUNT(*) FROM household` — the number only (expected 1; `UNVERIFIED`). Any number is reported, not a STOP.
- **Surfaces before (read-only, household id from the database, never printed):** `GET /v1/analytics/summary?household_id=<id>` — the status code and every stat's id and value only (never `source` text); `GET /v1/assets/facets?household_id=<id>` — the `kind`, `asset_type` and `status` pairs; `GET /v1/assets?household_id=<id>` — the status code and the **count** of items only; `GET /v1/taxonomy` — the status code and the count of categories; `GET /v1/wardrobe/palette`, `GET /v1/wardrobe/garments?household_id=<id>` and `GET /v1/wardrobe/garments/x?household_id=<id>` — the status code only (expected 404 each). **Never `POST`, `PATCH` or `DELETE` anything.** Never an item name or id.
- **No rights probe on any real object** (`PG-PR-01`): never tag, untag, stop or restart anything of the app's to test rights.

## G0a — Three corrections (before the build, still S0)

Found by the Architect in a browser. The first was tried there with a style of the same effect; jsdom does no layout, so the tests pin the structure and the behaviour. The Architect looks at the corrected page in a browser after this slice.

- **The photo stands above its sentence and buttons (I139).** `frontend/src/components/wardrobe/CropBox.tsx`: framed, the outer element (`sg409-cropbox`) is a flex row, so the photo, the sentence and the button row stand side by side: the photo shrinks to 56 px at 375 px of screen, and its frame stretches past the picture, so the crop drawn is not the crop saved. Framed, the outer element keeps only `width: "100%"`. A new element, `data-testid="sg436-photo-tile"`, holds **only** `sg426-photo-frame`, with `width: "100%"`, the `--tile` ground, `display: "flex"`, `justifyContent: "center"`, `alignItems: "flex-start"`. The sentence and the button row follow it as normal blocks, outside the tile. The pointer handlers stay on the outer element. Unframed, no such element exists and the HTML stays exactly as X11 pins it.
- **A photo chosen after a broken one is not lost (I140).** `frontend/src/routes/WardrobeAddPage.tsx`, the label *Choose another photo*: remove `onClick={() => setThumbError(false)}`. It re-renders the page while the file dialog opens, so the file input is replaced and the chosen file never arrives (measured: no upload). `onPick` already clears the error after a successful upload; nothing takes the handler's place.
- **The photo does not jump down (I141).** Same file: the two wrappers with `marginTop: 16` around `CropBox` and around the line *This photo could not be shown…* lose that margin; the bar's 12 px is the only gap, as with the empty box.
- **Tests first:** at the end of `frontend/src/routes/sg436-add-look.sg436.test.tsx`. **X12**, with a photo: the tile exists, contains `sg426-photo-frame`, and contains neither the sentence nor *Add crop* nor *Choose another photo*; the outer element's `display` is empty; the wrapper around it has no `margin-top`. **X13**, a photo whose image fails: keep a reference to the file input, click the text *Choose another photo*; the same input is still in the document and the error line still shows; then a `change` with a new file on **that same input** sends a second upload, and the photo appears without the error line. Both **FAIL** before the change and **PASS** after; both quoted.
- Then, from `frontend/` (tools from `node_modules/.bin/` where `npx` is absent): vitest on `sg436 sg434 sg430 sg426 sg422 sg418 sg414 sg411 sg409` → 0 failed, counts quoted; `eslint` on the three files → clean. The full suite is **not** rerun: SG-436's gate passed 856 tests on this same code.
- Commit these three files alone. **If a test fails: STOP in S0, no deploy.**

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0. If cache-satisfied, compare the image's runtime tree against the worktree; do not assume. Report where `storagegenie-backend:latest` points before and after.
- **The runtime diff** between the running image and the new one, over the whole served `/app` tree, against the set you derive with § Why's commands (my expectation, labelled as such: backend empty; one JS bundle, one CSS bundle and `index.html`; fonts byte-identical) — list each with size. Any measured backend file outside the derived set is a STOP in S0. **To hash the new image's tree before the recreate, this command is authorised:** `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port.
- Alembic head unchanged before and after; **no migration command**.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0. **Now S1.** New container id, image id, `Cmd`, restart count, health; the measured recreate-to-healthy seconds.
- **Tag what now serves:** `storagegenie-backend:release-sg437` on the new image id. Absent → create; resolves to the same id → nothing; resolves elsewhere → do not touch it, report it. Never remove or move any tag; every existing `release-sg*` tag and `recovery-sg270` stay.

## G2 — The new code is served, switched off, and nothing else moved

- From the **served container's own files**: `grep -cF 'Save garment'` and `grep -cF 'sg436-photo-tile'` on the served bundle file(s), each ≥ 1, and the same two on the **previous** image's bundle → 0 each (the control; read it from the running container before the recreate) — plus `grep -cF 'Show original photo'`, `grep -cF 'data-chosen-outline'`, `grep -cF 'garments shown'` and `grep -c 'This item changed elsewhere'` ≥ 1 (earlier work still present) — quoted; the served `index.html` names the same bundle file.
- **The switch is off in the running app:** `docker exec <backend container> python -c "from app.config import settings; print(settings.sg_wardrobe_enabled)"` → `False`, quoted (one boolean, no other setting printed).
- **The hidden pages:** `curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8003/wardrobe`, `…/wardrobe/add`, `…/wardrobe/x` and `…/wardrobe/x/edit` → 200 each (the app shell); the palette 404 quoted again after the recreate.
- **Surfaces after**, the same reads as G0: the three Wardrobe GETs → **404**; every analytics stat value, the facet pairs, the catalog item count and the taxonomy count **equal G0's**. A difference is a finding reported with both sets, not a STOP and never repaired.
- **Never change an item on the live app.**

**Honest limit:** no screen is viewed in a browser here; the page was measured by the Architect on mock clothes (`docs/worklogs/SG-436_audit.md`), not in the live app; **no garment exists or is created on the live app, and the switch is never turned on here**. State that.

## G3 — The app answers, and nothing moved

`/v1/health` six times, each quoted; shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` return 200; `GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages` returns 200 — the status code only, the id **never printed**. Startup log: **read only by named lines** — `grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter (W10). Census after compared with G0, every table of the enumerated list; **`reminder` may rise only as that line accounts for**; `asset`, `assertion`, `asset_kind`, `evidence` and `audit_event` must not move between G0 and G3; any other table moving is reported at once.

## Acceptance criteria

- **A1** — Socket-first proven with the literal block; pre-state quoted; the rollback override names `release-sg435`; no rights probe; the enumerated list and its name diff written; the module pairs quoted, no `clothing` pair; the household count quoted.
- **A2** — One build, one recreate, rc 0; no migration (head unchanged); container and image ids before and after, 12 characters each.
- **A3** — Runtime diff equals the derived set (derived list and my expectation both quoted); served tree equals worktree.
- **A4** — G2's greps with their control, the served `False`, the four page routes 200 and the palette 404 quoted; the surfaces before and after compared; the honest-limit sentence.
- **A5** — Health and routes 200; census compared; startup log clean.
- **A6** — `release-sg437` tag stated; no tag removed or moved; the state reached (S0, S1, S1 with rollback, S2) named.
- **A7** — No name, id or field value of the owner's in any log or report (kind slugs and counts are allowed); no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path, the removal shown.
- **A8** — `PB-3` vacuity: a failure would look like a backend file outside the derived set, a font that changed, a CSS change beyond SG-436's two rules, a bundle without the change, a Wardrobe API route answering 200, the switch read as `True`, a `.env` or compose change, a POST/PATCH/DELETE, a surface that moved, a count copied rather than measured, a moved census count, a route not 200, a restart loop, a traceback. Say which you checked.
- **A9** — the G0 `git rev-parse HEAD origin/automation` pair quoted; phase seconds from the stamps, exact; if the wrapper's elapsed time and your stamps differ, say what ran before the first stamp.
- **A10** — G0a: the FAIL and the PASS quoted, the named files' counts, both product diffs quoted.
- **A11** — The last line is `Verification: PASS`, `Verification: STOPPED in S<n> — <reason>`, or `FAIL`.

## Scope ceiling

- **Written:** in git, G0a's three files and `docs/worklogs/SG-437*`; `output/SG-437-scratch/`; the one `release-sg437` tag; the backend container, recreated once (twice only through S1's rollback).
- **No other product or test byte; no config, schema, migration or dependency byte.** No other service touched. No data repair; no script under `/app/scripts/` run. Stored photos and files untouched.
- **Stage only by exact paths: the three G0a files in their own commit, then `docs/worklogs/SG-437*`**, never `git add -A` or `git add .`; `git status --short` clean.
- **Authorised runtimes:** vitest and `eslint` as in G0a; the docker and compose commands named here, `curl` to `127.0.0.1`, `grep` on the served files, a read-only SQLite census, `date`, `rm -rf output/SG-437-scratch` (exactly that path), and git as in § Report (`git add` by exact path, `git commit`, `git diff`, `git show`, `git status --short`, `git log`). Never `docker rmi`, `image prune`, `system prune`, or `docker compose config` without `--images`.

## Hang bounds

`docker version` **120 s**; one vitest run **300 s**; build **900 s**; recreate **300 s**; health wait **120 s**; health and routes **120 s**; census **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

The lane's `RUN_BUDGET_S` (2100 s) is the ceiling. **Publish before the bound at 1200 s.** Expected ≈170 s engine (`UNVERIFIED — my estimate`: SG-435 161 s by the wrapper, the same shape). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-437_report.md`, **one fact per line, no paragraph over three lines**; evidence beside it (`docs/worklogs/SG-437_*`), each file small: the runtime diff as changed paths with both hashes, test and build logs as failure list and summary only. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD. It compares engine elapsed with ≈170 s, gives every phase's seconds, the state reached, the ids before and after, the census before and after, and one line per constraint. The report feeds the release record; **do not create a git tag**.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-437`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-437 | Report: docs/worklogs/SG-437_report.md | Work-HEAD: <full 40-character report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or the honest stop or failure reason.
