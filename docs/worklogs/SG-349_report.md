# SG-349 report — Deploy rider: serve polish A (one *Add item* with kind and date; SG-347, SG-348), prove the served bytes, keep the way back

SG-349 | model and effort: not visible in the process arguments, so said exactly (not inferred) | working directory: `/home/andrei/StorageGenie` | remote: `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `726514e46595dad08f69545af6b0c861d690ad26` (quoted from `git rev-parse origin/automation` before starting; the packet's ref and the commit it resolved to, two fields; HEAD equalled it) | WORK_HEAD: the report commit below (quoted with the push output).

Contract: the packet states the contract as recorded `0.67.1`. This lane denies reading the contract folder, so I never tried; the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — say exactly that.

## Time

- Start stamp 1795800212. Publish bound (1200 s) = 1795801412 — publishing well before it. Elapsed at G3 end 1795800423 ≈ 211 s (start 1795800212 → 1795800423), inside RUN_BUDGET_S 2100, against the ≈230 s estimate (`UNVERIFIED — my estimate`: SG-341 ≈225 s, SG-335 ≈214 s).
- G0 1795800212→1795800245 (≈33 s): socket block, health, pre-state, rollback override, read-only census, old-image hashes.
- G1 1795800245→1795800376 (≈131 s): one build rc 0, runtime diff, one recreate rc 0, healthy, tag `release-sg349`.
- G2 1795800376→1795800411 (≈35 s): served string counts, woff2 probe, local vite build of HEAD and equality check.
- G3 1795800411→1795800423 (≈12 s): health ×6, routes, two API endpoints, startup log, census after, served-vs-worktree check.
- Report + publish after.

## G0 — socket first, and the pre-state

The literal block ran first: `mkdir -p output/SG-349-scratch/docker-config`, the three exports (`DOCKER_CONFIG`, `TMPDIR`, `DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-349/docker.sock`), `echo $DOCKER_HOST` printing `unix:///run/dispatch-storagegenie-SG-349/docker.sock`, `ls -l /run/dispatch-storagegenie-SG-349/` showing `docker.sock` (`srw-rw---T`), and `docker version` printing a **Server** section (29.9.2). No `/tmp` used by any command, including `curl -o`. Scratch stayed in `output/SG-349-scratch/`; `output/` itself and `output/dispatch` never touched.

- `/v1/health` at start: `{"status":"ok","db":"ok","storage":"ok"}`.
- Pre-state, hypotheses from `docs/releases/2026-11-18-sg341.md` all confirmed (`docker inspect --format` with named fields only): container `c0f5faebd4e3b190ed2a65f0fe61f6820b0d0965913f9beb5bde67e178796114` (expected `c0f5faeb…`), image `sha256:85728f2ea2036e54892a51c9ed5f049449a0a1d0d45fae056d92be174c90d4f7` (expected `85728f2e…`), `Config.Image=storagegenie-backend`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`, `RestartCount=0` (expected 0), state running, health healthy. Alembic head in the database: `20261102_sg279_candidate_state` (expected). No other running image to account for.
- `storagegenie-backend:release-sg341` resolves to the running image id `85728f2ea203`, and `docker compose -f docker-compose.yml -f output/SG-349-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg341` for `backend`. The override writes only `services.backend.image: storagegenie-backend:release-sg341`.
- Read-only census of all 29 tables (sqlite `mode=ro`, counts only): see `SG-349_census.txt` (BEFORE section). No write, no migration, no data repair. WAL files present (`storagegenie.db-shm` 32768 B, `storagegenie.db-wal` 0 B) but the live database opened `mode=ro` directly with no write.
- No rights probe on any real object: nothing was tagged, untagged, stopped or restarted to test rights. Never ran `docker compose config` without `--images`.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0 (stamp 1795800245). `storagegenie-backend:latest` pointed at `85728f2ea203` before and `064ab5166e28` after. Not cache-satisfied for the app layers (`COPY backend/` and `RUN npm run build` re-ran, new image id); no assumption made.
- Derived backend set (`git diff --name-only 4c9b458a..HEAD -- backend/ ':!backend/alembic'`): empty — my derived list; the packet's expectation, labelled as such: **empty**. Alembic diff (`... -- backend/alembic`): empty. The measured runtime diff over the whole served `/app` tree (new image's tree hashed via the authorised `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port) is exactly: old JS removed (`index-lfQJ5nAV.js` `f70939f7…`, 387775 B), new JS added (`index-BRJo5zSx.js` `55392c…`, 390071 B), old CSS removed (`index-e_BzCe-6.css` `d0a1bbde…`, 7307 B), new CSS added (`index-KWbbg1PE.css` `07a52e5…`, 7290 B), `index.html` changed (`32c59941…` → `2cfc5f1f…`, 944 B both). No backend file — no STOP in S0. Full changed paths with both hashes: `SG-349_runtime_diff.txt`. Both Instrument Sans `.woff2` files are byte-identical, same names, same hashes, measured not assumed: `instrument-sans-latin-wght-normal-BbzFLZTg.woff2` `2ee17598…` (30092 B), `instrument-sans-latin-ext-wght-normal-B5bTHO_g.woff2` `c4fcfea4…` (11144 B). Served backend `.py` (114 files) equals worktree `backend/app` + `backend/alembic` `.py` (114 files): zero path mismatches, zero hash mismatches.
- Alembic head unchanged before and after (`20261102_sg279_candidate_state`); no migration command run.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0 (1795800295). **Now S1.** New container `6316bc72011e25ab5636f3e3a734064f35b2341d95d9c91ea42111159ccef010`, image `sha256:064ab5166e28196586a5922a47592f07f51e989ef339520b1ce5cf00171316a1`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`, `RestartCount=0`, healthy within ~10 s (StartedAt 2026-11-27T17:24:56Z, healthy by the second 5 s check after 1795800299, within 120 s; endpoint 200 throughout).
- Tagged what now serves: `storagegenie-backend:release-sg349` on `064ab5166e28` (absent before → created; resolves to the same id as `latest`; nothing else touched). No tag removed or moved: `release-sg341` still `85728f2ea203`, and `release-sg335/sg332/sg329/sg327/sg323/sg320/sg317/sg314/sg310/sg309/sg303/sg299/sg296/sg295`, `recovery-sg270` plus `prover/sg240-proof/sg247-verify` unchanged (listed in G1). No git tag created.

## G2 — the new behaviour is in the served artifact

From the served container's own files (`docker exec storagegenie-backend-1`): the served JS differs from the old one (`f70939f7…` → `55392c…`), and its name and hash equal a local `vite build` of `HEAD` into scratch (built with the image's own `VITE_API_BASE=https://storagegenie.dynv6.net` from `backend/Dockerfile` ARG/ENV): `index-BRJo5zSx.js` `55392c…`, CSS `07a52e5…`, both `.woff2` and `index.html` identical (see `SG-349_strings.txt`).

Counts in the served JS — before → after: *Add several from photos* 0 → **1** (0 before, at least 1 after); *Choose a kind* 0 → **2** (0 before, ≥1 after); *Keep editing* 0 → **1** (≥1 after); *did not save* 0 → **2** (≥1 after); *Add item* **4** → **4** (≥1 both); *More about this item* **1** → **1** (≥1 both); *not chosen yet* 1 (`children:"not chosen yet"` in the old `value:"unknown"` option) → **0** (quote before; 0 after). `GET /assets/instrument-sans-latin-wght-normal-BbzFLZTg.woff2` (the woff2 the CSS names) on `127.0.0.1:8003` returns **200**, content type `application/octet-stream` (W11, not a STOP), 30092 bytes, hash equals the image's file. Served JS over HTTP is also 200 with the same hash.

Honest limit: no screen is viewed in a browser here; the screens are not yet photographed (a shots slice follows polish B and C); the change's tests are SG-347–SG-348's; no item on the live app is changed here.

## G3 — the app answers, and nothing moved

- `/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}` (see `SG-349_served.txt`).
- Shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` all return 200.
- `GET /v1/assets?household_id=<redacted>&category=food_beverages&limit=5` → 200, `items` on the first page: 1 (response has no `total`). `GET /v1/plugins/expiry-tracker/status?household_id=<redacted>&category=food_beverages` → 200, items on the first page: 0. Household id taken from the database and never printed.
- Startup log, read by named lines only (`grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter): `Application startup complete.` present, no `Traceback`, and the Daily reminder pass line (`households_visited=1 reminders_created=0 errors=0`) accounts for the `reminder` count. No household id, query string, or owner value in my output; the access log was never read.
- Census after compared with G0: IDENTICAL in every table (see `SG-349_census.txt`); `reminder` did not rise, as the line accounts for (`reminders_created=0`).

## Constraints (one line each)

- PB-1: every premise derived myself (`git diff` backend/alembic sets, image ids, counts) and quoted with evidence; the packet's own expectations are labelled as such.
- PB-2: no denial occurred; the contract-folder denial was expected per the packet and never attempted; a denial would have been a STOP, never a workaround.
- PB-3: vacuity checked — an extra file in the runtime diff, an unchanged JS hash, *Add several from photos* or *Choose a kind* missing, `not chosen yet` still served, a moved count, a route not 200, a restart loop, a traceback would each have failed this slice; I checked all (diff is 2 added + 2 removed + 1 changed static only; JS hash changed; *Add several* 1 and *Choose a kind* 2; `not chosen yet` 0; census identical; all routes 200; restart count 0 with endpoint healthy; no traceback).
- PB-4: model/effort line above states only what my process arguments show (nothing); no name, id, or field value of the owner in any log or report.
- PB-5: no provider called, no key read or printed, no `.env` opened, no spend; database read-only; no browser.
- PB-6: scratch stayed in `output/SG-349-scratch/`, removed by exact path at the end (removal shown below); `output/` itself and `output/dispatch` untouched; staging only `docs/worklogs/SG-349*`; never `git add -A` or `git add .`; never `docker rmi/image prune/system prune` or `config` without `--images`.

## Changed files

`docs/worklogs/SG-349_report.md`, `SG-349_runtime_diff.txt`, `SG-349_census.txt`, `SG-349_strings.txt`, `SG-349_served.txt` (new). Scratch `output/SG-349-scratch/` removed by exact path (shown below). One docker image tag `storagegenie-backend:release-sg349`; the backend container recreated once (S1, no rollback needed). No product, config, schema, migration, dependency or test byte.

## Criterion lines

- A1 — Socket-first proven with the literal block (Server 29.9.2, socket `srw-rw---T`); pre-state quoted (container `c0f5faebd4e3…`, image `85728f2ea203`, head `20261102_sg279_candidate_state`, restart 0); rollback override names `release-sg341`; no rights probe.
- A2 — One build, one recreate, rc 0 both; no migration (head unchanged, alembic diff empty); container ids `c0f5faebd4e3…` → `6316bc72011e…`, image ids `85728f2ea203` → `064ab5166e28` before and after.
- A3 — Runtime diff equals the derived set (derived list empty and packet expectation empty, both quoted); no backend file, the JS changed and equals a local build of HEAD, the CSS and `.woff2` files with sizes and hashes; served tree equals worktree (114 py, zero mismatches).
- A4 — G2's strings quoted from the served artifact (0→1 / 0→2 / 0→1 / 0→2 / 4→4 / 1→1 / 1→0); the honest-limit sentence stated.
- A5 — Health and routes 200; census compared (identical); startup log clean (no traceback).
- A6 — `release-sg349` tag's branch stated (absent before → created on the new image id); no tag removed or moved; state reached: **S1** (no S0 stop, no rollback).
- A7 — No owner name/id/field, no key/`.env`, no provider, no browser, no database write; scratch removed by exact path, the removal shown.
- A8 — PB-3 vacuity: the eight failure shapes named under Constraints and each checked.
- A9 — `HEAD` equals `origin/automation` after the push, both hashes quoted (with the push output); phase seconds from the stamps above.
- A10 — Last line below.

Verification: PASS
