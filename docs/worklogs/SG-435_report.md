SG-435 | model=opencode-go/muse-ember-1.1 (DISPATCH_MODEL) | effort=xhigh (DISPATCH_EFFORT) | workdir=/home/andrei/StorageGenie | remote=git@github.com:Andovol/StorageGenie.git | BASE_REF=origin/automation resolved=fa662386fafa7d2d575a164794753ea115592084 | WORK_HEAD=8a86f51e9ffb8924a11848034e093b4d681e232b
Contract version line as received: none received
Authority: D49, D54, D82; standing deploy rule; SG-434 rating in docs/ratings.md; G0a corrects I133/I134 of docs/worklogs/SG-434_audit.md
State reached: S1 (new container healthy, no rollback)
Engine time by stamps: first 1797978159 to census-after end 1797978277 = 118 s; to scratch removal 1797978287 = 128 s
Expected ≈170 s (packet estimate, UNVERIFIED); wrapper elapsed also covers dispatch setup before first stamp and report/publish after last stamp
Runtime against budget: 128 s of 2100 s; published before 1200 s bound
G0 git rev-parse pair: HEAD=fa662386fafa7d2d575a164794753ea115592084 origin/automation=fa662386fafa7d2d575a164794753ea115592084
G0 socket block run literally; docker version printed Server section (29.10.1); DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-435/docker.sock
G0 health before: {"status":"ok","db":"ok","storage":"ok"}
G0 pre-state container=53462529e8b4 image=2dfb3cb924ae restart_count=0 head=20261205_sg385_asset_kind (matches SG-433 hypotheses)
G0 storagegenie-backend:release-sg433 resolves to 2dfb3cb924ae7f5baea0965997ddc3fa4c8bd4f8ca80ab8010c06f7a80
G0 rollback override output/SG-435-scratch/rollback.override.yml names storagegenie-backend:release-sg433; compose config --images named it for backend, rc 0
G0 derived backend runtime diff (release-2026-12-19-sg433..HEAD, excl alembic/tests): empty
G0 derived CSS diff: empty
G0 census enumerated from sqlite_master: 30 tables + 1 view = 31 names; name diff vs SG-433: none
G0 counts identical to SG-433 written counts; asset_fts_content=7 now written (SG-433 omitted it); full list in SG-435_census.txt
G0 module pairs: None=3, pantry=4; no clothing pair
G0 household COUNT(*)=1
G0 surfaces before: analytics 200 / 21 stats; facets kind/asset_type/status as in census file; assets count=7; taxonomy 200 count=6; wardrobe palette/garments/garments-x 404 each
G0a product diff WardrobeViewerPage.tsx: pressed toggle gets backgroundColor hsl(var(--tile)), border 1px solid hsl(var(--link)), boxShadow inset 0 0 0 1px hsl(var(--link)); unpressed unchanged
G0a product diff WardrobeViewerPage.tsx header: "Show whole photo" corrected to "Show original photo shows the whole picture instead" (one line)
G0a product diff WardrobeSection.tsx PANEL_STYLE: + scrollbarColor "hsl(var(--ink-muted)) transparent" only
G0a FAIL before: V14 expected '' to contain 'var(--tile)'; P16 expected '' to contain 'var(--ink-muted)'; Tests 2 failed | 32 passed (34)
G0a PASS after: Test Files 11 passed (11); Tests 131 passed (131) for sg434 sg432 sg430 sg426 sg422 sg416 sg414
G0a eslint on four files: rc 0, no output
G0a commit: 8a86f51e9ffb8924a11848034e093b4d681e232b (four files only, 42 insertions, 2 deletions)
G1 latest before build: sha256:2dfb3cb924ae7f5baea0965997ddc3fa4c8bd4f8ca80ab8010c06f7a8086d7c9
G1 one docker compose build backend rc 0
G1 latest after build: sha256:d90fb21ca8e41ca953485ec8d146d71fe76bf7c1d79691d8b4975ee1551a0677
G1 derived set (packet expectation labelled UNVERIFIED): backend empty; one JS bundle + index.html; CSS and fonts byte-identical; no dependency; no migration
G1 measured runtime diff equals derived set: static/assets/index-D6CPwsnt.js (446931 bytes) replaced by index-Q5Qnrnff.js (448560 bytes); static/index.html (944 bytes) changed; see SG-435_runtime-diff.txt with both sha256 per path
G1 unchanged measured: all backend files, index-CzyKQYVA.css, both Instrument Sans .woff2 byte-identical
G1 worktree vs new image backend files: 0 mismatches (40 local venv/cache files absent in image per dockerignore)
G1 alembic head unchanged 20261205_sg385_asset_kind before and after; no migration command run
G1 one recreate docker compose up -d --no-deps --force-recreate backend rc 0 at stamp 1797978259; healthy by stamp 1797978266
G1 recreate-to-healthy measured seconds: 7
G1 new container=bcd70398a2be image=d90fb21ca8e4 restart_count=0 Cmd=[uvicorn app.server:app --host 0.0.0.0 --port 8000] health=healthy
G1 tag storagegenie-backend:release-sg435 created on d90fb21ca8e4 (was absent); release-sg433 and recovery-sg270 intact; no tag removed or moved
G2 served bundle greps: 'Show original photo'=1, 'scrollbarColor'=1
G2 control previous image/running container before recreate: 'Show original photo'=0, 'scrollbarColor'=0
G2 earlier work still present: 'data-chosen-outline'=1, 'garments shown'=1, 'This item changed elsewhere'=1
G2 served index.html names assets/index-Q5Qnrnff.js
G2 switch in running app: settings.sg_wardrobe_enabled = False
G2 hidden pages /wardrobe, /wardrobe/add, /wardrobe/x, /wardrobe/x/edit: 200 each; palette after recreate 404
G2 surfaces after: three Wardrobe GETs 404; analytics stats, facet pairs, assets count 7, taxonomy count 6 all equal G0
G2 honest limit: no screen viewed in a browser here; page was measured by the Architect on mock clothes (SG-434_audit.md), not in the live app; no garment exists or is created on the live app, and the switch is never turned on here
G3 health six times: {"status":"ok","db":"ok","storage":"ok"} x6 quoted in engine log
G3 shell routes /, /pantry, /expiry, /inbox, /planning, /capture: 200 each
G3 GET /v1/plugins/expiry-tracker/status?household_id=<id>&category=food_beverages: 200 (id never printed)
G3 startup log named lines only: Application startup complete; Daily reminder pass completed households_visited=1 reminders_created=0 errors=0; no Traceback line
G3 census after equals G0 for all 31 names; asset/assertion/asset_kind/evidence/audit_event unchanged; reminder=4 unchanged (daily pass created 0)
Phase seconds: G0 18 (1797978159->1797978177); G0a FAIL run 4 (1797978188->1797978192); G0a PASS+eslint 9 (1797978197->1797978206); G1 build+hash 29 (1797978225->1797978254); recreate 7 (1797978259->1797978266); G2 2 (1797978271->1797978273); G3 census/surfaces 1 (1797978276->1797978277)
Constraint: database read-only only (byte-copy census, mode=ro); no write, migration or data repair
Constraint: provider none; no key read/printed; no .env opened; no spend
Constraint: no POST/PATCH/DELETE sent; no rights probe on any real object; no live item changed
Constraint: no docker compose config without --images; no docker rmi/prune; no script under /app/scripts run
Constraint: scratch removed by exact path rm -rf output/SG-435-scratch rc 0 (ls confirms absent); stray frontend/output/SG-435-scratch from TMPDIR also removed by exact path rc 0
Constraint: no owner name/id/field value in report or evidence (kind slugs and counts only); household id never printed
PB-3 vacuity checked: backend file outside derived set (none, measured); CSS/font changed (none, hashes equal); bundle without change (greps 1 with 0 control); Wardrobe API 200 (all 404); switch True (False quoted); .env/compose change (none); POST/PATCH/DELETE (none); surface moved (none); count copied not measured (all measured by script); census count moved (none); route not 200 (all 200); restart loop (restart_count 0); traceback (none in named lines)
Evidence: docs/worklogs/SG-435_census.txt, SG-435_runtime-diff.txt, SG-435_test-build-summary.txt beside this report
Verification: PASS