# SG-412 report — deploy rider: serve W-c3 (SG-411) switched off, prove served bytes, keep the way back

SG-412 | model opencode-go/muse-spark-1.3-contributor effort xhigh (from DISPATCH_MODEL/DISPATCH_EFFORT) | workdir /home/andrei/StorageGenie | remote origin git@github.com:Andovol/StorageGenie.git | BASE ref origin/automation resolved a4363fce6e08be59dd0b7ed2c49520a5cc6cd578 | WORK_HEAD in receipt note (a report cannot hold its own commit hash).

Contract: recorded 0.75.1. This lane denies reading the contract folder; I did not try. My own contract's version line, as I received it: I received none.
Authority: D49, D54, D72, D75; W-c plan docs/plans/2026-12-10-w-c-slicing.md; standing deploy rule; SG-411 rating 96. PB-1–PB-6 bind. Provider: none. No provider called, no key read or printed, no .env opened, no spend. DATABASE read-only only (schema head + census + module/household counts); no write, no migration, no repair.

Engine elapsed ≈119 s vs ≈300 s estimate (UNVERIFIED estimate in packet; SG-410 took 318 s by the wrapper). RUN_BUDGET_S 2100 s; published before the 1200 s bound. Phases from date +%s stamps: G0 1797006904→1797006934 = 30 s; G1 1797006934→1797007011 = 77 s (build 1797006934→1797006955 = 21 s; recreate 1797006976→1797006977, healthy confirmed by 1797006995); G2 1797007011→1797007023 = 12 s; G3 1797007023→1797007023 = 0 s.
State reached: S1 (S0 passed; one recreate, healthy within 120 s, restart count 0; rollback override written but never used; S2 never entered).

## G0 — socket first and pre-state
- Literal block run verbatim. DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-412/docker.sock; socket srw-rw---T present; docker version prints Client + Server (29.10.1, API 1.57). Scratch in output/SG-412-scratch/ only; no /tmp for any command including curl -o.
- git rev-parse HEAD origin/automation (G0, quoted): a4363fce6e08be59dd0b7ed2c49520a5cc6cd578 / a4363fce6e08be59dd0b7ed2c49520a5cc6cd578 (equal).
- /v1/health (quoted): {"status":"ok","db":"ok","storage":"ok"}.
- Pre-state (hypotheses from docs/releases/2026-12-11-sg410.md): container a772fe592acbae137c3bcea45fad46923535fc0b6763f73588a285be6d79cef0 (short a772fe59…) running 0 restarts; image sha256:fd1dc235510d08e2ae1f9a240d0bbf505be7c5ffa610a540c05f7448f57002fa (short fd1dc235…); Cmd [uvicorn app.server:app --host 0.0.0.0 --port 8000]; Status running; Health healthy — all match. docker inspect used only with --format and named fields.
- Rollback override output/SG-412-scratch/rollback.override.yml sets only services.backend.image: storagegenie-backend:release-sg410; storagegenie-backend:release-sg410 resolves to the running image id fd1dc235510d; config --images names it for backend. No rights probe on any real object.
- Derived expectations (quoted): git diff --name-only release-2026-12-11-sg410..HEAD -- backend/ ':!backend/alembic' ':!backend/tests' → (empty); frontend/src/theme/tokens.css → (empty, unchanged). Full worktree diff since release tag: docs/STATE/ratings/packets/reviews/worklogs + frontend src/api/client.ts, wardrobe CropBox/palette/WardrobeAddPage + two test files; no backend runtime file — S0 clear.
- Census: live DB opened read-only directly (wal 0 B, shm 32768 B, same shape as SG-410). Table/view list enumerated from sqlite_master (31 names: 30 tables + 1 view); name diff vs docs/worklogs/SG-410_census.txt written to docs/worklogs/SG-412_census.txt with reason per difference: (none) — no migration in SG-411, head unchanged. Module pairs quoted: NULL=3, pantry=4, no clothing pair. Household COUNT(*) quoted: 1.
- Surfaces before (household id from DB, never printed): analytics stats ids+values (21): assets.total=7, assets.active=7, assets.by_status={'ACTIVE': 7}, category.food_beverages=1, category.medicine_pharma=0, category.cosmetics_personal_care=0, category.household_chemicals=0, category.documents_other=0, category.non_perishable=0, category.uncategorized=6, expiry.expired=1, expiry.within_7_days=0, expiry.within_30_days=0, expiry.safe=0, expiry.unknown=6, waste.expired_untouched=1, adherence.suggestions.pending=0, adherence.suggestions.confirmed=0, adherence.suggestions.dismissed=0, adherence.review_tasks.open=0, adherence.review_tasks.resolved=9 (source text never read out); facets kind={'food_beverages': 4, 'meat': 1, 'medicine': 1, 'unknown': 1}, asset_type={'food_beverages': 3, 'meat': 1, 'medicine': 1, 'soup': 1, 'unknown': 1}, status={'ACTIVE': 7}; catalog items count=7; /v1/wardrobe/palette 404; /v1/wardrobe/garments 404; taxonomy total_categories=6; /wardrobe/add 200 (app shell). Never POST/PATCH/DELETE; never insights; never evidence. No item or file changed.

## G1 — one build, one recreate
- latest before (quoted): storagegenie-backend:latest fd1dc235510d. One docker compose build backend, RC=0 (backend steps CACHED, frontend-build DONE). latest after (quoted): storagegenie-backend:latest 7a1071ae9465.
- Runtime diff over whole served /app tree (old release-sg410 vs new latest, authorised no-mount no-env no-port command, sorted): 4095 vs 4095 files; ADDED ./static/assets/index-CEF1YQbO.js f3847bbc53f6998ae49af7b75593ac872d1b3e31eb8a177d4ab152fecc21d60c; REMOVED ./static/assets/index-BxQJYGyF.js a7357acb6b38db146cfbc1f91d112baaffea9fa1d8160b88458297dc591fbb39; CHANGED ./static/index.html 3a7d67408b137ec334bf2d0892d0f1f6d26424fc78b76a4c3d5d57a6361530f9 → e48c8d646488d2d67289153a0a1620893ee22c858a9644ab2963e9ac30e76918; CSS index-CJkieXGB.css unchanged (a3046c0ab2aa418094290e6549adf57e76a4cd968fbeee9d188bf31a15aca439 both); no non-static diff — equals the derived set (empty backend + static bundle/index). Full changed-path list with both hashes in docs/worklogs/SG-412_runtime_diff.txt.
- .woff2 byte-identical (quoted, with size): instrument-sans-latin-wght-normal-BbzFLZTg.woff2 2ee17598a98d8a59e4df8152d015bec9ab8e4d5672cc0ab42bef806b568e3971 size=30092; instrument-sans-latin-ext-wght-normal-B5bTHO_g.woff2 c4fcfea41f2c1cfeea9211fa43679845454a1d0e0d7e95e069c7e73c4ae302d2 size=11144.
- Served tree equals worktree: backend runtime empty matches git; static is the fresh frontend build (new bundle served by the new index.html, verified on the served container). No dependency change. No migration (backend/alembic and backend/tests diffs empty); alembic head 20261205_sg385_asset_kind before and after.
- One docker compose up -d --no-deps --force-recreate backend, RC=0. Now S1. New container 66c08c754b28fcead06b8eed2239c9b5f754f1b901e00d0ef8b5ac9b4dcf3241 (short 66c08c75…), image sha256:7a1071ae94651616855f8a325e66052e5c35e78182aa59a73d5edbfab3d97613 (short 7a1071ae…), Cmd [uvicorn app.server:app --host 0.0.0.0 --port 8000], RestartCount 0, Status running, Health healthy; StartedAt 16:36:17, first healthy log 16:36:27 → recreate-to-healthy ≈10 s (within 120 s).
- Tag: storagegenie-backend:release-sg412 created on 7a1071ae9465 (was absent); resolves to the same id; no tag removed or moved; every existing release-sg* tag and recovery-sg270 stay. Never docker rmi/image prune/system prune; never compose config without --images.

## G2 — the new page is served, switched off, nothing else moved
- Served container's own files (quoted): grep -c 'Add clothing' → 1; grep -c 'wardrobe/garments' → 1; grep -c 'Add another' → 2 (each ≥ 1); served index.html names assets/index-CEF1YQbO.js (the served bundle).
- Switch in the running app (quoted, one boolean): False.
- Hidden page (quoted): /wardrobe/add → 200; palette → 404 again after recreate; garments → 404.
- Surfaces after equal G0: all 21 stat values equal (mismatch (none); raw JSON differs only in generated_at timestamp); facet pairs identical; catalog count 7 = 7; taxonomy total_categories 6 = 6 with /v1/taxonomy 200. A difference would have been reported with both sets, not repaired — none found. Never changed an item; no garment created.
- Honest limit: no screen is viewed in a browser here; the page's fields, save and states are proved only by SG-411's (and SG-409's) tests; no garment is created — the save cannot be exercised on the live app with the switch off, and it is never turned on here; no item or file on the live app is changed.

## G3 — the app answers, nothing moved
- /v1/health six times (quoted): all {"status":"ok","db":"ok","storage":"ok"}. Routes (quoted): / 200, /pantry 200, /expiry 200, /inbox 200, /planning 200, /capture 200. GET /v1/plugins/expiry-tracker/status → 200 (status code only; household id from DB, never printed).
- Startup log read only by named lines (quoted): Application startup complete.; Daily reminder pass completed … reminders_created=0; no Traceback. Access-log household ids never enter output (W10).
- Census after (same enumerated list): every count identical to G0 (reminder 4→4, as the pass line accounts for: households_visited=1 reminders_created=0); asset, assertion, asset_kind, evidence, audit_event did not move; no other table moved.

## Acceptance
- A1 socket-first proven with the literal block; pre-state quoted; rollback override names release-sg410; no rights probe; table/view list enumerated from sqlite_master with name diff vs SG-410 written with reason; module pairs quoted, no clothing; household count quoted.
- A2 one build, one recreate, RC 0/0; no migration (head unchanged); container and image ids before/after stated.
- A3 runtime diff equals the derived set (derived empty + tokens empty, both quoted); static/ changes named; .woff2 identical; served tree equals worktree.
- A4 bundle greps, served False, /wardrobe/add 200 and palette 404 quoted; stat ids+values, facet pairs, catalog count, taxonomy count before/after compared; honest-limit sentence stated.
- A5 health and routes 200; census compared; startup log clean.
- A6 release-sg412 on 7a1071ae9465 (image tag, not a git branch — no branch created or moved); no tag removed or moved; state S1 named (S1 without rollback; S2 never entered).
- A7 no owner name/id/field value in any log or report (kind slugs and counts only); no key or .env read or printed; no provider; no browser; no DB write; scratch removed by exact path output/SG-412-scratch (removal shown in shell history; output/ itself and output/dispatch untouched).
- A8 PB-3 vacuity — I checked and none occurred: no backend file outside the derived set; no .woff2 changed; bundle carries the page; no Wardrobe route answered 200; switch reads False; no .env/compose change; no POST/PATCH/DELETE; no stat/facet/catalog/taxonomy move; no insight call; module/household counts measured read-only (not copied); table/view list enumerated from sqlite_master (not copied); no census count moved; every route 200; no restart loop; no traceback.
- A9 G0 git rev-parse HEAD origin/automation pair quoted above; receipt note carries the Work-HEAD; phase seconds from exact stamps above.
- A10 below.

## Constraints (one line each)
- Product bytes: none changed by this slice (frontend SG-411 work served as-is, switch off).
- Written in git: docs/worklogs/SG-412* only (census, runtime diff, report).
- Scratch: output/SG-412-scratch/ only, removed by exact path; output/ itself and output/dispatch untouched; no /tmp used.
- Image tag: one release-sg412 tag created; no tag removed or moved.
- Services: backend container recreated once (twice only via S1 rollback — not needed); no other service touched.
- Reads: authorised docker/compose/curl/grep/SQLite-read-only/date/git commands only; no docker rmi/prune; no compose config without --images.
- Stops: any backend runtime file outside the derived set would have stopped in S0 — none found; denial would have stopped — none occurred.

Next steps: W-c4 per the W-c plan; I107 (radio groups lack arrow keys) rides with it; D75 timing approval already sought; the switch stays off until the Architect's end-to-end walk on mock clothes passes and D74's I104 fix + drill land.

Verification: PASS
