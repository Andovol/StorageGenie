# SG-406 deploy rider — serve W-b2 (SG-405) switched off, prove bytes, keep way back
Model: opencode-go/muse-spark-1.3-contributor (DISPATCH_MODEL), effort: xhigh (DISPATCH_EFFORT).
Workdir: /home/andrei/StorageGenie. Remote: git@github.com:Andovol/StorageGenie.git.
BASE ref: origin/automation, resolved: 111916bb6b04c4565d265a24b84074048f4155d0.
WORK_HEAD: 111916bb6b04c4565d265a24b84074048f4155d0 (pre-report); report commit in receipt note.
Engine ~180s vs ~300s estimate. G0 1796935655-1796935739 (84s). G1 1796935739-1796935808 (69s). G2 1796935813-1796935830 (17s). G3 1796935830-1796935834 + report (4s + report). Budget RUN_BUDGET_S 2100s respected; publish before 1200s bound.

Contract version line as received: none (no version line received in dispatch).
Lane denies contract folder; no read attempted (expected denial, not a STOP).

This slice changes no product byte. Serves gated SG-405 work, writes only docs/worklogs/SG-406*, scratch path and one image tag.
DATABASE read-only only (schema head + census, no write/migration/repair). One backend recreate. Provider: none (no call, no key, no .env opened, no spend).
Contract recorded 0.75.1 (AGENTS.md) — lane denies contract folder; own contract version line echoed above (none).
Authority D49/D54, W-b plan docs/plans/2026-12-07-w-b-slicing.md, standing deploy rule, SG-405 rating 95.

G0 socket-first literal (copied exactly, ran 1796935655):
mkdir -p output/SG-406-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-406-scratch/docker-config"
export TMPDIR="$PWD/output/SG-406-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-406/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-406/
docker version
Result: unix:///run/dispatch-storagegenie-SG-406/docker.sock listed (srw, 0 B sock), docker version prints Server section (29.10.1, API 1.57, rootless). No STOP.
Scratch in output/SG-406-scratch/ only; no /tmp for any command including curl -o; never output/ itself or output/dispatch. No find /data -newer. date +%s at each goal start (stamps above).

Health pre: `{"status":"ok","db":"ok","storage":"ok"}` (quoted).
Pre-state hypotheses from docs/releases/2026-12-07-sg404.md: container e8a93b2e…, image b6ba476a…, head 20261205_sg385_asset_kind, restart 0.
Measured (docker inspect --format only, named fields):
ID=e8a93b2e88aa20d665255b7f1ca5dd0ec45849d01a531e05bfb80e013a5d5221 Image=storagegenie-backend ImageID=sha256:b6ba476aeef430b8c0eef27500010a1de3342b820b0ae573a43efa6ca4c3394c Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000] Restarts=0 State=running Health=healthy.
Matches hypotheses. Different unaccounted image would have been STOP in S0 — none.
storagegenie-backend:release-sg404 resolves to sha256:b6ba476aeef430b8c0eef27500010a1de3342b820b0ae573a43efa6ca4c3394c = running image id.
`docker compose -f docker-compose.yml -f output/SG-406-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg404` for backend; otherwise STOP — passed.
Rollback override writes only services.backend.image: storagegenie-backend:release-sg404. Never docker compose config without --images.
No rights probe on any real object (never tag/untag/stop/restart to test).

Census (read-only, file:data/db/storagegenie.db?mode=ro directly; -wal 0 B -shm 32768 B same as SG-404 so no byte copy per SG-295 I1; counts only):
table_count=30 view_count=1 total=31; head 20261205_sg385_asset_kind.
Enumerated from sqlite_master WHERE type IN ('table','view') ORDER BY type,name:
table alembic_version, table assertion, table asset, table asset_evidence, table asset_fts, table asset_fts_config, table asset_fts_data, table asset_fts_docsize, table asset_fts_idx, table asset_kind, table asset_location, table asset_relation, table audit_event, table candidate, table enrich_snapshot, table evidence, table guardrail_event, table household, table idempotency_key, table job, table job_step, table location, table observation, table planning_suggestion, table provider_call, table reminder, table review_task, table saved_search, table source_attribution, table user, view asset_fts_content.
Counts G0: alembic_version=1 assertion=44 asset=7 asset_evidence=20 asset_fts=7 asset_fts_config=1 asset_fts_data=9 asset_fts_docsize=7 asset_fts_idx=7 asset_kind=7 asset_location=1 asset_relation=1 audit_event=109 candidate=10 enrich_snapshot=4 evidence=27 guardrail_event=2 household=1 idempotency_key=11 job=11 job_step=72 location=1 observation=20 planning_suggestion=0 provider_call=39 reminder=4 review_task=9 saved_search=0 source_attribution=0 user=2 asset_fts_content(view)=7.
Name diff vs docs/worklogs/SG-404_census.txt written to docs/worklogs/SG-406_census.txt: (none). Reason: no migration in SG-405 (head unchanged, only wardrobe edit + hidden filter + 2 test files); this slice writes no product byte. Counts vs SG-404 identical.
Module (same census connection): `|3` (=NULL=3) and `pantry|4`, no clothing pair. A clothing pair would have been STOP in S0 — none.

Surfaces before (household id from DB, never printed; never POST/PATCH/DELETE; never POST insights; never name/id):
GET /v1/analytics/summary → 200; stats id+value only: assets.total=7 assets.active=7 assets.by_status={'ACTIVE':7} category.food_beverages=1 category.medicine_pharma=0 category.cosmetics_personal_care=0 category.household_chemicals=0 category.documents_other=0 category.non_perishable=0 category.uncategorized=6 expiry.expired=1 expiry.within_7_days=0 expiry.within_30_days=0 expiry.safe=0 expiry.unknown=6 waste.expired_untouched=1 adherence.suggestions.pending=0 adherence.suggestions.confirmed=0 adherence.suggestions.dismissed=0 adherence.review_tasks.open=0 adherence.review_tasks.resolved=9 (21 stats).
GET /v1/assets/facets → 200; kind={food_beverages:4 meat:1 medicine:1 unknown:1} asset_type={food_beverages:3 meat:1 medicine:1 soup:1 unknown:1} status={ACTIVE:7}.
GET /v1/assets → 200 count 7 (count only).
GET /v1/wardrobe/palette → 404; GET /v1/wardrobe/garments → 404 (expected).
GET /v1/taxonomy → 200 plugins=1 cats=6 ids=food_beverages,medicine_pharma,cosmetics_personal_care,household_chemicals,documents_other,non_perishable.

G1 one build one recreate:
One `docker compose build backend` rc 0. latest before sha256:b6ba476aeef430b8c0eef27500010a1de3342b820b0ae573a43efa6ca4c3394c; latest after sha256:cab162ab05a4f431f5fa227a08fd427fe18dd325fd782c638cae20e790ca3d65 (not cache-satisfied; COPY backend + pip rebuilt).
Runtime diff over whole served /app tree (old release-sg404 vs new latest via authorised `docker run --rm --network none --entrypoint sh <tag> -c 'cd /app && find . -type f -exec sha256sum {} +'`; no mounts/env/port):
TOTAL old=4092 new=4093 changed=6; static 5 files 0 changed (identical).
Changed: ./app/api/v1/assets.py (old b86ab0b4… new 955990c5…), ./app/api/v1/wardrobe.py (old 46628d5d… new 4d2a871c…), ./app/services/asset_service.py (old dfcef908… new f6b28e25…), ./app/services/wardrobe.py (old d530e636… new 0785c4b4…), ./tests/test_sg399_module_param.py, ./tests/test_sg405_wardrobe_patch.py (old MISSING new d59762da…).
Derived expected set (git diff --name-only release-2026-12-07-sg404..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'): backend/app/api/v1/assets.py backend/app/api/v1/wardrobe.py backend/app/services/asset_service.py backend/app/services/wardrobe.py — quoted; packet expectation the four files. Measured backend runtime outside derived set: none. STOP condition not triggered. Evidence docs/worklogs/SG-406_runtime_diff.txt (paths + both hashes, no full dumps).
Alembic head unchanged before/after (20261205_sg385_asset_kind); no migration command; git diff backend/alembic empty; tests diff only the two files above; static identical; no dependency (requirements/Dockerfile diff empty).
One `docker compose up -d --no-deps --force-recreate backend` rc 0. Now S1.
Before: container e8a93b2e88aa20d665255b7f1ca5dd0ec45849d01a531e05bfb80e013a5d5221 image sha256:b6ba476aeef430b8c0eef27500010a1de3342b820b0ae573a43efa6ca4c3394c.
After: container 78f0888bbf7be9007f4058a5de8e25cb984a7ad12c03693e8930a0598dff0455 image sha256:cab162ab05a4f431f5fa227a08fd427fe18dd325fd782c638cae20e790ca3d65 Cmd [uvicorn app.server:app --host 0.0.0.0 --port 8000] Restarts 0 State running Health starting→healthy. Recreate-to-healthy 17s (1796935782→1796935799; 14s from rc at 1796935785), within 120s. No restart loop; S1 rollback not needed.
Tag what serves: storagegenie-backend:release-sg406 was absent → created on cab162…; now resolves same as latest. Never remove/move; release-sg404/402/400/398/395/393/391/386/382/378/373/370/366/360/354/349/341/335/332/329/327/323/320/317/314/310/309/303/299/296/295 and recovery-sg270 stay.

G2 served switched off nothing moved:
Served hashes (docker exec sha256sum /app/…): assets.py 955990c58c4e3d5d23b5c733128722725f031deaf971fa89c9dc081e23d4d7a5, wardrobe.py 4d2a871c0abd59c88df2414ddfaf8ebe682e7c161ca1388194cbe6eb1b692b2d, asset_service.py f6b28e254ad1833526909d60f574c16387f05315c63b2466228629c77dc18843, wardrobe.py(services) 0785c4b48192ded530fdf3584f1b811d593cfc81b7958b3b5495235cb23c7bf8 — each equals HEAD sha256sum quoted. grep -c sg_wardrobe_enabled served /app/app/config.py:1 /app/app/api/v1/wardrobe.py:2 /app/app/api/v1/assets.py:1; worktree same 1/2/1 quoted.
Switch: docker exec python -c "from app.config import settings; print(settings.sg_wardrobe_enabled)" → False quoted (one boolean, no other setting).
Surfaces after equal G0: wardrobe palette 404 garments 404; analytics 21 stat values identical; facet pairs identical; catalog count 7 identical; taxonomy 200 cats 6 identical. No difference to report as finding; none repaired. Never changed item.
Honest limit: no screen is viewed in a browser here; the edit route, the one-commit writes and the catalog filter's effect on a garment are proved only by SG-405's tests (no garment exists live, so the filter's live effect is nil by construction); no item on the live app is changed here. State that.

G3 app answers nothing moved:
Health 1796935830 x6 all `{"status":"ok","db":"ok","storage":"ok"}` quoted. Shell routes / /pantry /expiry /inbox /planning /capture all 200. GET /v1/plugins/expiry-tracker/status?household_id=<redacted>&category=food_beverages → 200 status only. Household id never printed.
Startup log read only by named lines: `docker logs --since 10m | grep -E 'Traceback|Application startup complete|Daily reminder pass'` → INFO Application startup complete.; app.services.reminders.daily - Daily reminder pass completed as_of=2026-12-10 households_visited=1 reminders_created=0 errors=0; no Traceback. Access log not read (carries ids).
Census after (same read-only connection, 1796935834): 31 names identical; every count identical (assertion=44 asset=7 asset_kind=7 audit_event=109 reminder=4→4 accounted by reminders_created=0); asset/assertion/asset_kind/audit_event did not move; no other table moved.

Acceptance:
A1 socket literal proven; pre-state quoted; rollback override names release-sg404; no rights probe; table/view list enumerated from sqlite_master; name diff vs SG-404 written with reason; module pairs quoted no clothing.
A2 one build one recreate rc 0; no migration (head unchanged alembic diff empty); container/image ids before/after quoted.
A3 runtime diff equals derived set (both quoted); static identical; served tree equals worktree (G2 hashes equal HEAD).
A4 G2 served hashes equal HEAD, counts 1/2/1 and False quoted; Wardrobe 404s before/after; stats/facets/catalog/taxonomy before/after compared equal; honest-limit sentence stated.
A5 health/routes 200; census compared; log clean.
A6 release-sg406 created on automation HEAD on new image cab162…; no tag removed/moved; state reached S1 (healthy, no rollback).
A7 no owner name/id/field value in logs/report (slugs/counts only); no key/.env read/printed; no provider; no browser; no DB write; scratch removed by exact path (shown below).
A8 PB-3 vacuity checked: file outside derived set (none), served hash vs HEAD (equal), Wardrobe 200 (stayed 404), switch True (stayed False), .env/compose change (none), POST/PATCH/DELETE (none), stat/facet/catalog/taxonomy moved (none), insight call (none), module pair copied (measured), table list copied (enumerated), census moved (none), route non-200 (none), restart loop (none), traceback (none).
A9 pre-push pair quoted: 111916bb6b04c4565d265a24b84074048f4155d0 111916bb6b04c4565d265a24b84074048f4155d0; phase seconds from stamps above.
A10 last line below.

Constraints one line each: no product/config/schema/migration/dependency/test byte; no other service touched; no data repair; no script under /app/scripts run; photos/files untouched; stage only docs/worklogs/SG-406* (git show --stat holds only those); authorised runtimes only (docker/compose named, curl 127.0.0.1, read-only SQLite); never docker rmi/image prune/system prune/compose config without --images; hang bounds respected (version <120s build <900s recreate <300s health <120s census <300s); budget 2100s publish before 1200s.

Verification: PASS
