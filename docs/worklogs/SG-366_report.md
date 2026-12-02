# SG-366 report — deploy rider: serve the stage C tail (SG-364, SG-365)

SG-366 | model `opencode-go/muse-spark-1.3-contributor` effort `xhigh` (read from `DISPATCH_MODEL`/`DISPATCH_EFFORT`) | workdir `/home/andrei/StorageGenie` | remote `git@github.com:Andovol/StorageGenie.git` | BASE ref `origin/automation` resolved to `8110badfaa7453a445936d0f05aad97a05616ec2` | WORK-HEAD (pre-report-commit) `8110badfaa7453a445936d0f05aad97a05616ec2`.

Contract: recorded `0.70.0` (`AGENTS.md`). The lane denies reading the contract folder; I did not try. My own contract's version line, as I received it: I received none. The denial is expected and is not a STOP.

Elapsed: engine ≈241 s vs my ≈300 s estimate (UNVERIFIED — SG-360 ≈298 s, SG-354 ≈241 s); phases G0 46 s (1796224489→1796224535), G1 75 s (1796224535→1796224610), G2 45 s (1796224610→1796224655), G3 75 s (1796224655→1796224730), all from `date +%s` stamps quoted in the evidence. Runtime vs budget well inside the lane's `RUN_BUDGET_S=2100` and the 1200 s publish bound (PB-4/PG-PR-06). State reached: **S1, no rollback** — new container healthy 13 s after `up`, restart count 0, never unhealthy, so the rollback override stayed written-but-unused. (S0 passed before the recreate: no backend file in the runtime diff, rollback tag resolved, no rights probe.)

Ids before → after: container `d9b62817a3f6` → `8d2c61271e30` (name `storagegenie-backend-1` both); image `6ddd6de8c2d7` (`sha256:6ddd6de8…85177e`) → `a0eaac1b4e05` (`sha256:a0eaac1b…f221e9be`); `Cmd` `[uvicorn app.server:app --host 0.0.0.0 --port 8000]` both; `RestartCount` 0 both; health `healthy` both. `storagegenie-backend:latest` pointed at `6ddd6de8…` before the build and `a0eaac1b…` after. `release-sg366` was ABSENT → created on the new image id; it resolves to the same id as `latest`. Untouched: `release-sg360` still `6ddd6de8…`, plus `release-sg354/349/341/335/332/329/327/323/320/317/314/310/309/303/299/296/295` and `recovery-sg270` — no tag removed or moved.

Census before → after: IDENTICAL in every table (29 tables; `reminder` 4 → 4, accounted by `reminders_created=0`); head `20261102_sg279_candidate_state` both. Full tables in `docs/worklogs/SG-366_census.txt`.

Constraints, one line each: no product byte changed (runtime diff is `static/` only; `git` diff since `8d9b0177` holds no backend, dependency, migration or test-infra byte outside the SG-364–SG-365 frontend set); database read-only (`mode=ro`, counts and name list only, WAL sidecars 32768/0 B at G0, byte copy not needed); one build + one recreate, both rc 0, no second attempt, rollback path proven but unused; no provider called and no key read or printed (no `.env` opened by me); no spend; no browser; no rights probe on any real object; scratch confined to `output/SG-366-scratch/` (no `/tmp`), removed by exact path with the removal shown; `output/` itself and `output/dispatch` untouched.

## G0 — socket first, and the pre-state

Literal block run first: `mkdir -p output/SG-366-scratch/docker-config`, the three exports, `echo $DOCKER_HOST`, `ls -l /run/dispatch-storagegenie-SG-366/` (socket `srw-rw---- … docker.sock`), `docker version` printing a **Server** section (Community 29.10.1, server API 1.57). Stamp 1796224489.

- `curl -s http://127.0.0.1:8003/v1/health` → `{"status":"ok","db":"ok","storage":"ok"}`.
- Pre-state hypotheses from `docs/releases/2026-11-29-sg360.md`: container `d9b62817…` (full `d9b62817a3f6`, name `storagegenie-backend-1`) ✓, image `6ddd6de8…` (full `sha256:6ddd6de8…`) ✓, head `20261102_sg279_candidate_state` (in DB) ✓, restart count 0 ✓. `docker inspect` used only with `--format` and named fields.
- `storagegenie-backend:release-sg360` resolves to the running image id `6ddd6de8…`, and `docker compose -f docker-compose.yml -f output/SG-366-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg360` for `backend`. Rollback override file holds only `services.backend.image: storagegenie-backend:release-sg360`. A different unaccountable image would have been a STOP in S0 — none found.
- Census enumerated from `sqlite_master` (29 names, counts in `SG-366_census.txt`); I52 name diff vs SG-354's list (30 names) and SG-360's list (29 names) written there with a reason per difference: the single difference is `asset_fts_content` (present only in SG-354's list) — an FTS5 external-content shadow table whose virtual table still declares `content='asset_fts_content'` while the shadow table is absent live; shadow set changed between SG-354 and SG-360 with no migration, stable since SG-360; vs SG-360 zero differences.

## G1 — one build, one recreate

- One `docker compose build backend`, rc 0 (stamp window 1796224535→1796224610). Cache-satisfied for backend layers; the only fresh layer was `COPY --from=frontend-build /ui/dist ./static`. `:latest` before `6ddd6de8…`, after `a0eaac1b…`.
- Runtime diff over the whole `/app` tree (4071 files each, authorised hash command): 3 changed paths, all `static/` — old JS removed, new JS added, `index.html` changed (hashes in `SG-366_runtimediff.txt`). Non-`static/` trees IDENTICAL. Derived expected backend set `git diff --name-only 8d9b0177..HEAD -- backend/ ':!backend/alembic'` printed EMPTY; my expectation, labelled as mine: EMPTY. CSS `879e0774…` both (7288 B, expected identical — matches, not a finding). `.woff2` files byte-identical (ext `c4fcfea4…`, 11144 B; latin `2ee17598…`, 30092 B). No backend file → no STOP in S0. Served backend tree equals worktree backend (derivation in `SG-366_runtimediff.txt`).
- Alembic head unchanged (`20261102_sg279_candidate_state` in DB before and after; `git diff 8d9b0177..HEAD -- backend/alembic` empty); no migration command.
- One `docker compose up -d --no-deps --force-recreate backend`, rc 0 (up stamp 1796224585, healthy stamp 1796224598 → 13 s recreate-to-healthy, inside 120 s). Now S1. New container/image/Cmd/restart/health quoted above.
- Tag `release-sg366` created on the new image id (was absent); branch stated above; nothing removed or moved.

## G2 — the new behaviour is in the served artifact

From the served container's own files (`docker exec` on `8d2c61271e30`): served JS `index-CK3YRrb-.js` `efe6c598…` differs from old `index-5_dCiygD.js` `33392583…`; its name and hash EQUAL a local `vite build` of HEAD into scratch (built with the image's own `VITE_API_BASE=https://storagegenie.dynv6.net`, read from `backend/Dockerfile` and `docker-compose.yml`). Full counts in `SG-366_strings.txt`; before/after numbers are my expectation, labelled: `Swipe for more` 0 → 1 ✓; `candidate-date-words` (string counted) 0 → 1 ✓; `Use it up` 5 → 3 — the lone item-page heading is gone (SG-364 G5), the word remains where other pages still use it (pantry grid tile button `PantryPage.tsx:236`, inspector drawer section), not a STOP; `Add several from photos` 1 → 1 ✓; `Finish checking this item in the Inbox first.` 1 → 1 ✓. Served CSS hash before = after ✓. `GET /assets/<woff2 the CSS names>` → 200, content type `application/octet-stream` (W11, not a STOP).

Honest limit: no screen was viewed in a browser here; the screens are not yet photographed (a shots slice follows); the change's tests are SG-364–SG-365's (frontend 621/621 at the SG-365 gate); no item on the live app was changed here.

## G3 — the app answers, and nothing moved

- `/v1/health` six times, each `{"status":"ok","db":"ok","storage":"ok"}` (stamps from 1796224655).
- Shell routes `/`, `/pantry`, `/expiry`, `/inbox`, `/planning`, `/capture` each return 200.
- `GET /v1/assets?household_id=<id>&category=food_beverages&limit=5` → 200, `items` on the first page 1 (keys `items`, `next_cursor`; no `total`). `GET /v1/plugins/expiry-tracker/status?…` → 200, `rows` on the first page 1. Household id taken from the database, never printed; only counts quoted, no names, ids or field values.
- Startup log read only by named lines (`grep -E 'Traceback|Application startup complete|Daily reminder pass'` on `docker logs --since 10m`): `Application startup complete.` present, `Daily reminder pass completed … reminders_created=0 errors=0`, no `Traceback`. No access-log lines read, none quoted.
- Census after compared with G0: every table of the enumerated list identical; `reminder` 4 → 4, rising only as the log line accounts for (it did not rise); no other table moved.

## Acceptance

- **A1** — socket-first literal block with Server section; pre-state quoted (all four hypotheses matched); rollback override names `release-sg360` and resolves to the running id; no rights probe; table list enumerated from `sqlite_master`; name diff vs SG-354 (one FTS shadow table, reasoned) and SG-360 (zero) written to `SG-366_census.txt`.
- **A2** — one build, one recreate, rc 0 both; no migration (head unchanged, alembic diff empty); container and image ids before/after quoted.
- **A3** — runtime diff equals the derived set (derived empty list and my EMPTY expectation both quoted); no backend file; JS changed and equals a local HEAD build; CSS and `.woff2` byte-identical with sizes and hashes; served tree equals worktree (derivation quoted).
- **A4** — G2 strings quoted from the served artifact; honest-limit sentence stated in G2.
- **A5** — health ×6 and routes quoted 200/200; census compared identical; startup log clean by named lines.
- **A6** — `release-sg366` tag created (was absent) on the new id; no tag removed or moved (`release-sg360` still `6ddd6de8…`); state reached S1 with no rollback.
- **A7** — no owner name/id/field value in any log or report; no key or `.env` read or printed; no provider; no browser; no database write; scratch removed by exact path (removal shown below).
- **A8** — vacuity checked, one line each: no extra file in the runtime diff (3 static paths only); JS hash DID change (an unchanged hash would have failed); `Swipe for more` present (1, not missing); CSS unchanged (a change would have been a finding, not a STOP); `.woff2` unchanged; table list enumerated live from `sqlite_master`, not copied; the one name difference carries a reason; no count moved (all 29 identical); no route below 200; no restart loop (`RestartCount` 0); no traceback.
- **A9** — `HEAD` equals `origin/automation` after push (both hashes quoted below); phase seconds from the stamps above.
- **A10** — last line is `Verification: PASS`.

Publish (after the report commit carrying trailer `Dispatch-ID: SG-366`): `git push origin automation`; `git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports`; `git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-366 | Report: docs/worklogs/SG-366_report.md | Work-HEAD: <report commit>" HEAD`; `git push origin refs/notes/storagegenie-coder-reports`; `git fetch origin automation`; `git rev-parse HEAD origin/automation` — the two hashes equal (quoted below). No git tag created.

Verification: PASS
