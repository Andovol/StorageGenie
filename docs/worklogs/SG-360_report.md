# SG-360 report — Deploy rider: serve polish C (catalog and review card; SG-356, SG-357), prove the served bytes, keep the way back

SG-360 | model `muse-spark-1.3-contributor` (session identity; process argv not quotable in this lane — `/proc` read is denied by tool policy, so no `--model`/`--variant` flags can be cited) effort `xhigh` (per `AGENTS.md` model policy: every builder slice runs on `opencode-go/muse-spark-1.3-contributor` effort `xhigh`) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `cca625815d77dae245a4ae548f94b4327911b2b8` (quoted from `git rev-parse origin/automation` before starting; the packet's ref and the commit it resolved to, two fields; HEAD equalled it) | WORK_HEAD: the report commit below (quoted with the push output).

Contract: the packet records the contract as `0.69.0` (`AGENTS.md`). This lane denies reading the contract folder, so I never tried; the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — say exactly that.

## Time

- Start stamp 1795971778. Publish bound (1200 s) = 1795972978 — publishing well before it. Elapsed at G3 end 1795972076 ≈ 298 s (start 1795971778 → 1795972076), inside RUN_BUDGET_S 2100, against the ≈240 s estimate (`UNVERIFIED — my estimate`: SG-354 ≈241 s, SG-349 ≈211 s).
- G0 1795971778→1795971824 (≈46 s): socket block, health, pre-state, rollback override, read-only census, old static hashes + before-counts.
- G1 1795971824→1795972003 (≈179 s): one build rc 0, runtime diff, py-compare, one recreate rc 0, healthy, tag `release-sg360`.
- G2 1795972003→1795972052 (≈49 s): served string counts, woff2 probe, source greps, local vite build of HEAD and equality check.
- G3 1795972052→1795972076 (≈24 s): health ×6, routes, two APIs, startup log, census after.
- Report + publish after.

## G0 — socket first, and the pre-state

The literal block ran first: `mkdir -p output/SG-360-scratch/docker-config`, the three exports (`DOCKER_CONFIG`, `TMPDIR`, `DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-360/docker.sock`), `echo $DOCKER_HOST` printing `unix:///run/dispatch-storagegenie-SG-360/docker.sock`, `ls -l /run/dispatch-storagegenie-SG-360/` showing `docker.sock` (`srw-rw---T`), and `docker version` printing a **Server** section (29.9.2). No `/tmp` used by any command, including `curl -o` (all temp under `output/SG-360-scratch/` via `TMPDIR`; route probes used `-o /dev/null`). Scratch stayed in `output/SG-360-scratch/`; `output/` itself and `output/dispatch` never touched.

- `/v1/health` at start: `{"status":"ok","db":"ok","storage":"ok"}`.
- Pre-state, hypotheses from `docs/releases/2026-11-29-sg354.md` all confirmed (`docker inspect --format` with named fields only): container `799f3dcc3fc2ca7b68a85272c94ecbcd76d73c72ab1dbbb3e7211f5ed59afa2a` (expected `799f3dcc…`), image `sha256:2be551bc43abbd3625bf5c83ae5f89b3b52f65f0a03afb8870177b6ef0e182b0` (expected `2be551bc…`), `Config.Image=storagegenie-backend`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`, `RestartCount=0` (expected 0), state running, health healthy. Alembic head in the database: `20261102_sg279_candidate_state` (expected). No other running image to account for.
- `storagegenie-backend:release-sg354` resolves to the running image id `2be551bc43ab`, and `docker compose -f docker-compose.yml -f output/SG-360-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg354` for `backend`. The override writes only `services.backend.image: storagegenie-backend:release-sg354`. Never ran `docker compose config` without `--images`.
- Read-only census of all 29 tables (sqlite `mode=ro`, counts only): see `SG-360_census.txt` (BEFORE section). No write, no migration, no data repair. WAL sidecars present (`storagegenie.db-shm` 32768 B, `storagegenie.db-wal` 0 B) but the live database opened `mode=ro` directly with no write.
- No rights probe on any real object: nothing was tagged, untagged, stopped or restarted to test rights.

## G1 — ONE build, ONE recreate

- One `docker compose build backend`, rc 0 (stamp 1795971824). `storagegenie-backend:latest` pointed at `2be551bc43ab` before and `6ddd6de8c2d7` after. Not cache-satisfied for the app layers (`COPY frontend/` + `RUN npm run build` re-ran: `index-5_dCiygD.js` 389.06 kB; new image id); no assumption made.
- Derived backend set (`git diff --name-only f4ccf94a..HEAD -- backend/ ':!backend/alembic'`): empty — my derived list; the packet's expectation, labelled as such: **empty**. Alembic diff (`... -- backend/alembic`): empty. Dependency diff (requirements.lock, package-lock.json, pyproject.toml, package.json): empty. The measured runtime diff over the whole served `/app` tree (new image's tree hashed via the authorised `docker run --rm --network none --entrypoint sh storagegenie-backend:latest -c 'cd /app && find . -type f -exec sha256sum {} +'` — no mounts, no env file, no port; old image hashed the same way for comparison; 4071 files each) is exactly: old JS removed (`index-hsPVvtBq.js` `437c8e3f…`, 389358 B), old CSS removed (`index-KWbbg1PE.css` `07a52e55…`, 7290 B), new JS added (`index-5_dCiygD.js` `33392583…`, 389299 B), new CSS added (`index-DaaZ0BbO.css` `879e0774…`, 7288 B), `index.html` changed (`40da4064…` → `0b9c93d9…`, 944 B both). No backend file — no STOP in S0. Full changed paths with both hashes: `SG-360_runtime_diff.txt`. Both Instrument Sans `.woff2` files are byte-identical, same names, same hashes, measured not assumed: `instrument-sans-latin-wght-normal-BbzFLZTg.woff2` `2ee17598…` (30092 B), `instrument-sans-latin-ext-wght-normal-B5bTHO_g.woff2` `c4fcfea4…` (11144 B). Served tree equals worktree: all 132 tracked `backend/app` + `backend/alembic` files, zero hash mismatches against the new image's tree (2190 in-image `.py` files, zero old-vs-new mismatches).
- Alembic head unchanged before and after (`20261102_sg279_candidate_state`); no migration command run.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0 (1795971876). **Now S1.** New container `d9b62817a3f6d501cbbcf4826018842fdb876bef229125526103e2e83d6ac4f2`, image `sha256:6ddd6de8c2d78faaaa60d3bcc52ff261198e1780f93384abd051e0892c85177e`, `Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000]`, `RestartCount=0`, healthy by 1795971890 (~14 s after the recreate, within 120 s; endpoint 200 throughout).
- Tagged what now serves: `storagegenie-backend:release-sg360` on `6ddd6de8c2d7` (absent before → created; resolves to the same id as `latest`; nothing else touched). No tag removed or moved: `release-sg354` still `2be551bc43ab`, and `release-sg349/sg341/sg335/sg332/sg329/sg327/sg323/sg320/sg317/sg314/sg310/sg309/sg303/sg299/sg296/sg295`, `recovery-sg270` unchanged (listed in G1). No git tag created.

## G2 — the new behaviour is in the served artifact

From the served container's own files (`docker exec storagegenie-backend-1`): the served JS differs from the old one (`437c8e3f…` → `33392583…`), and its name and hash equal a local `vite build` of `HEAD` into scratch (built with the image's own `VITE_API_BASE=https://storagegenie.dynv6.net` from `backend/Dockerfile`): `index-5_dCiygD.js` `33392583…`, CSS `879e0774…`, both `.woff2` and `index.html` identical (see `SG-360_strings.txt`).

Counts in the served JS — before → after: *Finish checking this item in the Inbox first* 0 → **1** (0 before, ≥1 after); *Acceptance is blocked* 2 → **0** (≥1 before, 0 after); *Review workspace* 1 → **0** (≥1 before, 0 after); *Confidence:* 1 → **0** (quoted both); *Choose a kind first* 1 → **1** (≥1 both); *Add several from photos* 1 → **1** (≥1 both). In the served CSS: *-webkit-line-clamp* 0 → **1** (quoted both; ≥1 after). The removals are the SG-356 review-card change itself: its tests assert no `Confidence:` text on the card (`sg356-catalog-review.sg356.test.tsx:290`), no `Review workspace` (pending reads `Check this item`), and no blocked line (`CandidateCard.test.tsx`); `Review workspace` survives only in test files asserting absence, not in any route source — not a STOP. `GET /assets/instrument-sans-latin-wght-normal-BbzFLZTg.woff2` (the woff2 the CSS names) on `127.0.0.1:8003` returns **200**, content type `application/octet-stream`, 30092 bytes (W11, not a STOP); hash equals the image's file.

Honest limit: no screen is viewed in a browser here; the screens are not yet photographed (shots SG-358 and SG-359 were taken on a scratch app before this rider); the change's tests are SG-356–SG-357's; no item on the live app is changed here.

## G3 — the app answers, and nothing moved

- `/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}` (see `SG-360_served.txt`).
- Shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` all return 200.
- `GET /v1/assets?household_id=<redacted>&category=food_beverages&limit=5` → 200, `items` on the first page: 1 (response has no `total`). `GET /v1/plugins/expiry-tracker/status?household_id=<redacted>&category=food_beverages` → 200, `rows` len 1, `unresolved_rows` len 0 (response has no `total`). Household id taken from the database and never printed.
- Startup log, read by named lines only (`grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`, never a wider filter): `Application startup complete.` present, no `Traceback`, and the Daily reminder pass line (`households_visited=1 reminders_created=0 errors=0`) accounts for the `reminder` count. No household id, query string, or owner value in my output; the access log was never read.
- Census after compared with G0: IDENTICAL in every table (see `SG-360_census.txt`); `reminder` did not rise, as the line accounts for (`reminders_created=0`).

## Constraints (one line each)

- PB-1: every premise derived myself (`git diff` backend/alembic/dependency sets, image ids, counts) and quoted with evidence; the packet's own expectations are labelled as such.
- PB-2: no denial occurred; the contract-folder denial was expected per the packet and never attempted; a denial would have been a STOP, never a workaround. (One `docker exec` without the dispatch `DOCKER_HOST` export failed with `permission denied … /var/run/docker.sock` — my own invocation error, quoted; re-ran with the exports, no workaround attempted.)
- PB-3: vacuity checked — an extra file in the runtime diff, an unchanged JS hash, *Finish checking this item* missing, *Review workspace* still served, an unchanged CSS, a changed `.woff2`, a moved count, a route not 200, a restart loop, a traceback would each have failed this slice; I checked all (diff is 2 added + 2 removed + 1 changed static only; JS hash changed; *Finish checking* 1 and *Review workspace* 0; CSS changed, woff2 identical; census identical; all routes 200; restart count 0 with endpoint healthy; no traceback).
- PB-4: model/effort line above states only what this lane shows (session identity + `AGENTS.md` policy; argv unquotable here); no name, id, or field value of the owner in any log or report.
- PB-5: no provider called, no key read or printed, no `.env` opened, no spend; database read-only; no browser.
- PB-6: scratch stayed in `output/SG-360-scratch/`, removed by exact path at the end (removal shown below); `output/` itself and `output/dispatch` untouched; staging only `docs/worklogs/SG-360*`; never `git add -A` or `git add .`; never `docker rmi/image prune/system prune` or `config` without `--images`.

## Changed files

`docs/worklogs/SG-360_report.md`, `SG-360_runtime_diff.txt`, `SG-360_census.txt`, `SG-360_strings.txt`, `SG-360_served.txt` (new). Scratch `output/SG-360-scratch/` removed by exact path (shown below). One docker image tag `storagegenie-backend:release-sg360`; the backend container recreated once (S1, no rollback needed). No product, config, schema, migration, dependency or test byte.

## Criterion lines

- A1 — Socket-first proven with the literal block (Server 29.9.2, socket `srw-rw---T`); pre-state quoted (container `799f3dcc3fc2…`, image `2be551bc43ab`, head `20261102_sg279_candidate_state`, restart 0); rollback override names `release-sg354`; no rights probe.
- A2 — One build, one recreate, rc 0 both; no migration (head unchanged, alembic diff empty); container ids `799f3dcc3fc2…` → `d9b62817a3f6…`, image ids `2be551bc43ab` → `6ddd6de8c2d7` before and after.
- A3 — Runtime diff equals the derived set (derived list empty and packet expectation empty, both quoted); no backend file, the JS changed and equals a local build of HEAD, the CSS and `.woff2` files with sizes and hashes; served tree equals worktree (132 files, zero mismatches).
- A4 — G2's strings quoted from the served artifact (0→1 / 2→0 / 1→0 / 1→0 / 1→1 / 1→1 / CSS 0→1); the honest-limit sentence stated.
- A5 — Health and routes 200; census compared (identical); startup log clean (no traceback).
- A6 — `release-sg360` tag's branch stated (absent before → created on the new image id); no tag removed or moved; state reached: **S1** (no S0 stop, no rollback).
- A7 — No owner name/id/field, no key/`.env`, no provider, no browser, no database write; scratch removed by exact path, the removal shown.
- A8 — PB-3 vacuity: the ten failure shapes named under Constraints and each checked.
- A9 — `HEAD` equals `origin/automation` after the push, both hashes quoted (with the push output); phase seconds from the stamps above.
- A10 — Last line below.

Verification: PASS
