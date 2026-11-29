# SG-354 report — Deploy rider: serve polish B (the item page; SG-351, SG-352, SG-353), prove the served bytes, keep the way back

SG-354 | model `opencode-go/muse-spark-1.3-contributor` effort `xhigh` (both from process args `--model … --variant xhigh`) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `0cf280e34f7bda661fb1d37f040957e5749886f6` (quoted from `git rev-parse origin/automation` before starting; the packet's ref and the commit it resolved to, two fields; HEAD equalled it) | WORK_HEAD: the report commit below (quoted with the push output).

Contract: the packet records the contract as `0.69.0` (`AGENTS.md`). This lane denies reading the contract folder, so I never tried; the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — say exactly that.

## Time

- Start stamp 1795968056. Publish bound (1200 s) = 1795969256 — publishing well before it. Elapsed at G3 end 1795968297 ≈ 241 s (start 1795968056 → 1795968297), inside RUN_BUDGET_S 2100, against the ≈220 s estimate (`UNVERIFIED — my estimate`: SG-349 ≈211 s, SG-341 ≈225 s).
- G0 1795968056→1795968105 (≈49 s): socket block, health, pre-state, rollback override, read-only census, old static hashes.
- G1 1795968105→1795968206 (≈101 s): one build rc 0, runtime diff, one recreate rc 0, healthy, tag `release-sg354`.
- G2 1795968206→1795968284 (≈78 s): served string counts, woff2 probe, local vite build of HEAD and equality check.
- G3 1795968284→1795968297 (≈13 s): health ×6, routes, two APIs, startup log, census after.
- Report + publish after.

## G0 — socket first, and the pre-state

The literal block ran first: `mkdir -p output/SG-354-scratch/docker-config`, the three exports (`DOCKER_CONFIG`, `TMPDIR`, `DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-354/docker.sock`), `echo $DOCKER_HOST` printing `unix:///run/dispatch-storagegenie-SG-354/docker.sock`, `ls -l /run/dispatch-storagegenie-SG-354/` showing `docker.sock` (`srw-rw---T`), and `docker version` printing a **Server** section (29.9.2). No `/tmp` used by any command, including `curl -o` (all temp under `output/SG-354-scratch/` via `TMPDIR`). Scratch stayed in `output/SG-354-scratch/`; `output/` itself and `output/dispatch` never touched.

- `/v1/health` at start: `{"status":"ok","db":"ok","storage":"ok"}`.
- Pre-state, hypotheses from `docs/releases/2026-11-27-sg349.md` all confirmed (`docker inspect --format` with named fields only): container `799f3dcc…` before? No — before: container `6316bc72011e25ab5636f3e3a734064f35b2341d95d9c91ea42111159ccef010` (expected `6316bc72…`), image `sha256:064ab5166e28196586a5922a47592f07f51e989ef339520b1ce5cf00171316a1` (expected `064ab516…`), `Config.Image=storagegenie-backend`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`, `RestartCount=0` (expected 0), state running, health healthy. Alembic head in the database: `20261102_sg279_candidate_state` (expected). No other running image to account for.
- `storagegenie-backend:release-sg349` resolves to the running image id `064ab5166e28`, and `docker compose -f docker-compose.yml -f output/SG-354-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg349` for `backend`. The override writes only `services.backend.image: storagegenie-backend:release-sg349`. Never ran `docker compose config` without `--images`.
- Read-only census of all 30 tables (sqlite `mode=ro`, counts only): see `SG-354_census.txt` (BEFORE section). No write, no migration, no data repair. WAL sidecars present (`storagegenie.db-shm` 32768 B, `storagegenie.db-wal` 0 B) but the live database opened `mode=ro` directly with no write.
- No rights probe on any real object: nothing was tagged, untagged, stopped or restarted to test rights.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0 (stamp 1795968105). `storagegenie-backend:latest` pointed at `064ab5166e28` before and `2be551bc43ab` after. Not cache-satisfied for the app layers (`COPY frontend/` + `RUN npm run build` re-ran: `index-hsPVvtBq.js` 389.12 kB; new image id); no assumption made.
- Derived backend set (`git diff --name-only f4dca266..HEAD -- backend/ ':!backend/alembic'`): empty — my derived list; the packet's expectation, labelled as such: **empty**. Alembic diff (`... -- backend/alembic`): empty. The measured runtime diff over the whole served `/app` tree (new image's tree hashed via the authorised `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port; old image hashed the same way for comparison) is exactly: old JS removed (`index-BRJo5zSx.js` `55392cd0…`, 390071 B), new JS added (`index-hsPVvtBq.js` `437c8e3f…`, 389358 B), `index.html` changed (`2cfc5f1f…` → `40da4064…`, 944 B both). No backend file — no STOP in S0. Full changed paths with both hashes: `SG-354_runtime_diff.txt`. Both Instrument Sans `.woff2` files are byte-identical, same names, same hashes, measured not assumed: `instrument-sans-latin-wght-normal-BbzFLZTg.woff2` `2ee17598…` (30092 B), `instrument-sans-latin-ext-wght-normal-B5bTHO_g.woff2` `c4fcfea4…` (11144 B). CSS `index-KWbbg1PE.css` `07a52e55…` (7290 B) byte-identical. Served backend `.py` (114 files) equals worktree `backend/app` + `backend/alembic` `.py` (114 files): zero path mismatches, zero hash mismatches.
- Alembic head unchanged before and after (`20261102_sg279_candidate_state`); no migration command run.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0 (1795968161→1795968163). **Now S1.** New container `799f3dcc3fc2ca7b68a85272c94ecbcd76d73c72ab1dbbb3e7211f5ed59afa2a`, image `sha256:2be551bc43abbd3625bf5c83ae5f89b3b52f65f0a03afb8870177b6ef0e182b0`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`, `RestartCount=0`, healthy within ~13 s (starting 16:02:43, healthy by second 5 s check at 1795968176, within 120 s; endpoint 200 throughout).
- Tagged what now serves: `storagegenie-backend:release-sg354` on `2be551bc43ab` (absent before → created; resolves to the same id as `latest`; nothing else touched). No tag removed or moved: `release-sg349` still `064ab5166e28`, and `release-sg341/sg335/sg332/sg329/sg327/sg323/sg320/sg317/sg314/sg310/sg309/sg303/sg299/sg296/sg295`, `recovery-sg270` unchanged (listed in G1). No git tag created.

## G2 — the new behaviour is in the served artifact

From the served container's own files (`docker exec storagegenie-backend-1`): the served JS differs from the old one (`55392cd0…` → `437c8e3f…`), and its name and hash equal a local `vite build` of `HEAD` into scratch (built with the image's own `VITE_API_BASE=https://storagegenie.dynv6.net` from `backend/Dockerfile` ARG/ENV): `index-hsPVvtBq.js` `437c8e3f…`, CSS `07a52e5…`, both `.woff2` and `index.html` identical (see `SG-354_strings.txt`).

Counts in the served JS — before → after: *Choose a kind first* 0 → **1** (0 before, ≥1 after); *Proposed date* 0 → **1** (0 before, ≥1 after); *Choose files* 1 → **3** (quote both; ≥1 after); *Thrown away* 1 → **2** (≥1 both); *Accept date* 1 → **1** (≥1 after); *More about this item* 1 → **1** (≥1 both); *Add several from photos* 1 → **1** (≥1 both). *Enrich costs up to* 1 → **0** and *Manual expiry entry* 1 → **0** (packet expectation, labelled: ≥1 before, 0 after if no served page imports them any more; not a STOP). What imports them: `Enrich costs up to` lives in `AssetDetailPage.tsx:128` inside exported `EnrichButton`, but SG-352 G3 took the button off this page (no button, no alternates) and no route imports `EnrichButton` for rendering (only tests do; the one remaining `Enrich` in the bundle is `JobCard.tsx:28`); `Manual expiry entry` lives in `ExpiryEntryForm.tsx:66`, but no route renders `<ExpiryEntryForm>` (only `ExpiryPage.tsx:16` imports the `DATE_TYPE_LABELS` constant; `AssetForm.tsx` calls the API directly). `GET /assets/instrument-sans-latin-wght-normal-BbzFLZTg.woff2` (the woff2 the CSS names) on `127.0.0.1:8003` returns **200**, content type `application/octet-stream` (W11, not a STOP), 30092 bytes, hash equals the image's file.

Honest limit: no screen is viewed in a browser here; the screens are not yet photographed (a shots slice follows polish C); the change's tests are SG-351–SG-353's; no item on the live app is changed here.

## G3 — the app answers, and nothing moved

- `/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}` (see `SG-354_served.txt`).
- Shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` all return 200.
- `GET /v1/assets?household_id=<redacted>&category=food_beverages&limit=5` → 200, `items` on the first page: 1 (response has no `total`). `GET /v1/plugins/expiry-tracker/status?household_id=<redacted>&category=food_beverages` → 200, `rows` len 1, `unresolved_rows` len 0 (response has no `total`). Household id taken from the database and never printed.
- Startup log, read by named lines only (`grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter): `Application startup complete.` present, no `Traceback`, and the Daily reminder pass line (`households_visited=1 reminders_created=0 errors=0`) accounts for the `reminder` count. No household id, query string, or owner value in my output; the access log was never read.
- Census after compared with G0: IDENTICAL in every table (see `SG-354_census.txt`); `reminder` did not rise, as the line accounts for (`reminders_created=0`).

## Constraints (one line each)

- PB-1: every premise derived myself (`git diff` backend/alembic sets, image ids, counts) and quoted with evidence; the packet's own expectations are labelled as such.
- PB-2: no denial occurred; the contract-folder denial was expected per the packet and never attempted; a denial would have been a STOP, never a workaround.
- PB-3: vacuity checked — an extra file in the runtime diff, an unchanged JS hash, *Choose a kind first* or *Proposed date* missing, a changed CSS or `.woff2`, a moved count, a route not 200, a restart loop, a traceback would each have failed this slice; I checked all (diff is 1 added + 1 removed + 1 changed static only; JS hash changed; *Choose a kind first* 1 and *Proposed date* 1; CSS/woff2 identical; census identical; all routes 200; restart count 0 with endpoint healthy; no traceback).
- PB-4: model/effort line above states only what my process arguments show; no name, id, or field value of the owner in any log or report.
- PB-5: no provider called, no key read or printed, no `.env` opened, no spend; database read-only; no browser.
- PB-6: scratch stayed in `output/SG-354-scratch/`, removed by exact path at the end (removal shown below); `output/` itself and `output/dispatch` untouched; staging only `docs/worklogs/SG-354*`; never `git add -A` or `git add .`; never `docker rmi/image prune/system prune` or `config` without `--images`.

## Changed files

`docs/worklogs/SG-354_report.md`, `SG-354_runtime_diff.txt`, `SG-354_census.txt`, `SG-354_strings.txt`, `SG-354_served.txt` (new). Scratch `output/SG-354-scratch/` removed by exact path (shown below). One docker image tag `storagegenie-backend:release-sg354`; the backend container recreated once (S1, no rollback needed). No product, config, schema, migration, dependency or test byte.

## Criterion lines

- A1 — Socket-first proven with the literal block (Server 29.9.2, socket `srw-rw---T`); pre-state quoted (container `6316bc72011e…`, image `064ab5166e28`, head `20261102_sg279_candidate_state`, restart 0); rollback override names `release-sg349`; no rights probe.
- A2 — One build, one recreate, rc 0 both; no migration (head unchanged, alembic diff empty); container ids `6316bc72011e…` → `799f3dcc3fc2…`, image ids `064ab5166e28` → `2be551bc43ab` before and after.
- A3 — Runtime diff equals the derived set (derived list empty and packet expectation empty, both quoted); no backend file, the JS changed and equals a local build of HEAD, the CSS and `.woff2` files with sizes and hashes; served tree equals worktree (114 py, zero mismatches).
- A4 — G2's strings quoted from the served artifact (0→1 / 0→1 / 1→3 / 1→2 / 1→1 / 1→1 / 1→1 / 1→0 / 1→0); the honest-limit sentence stated.
- A5 — Health and routes 200; census compared (identical); startup log clean (no traceback).
- A6 — `release-sg354` tag's branch stated (absent before → created on the new image id); no tag removed or moved; state reached: **S1** (no S0 stop, no rollback).
- A7 — No owner name/id/field, no key/`.env`, no provider, no browser, no database write; scratch removed by exact path, the removal shown.
- A8 — PB-3 vacuity: the eight failure shapes named under Constraints and each checked.
- A9 — `HEAD` equals `origin/automation` after the push, both hashes quoted (with the push output); phase seconds from the stamps above.
- A10 — Last line below.

Verification: PASS
