# SG-408 deploy rider — serve W-c1 (SG-407) switched off, prove bytes, keep way back
SG-408 | model `opencode-go/muse-spark-1.3-contributor` effort `xhigh` (DISPATCH_MODEL/DISPATCH_EFFORT) | workdir `/home/andrei/StorageGenie` | remote `git@github.com:Andovol/StorageGenie.git` | BASE ref `origin/automation`, resolved commit `427f7ccbcba3508a542e6bc14924265462b35494` | WORK_HEAD pre-report `427f7ccbcba3508a542e6bc14924265462b35494` (report commit in receipt note). Engine ~149s vs ≈300s estimate (SG-404 277s, SG-406 293s). G0 1796937673-1796937722 (49s). G1 1796937722-1796937782 (60s). G2 1796937782-1796937812 (30s). G3 1796937812-1796937822 (10s + report). Budget RUN_BUDGET_S 2100s respected; publish before 1200s bound.

Contract version line as received: I received none. (Lane denies the contract folder; no attempt made; denial expected, not a STOP.)
Packet contract recorded 0.75.1 (AGENTS.md) — lane denies that folder; own contract line echoed above (none), never the project file's line.
This slice changes no product byte. Serves gated SG-407 work, writes only docs/worklogs/SG-408*, scratch path and one image tag.
DATABASE read-only only (schema head + census, no write/migration/repair). One backend recreate. Provider: none (no call, no key, no .env opened, no spend; .env never touched).
Authority D49, D54, D72; W-c plan docs/plans/2026-12-10-w-c-slicing.md (W-c1: rider after it); standing deploy rule (AGENTS.md: every app-changing slice deployed right after it is rated). SG-407 rating 94.

G0 socket-first literal (copied exactly, ran 1796937673):
mkdir -p output/SG-408-scratch/docker-config
export DOCKER_CONFIG="$PWD/output/SG-408-scratch/docker-config"
export TMPDIR="$PWD/output/SG-408-scratch"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-408/docker.sock"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-408/
docker version
Result: unix:///run/dispatch-storagegenie-SG-408/docker.sock listed (srw), docker version prints Server section (29.10.1, API 1.57, rootless). No STOP.
Scratch in output/SG-408-scratch/ only; no /tmp for any command including curl -o; never output/ itself or output/dispatch. No find /data -newer, no listing of live data. date +%s at each goal start (stamps above).

Health pre: `{"status":"ok","db":"ok","storage":"ok"}` (quoted).
Pre-state hypotheses from docs/releases/2026-12-10-sg406.md: container 78f0888b…, image cab162ab…, head 20261205_sg385_asset_kind, restart 0.
Measured (docker inspect --format only, named fields):
ID=78f0888bbf7be9007f4058a5de8e25cb984a7ad12c03693e8930a0598dff0455 Image=sha256:cab162ab05a4f431f5fa227a08fd427fe18dd325fd782c638cae20e790ca3d65 Cmd=["uvicorn","app.server:app","--host","0.0.0.0","--port","8000"] Restarts=0 State=running Health="healthy".
Matches hypotheses. Different unaccounted image would have been STOP in S0 — none.
storagegenie-backend:release-sg406 resolves to sha256:cab162ab05a4f431f5fa227a08fd427fe18dd325fd782c638cae20e790ca3d65 = running image id.
`docker compose -f docker-compose.yml -f output/SG-408-scratch/rollback.override.yml config --images` names `storagegenie-backend:release-sg406` for backend; otherwise STOP — passed.
Rollback override writes only services.backend.image: storagegenie-backend:release-sg406. Never docker compose config without --images.
No rights probe on any real object (never tag/untag/stop/restart to test).

Census (read-only, file:data/db/storagegenie.db?mode=ro directly; -wal 0 B -shm 32768 B same as SG-406 so no byte copy per SG-295 I1; counts only):
table_count=30 view_count=1 total=31; head 20261205_sg385_asset_kind.
Enumerated from sqlite_master WHERE type IN ('table','view') ORDER BY type,name:
table alembic_version, table assertion, table asset, table asset_evidence, table asset_fts, table asset_fts_config, table asset_fts_data, table asset_fts_docsize, table asset_fts_idx, table asset_kind, table asset_location, table asset_relation, table audit_event, table candidate, table enrich_snapshot, table evidence, table guardrail_event, table household, table idempotency_key, table job, table job_step, table location, table observation, table planning_suggestion, table provider_call, table reminder, table review_task, table saved_search, table source_attribution, table user, view asset_fts_content.
Counts G0: alembic_version=1 assertion=44 asset=7 asset_evidence=20 asset_fts=7 asset_fts_config=1 asset_fts_data=9 asset_fts_docsize=7 asset_fts_idx=7 asset_kind=7 asset_location=1 asset_relation=1 audit_event=109 candidate=10 enrich_snapshot=4 evidence=27 guardrail_event=2 household=1 idempotency_key=11 job=11 job_step=72 location=1 observation=20 planning_suggestion=0 provider_call=39 reminder=4 review_task=9 saved_search=0 source_attribution=0 user=2 asset_fts_content(view)=7.
Name diff vs docs/worklogs/SG-406_census.txt written to docs/worklogs/SG-408_census.txt: (none). Reason: no migration in SG-407 (head unchanged, only garment photo/crop API plus one test file, no alembic change); this slice writes no product byte. Counts vs SG-406 identical.
Module (same census connection): `NULL=3` and `pantry=4`, no clothing pair. A clothing pair would have been STOP in S0 — none.

Surfaces before (household id from DB, never printed; never POST/PATCH/DELETE; never POST insights; never name/id):
GET /v1/analytics/summary → 200; stats id+value only: assets.total=7 assets.active=7 assets.by_status={'ACTIVE': 7} category.food_beverages=1 category.medicine_pharma=0 category.cosmetics_personal_care=0 category.household_chemicals=0 category.documents_other=0 category.non_perishable=0 category.uncategorized=6 expiry.expired=1 expiry.within_7_days=0 expiry.within_30_days=0 expiry.safe=0 expiry.unknown=6 waste.expired_untouched=1 adherence.suggestions.pending=0 adherence.suggestions.confirmed=0 adherence.suggestions.dismissed=0 adherence.review_tasks.open=0 adherence.review_tasks.resolved=9 (21 stats).
GET /v1/assets/facets → 200; kind={food_beverages:4 meat:1 medicine:1 unknown:1} asset_type={food_beverages:3 meat:1 medicine:1 soup:1 unknown:1} status={ACTIVE:7}.
GET /v1/assets → 200 count 7 (count only).
GET /v1/wardrobe/palette → 404; GET /v1/wardrobe/garments → 404 (expected).
GET /v1/taxonomy → 200 cats=6.

G1 one build one recreate:
One `docker compose build backend` rc 0. latest before sha256:cab162ab05a4f431f5fa227a08fd427fe18dd325fd782c638cae20e790ca3d65; latest after sha256:8e1bef372c914e0e98d29633191f197bd796aacf100d874a53512f8c0e21be60 (COPY backend rebuilt; frontend layers cached).
Runtime diff over whole served /app tree (old release-sg406 vs new latest via authorised `docker run --rm --network none --entrypoint sh <tag> -c 'cd /app && find . -type f -exec sha256sum {} +'`; no mounts/env/port):
TOTAL old=4093 new=4094 changed=3; static 0 changed (identical).
Changed: ./app/api/v1/wardrobe.py (old 4d2a871c… new 96d027d2…), ./app/services/wardrobe.py (old 0785c4b4… new 2f448172…), ./tests/test_sg407_garment_photo.py (old MISSING new 27a24476…).
Derived expected set (git diff --name-only release-2026-12-10-sg406..HEAD -- backend/ ':!backend/alembic' ':!backend/tests'): backend/app/api/v1/wardrobe.py backend/app/services/wardrobe.py — quoted; packet expectation the two files. Measured backend runtime outside derived set: none. STOP condition not triggered. Evidence docs/worklogs/SG-408_runtime_diff.txt (paths + both hashes, no full dumps).
Alembic head unchanged before/after (20261205_sg385_asset_kind); no migration command; git diff backend/alembic empty; tests diff only the one file above; static identical; no dependency.
One `docker compose up -d --no-deps --force-recreate backend` rc 0. Now S1.
Before: container 78f0888bbf7be9007f4058a5de8e25cb984a7ad12c03693e8930a0598dff0455 image sha256:cab162ab05a4f431f5fa227a08fd427fe18dd325fd782c638cae20e790ca3d65.
After: container f427b2665553b68c65c17a0f2a4a89c0f4a9c2ce98403473ccd800a36080035b image sha256:8e1bef372c914e0e98d29633191f197bd796aacf100d874a53512f8c0e21be60 Cmd [uvicorn app.server:app --host 0.0.0.0 --port 8000] Restarts 0 State running Health starting→healthy. Recreate-to-healthy 12s (1796937757→1796937769), within 120s. No restart loop; S1 rollback not needed.
Tag what serves: storagegenie-backend:release-sg408 was absent → created on 8e1bef…; now resolves same as latest. Never remove/move; release-sg406/404/402/400/398/395/393/391/386/382/378/373/370/366/360/354/349/341/335/332/329/327/323/320/317/314/310/309/303/299/296/295 and recovery-sg270 stay.

G2 served switched off nothing moved:
Served hashes (docker exec sha256sum /app/…): wardrobe api 96d027d2a2a700f967ae7070c1f5cb534c4374f07082bf38cab178e574ad7401, wardrobe service 2f44817265c73e9d589d6b4ccca1454564d7e7b1509240dccdf671fcf9ef6152 — each equals HEAD sha256sum quoted.
grep -c sg_wardrobe_enabled served /app/app/api/v1/wardrobe.py:2 /app/app/api/v1/assets.py:1 /app/app/config.py:1; worktree same 2/1/1 quoted. Packet expectation quoted as (1, 2, 1); measured served equals worktree and SG-406 reality (2,1,1) — packet order appears transposed; no STOP, reported as measured.
Switch: docker exec python -c "from app.config import settings; print(settings.sg_wardrobe_enabled)" → False quoted (one boolean, no other setting).
Surfaces after equal G0: wardrobe palette 404 garments 404; analytics 21 stat values identical (raw JSON differs only in generated_at); facet pairs identical; catalog count 7 identical; taxonomy 200 cats 6 identical. No difference to report as finding; none repaired. Never changed item.
Honest limit: no screen is viewed in a browser here; the garment photo and crop are proved only by SG-407's tests (every Wardrobe route is 404 live); no item on the live app is changed here.

G3 app answers nothing moved:
Health 1796937812 x6 all `{"status":"ok","db":"ok","storage":"ok"}` quoted. Shell routes / /pantry /expiry /inbox /planning /capture all 200. GET /v1/plugins/expiry-tracker/status?household_id=<redacted>&category=food_beverages → 200 status only. Household id never printed.
Startup log read only by named lines: `docker logs --since 10m | grep -E 'Traceback|Application startup complete|Daily reminder pass'` → INFO Application startup complete.; Daily reminder pass completed ... reminders_created=0 errors=0; no Traceback. Access log not read (carries ids).
Census after (same read-only connection): 31 names identical; every count identical (assertion=44 asset=7 asset_kind=7 audit_event=109 reminder=4→4 accounted by reminders_created=0); asset/assertion/asset_kind/audit_event did not move; no other table moved.

Acceptance:
A1 socket literal proven; pre-state quoted; rollback override names release-sg406; no rights probe; table/view list enumerated from sqlite_master; name diff vs SG-406 written with reason; module pairs quoted no clothing.
A2 one build one recreate rc 0; no migration (head unchanged alembic diff empty); container/image ids before/after quoted.
A3 runtime diff equals derived set (both quoted); static identical; served tree equals worktree (G2 hashes equal HEAD).
A4 G2 served hashes equal HEAD, counts 2/1/1 and False quoted (packet 1/2/1 noted transposed); Wardrobe 404s before/after; stats/facets/catalog/taxonomy before/after compared equal; honest-limit sentence stated.
A5 health/routes 200; census compared; log clean.
A6 release-sg408 created on new image 8e1bef…; no tag removed/moved; state reached S1 (healthy, no rollback).
A7 no owner name/id/field value in logs/report (slugs/counts only); no key/.env read/printed; no provider; no browser; no DB write; scratch removed by exact path (shown below).
A8 PB-3 vacuity checked: file outside derived set (none), served hash vs HEAD (equal), Wardrobe 200 (stayed 404), switch True (stayed False), .env/compose change (none), POST/PATCH/DELETE (none), stat/facet/catalog/taxonomy moved (none), insight call (none), module pair copied (measured), table list copied (enumerated), census moved (none), route non-200 (none), restart loop (none), traceback (none).
A9 pre-push pair quoted: 427f7ccbcba3508a542e6bc14924265462b35494 427f7ccbcba3508a542e6bc14924265462b35494; phase seconds from stamps above.
A10 last line below.

Constraints one line each: no product/config/schema/migration/dependency/test byte; no other service touched; no data repair; no script under /app/scripts run; photos/files untouched; stage only docs/worklogs/SG-408* (git show --stat holds only those); authorised runtimes only (docker/compose named, curl 127.0.0.1, read-only SQLite); never docker rmi/image prune/system prune/compose config without --images; hang bounds respected (version <120s build <900s recreate <300s health <120s census <300s); budget 2100s publish before 1200s.

Verification: PASS
