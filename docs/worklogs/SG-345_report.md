# SG-345 report — stage C shelf trial on mock products

SG-345 | model and effort: not visible in the process arguments, so they are stated as not visible and nothing is inferred | working directory `/home/andrei/StorageGenie` | remote `git@github.com:Andovol/StorageGenie` | BASE ref `origin/automation` resolved to `2c1d6b322959d1421b697d56e546535fdfa58741` | WORK-HEAD `HEAD == BASE before the report commit (2c1d6b32); the report commit hash is in the publish output below`.

## Time (from `date +%s` stamps)

- Session start 1795797428. Stop-rule point (1100 s) = 1795798528. Scratch removed 1795798249; report written after. The 1100 s rule never triggered. REMAINING: none for the walk; see UNCLEAR.
- G0 preflight 1795797428 (verbatim block; `DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-345/docker.sock` echoed; socket dir listed with `docker.sock`; health `curl http://127.0.0.1:8003/v1/health` = 200); then `date +%s`.
- G1 migrate 1795797517–18 (rc 0, `sg345.db` 396K, head `20261102_sg279_candidate_state`); backend start 1795797591–94 (PID 2682217, 200 quoted); build 1795797597–600 (rc 0, 2.93 s, `index-D3S3eXv1.js` 387.48 kB); bundle check 1795797605 (9 / 0); frontend start 1795797609–12 (PID 2682938, 200 quoted); seed 1795797684–85 (rc 0, 16 live, `provider_call` 0).
- Pre-walk re-probe 1795797694 (18345 = 200, 14345 = 200 quoted); Chrome 1795797698–700 (PID 2687335, `/json/list` 200 quoted).
- G2 drive1 1795797824–886 (rc 0 until C6 editIdx SyntaxError from a `//` comment inside the evaluate string; 4 shots 01–04 kept); resume 1795797983–8111 (rc 0, RESUME_DONE, shots 01–10 all present). Proofs inspected via `drive-results.json` + all 10 PNGs opened (Read tool) before findings; INDEX written 1795798208.
- End health 1795798218 (live `8003` = 200, scratch 18345 = 200, 14345 = 200 quoted); PID-stop 1795798234 (scratch 000/000 after kill, live 200 still); scratch removed 1795798249 by exact path `output/SG-345-scratch/`.
- Elapsed ≈ 821 s (7428→8249). No optional goal.

## How the servers were started and the photos made

- Preflight exactly as the packet with `DOCKER_CONFIG`/`DOCKER_HOST` under scratch, `PATH` with the backend venv, `TMPDIR` pointed at scratch, `PYTEST_ADDOPTS` pointed at scratch, `echo`, `ls -l` of the socket dir, `curl` health, then `date +%s`. A denial on the contract folder was never probed (lane denies reading it; do not try).
- DB: `DATABASE_URL=sqlite:////home/andrei/StorageGenie/output/SG-345-scratch/sg345.db`, `STORAGE_ROOT` under scratch, `alembic upgrade head` from `backend/` (rc 0, head `20261102_sg279_candidate_state`, same head SG-333/SG-340 proved).
- Seed `output/SG-345-scratch/seed.py` (scratch, removed): no `/v1/imports` path at all — `POST /v1/households`, `POST /v1/evidence` (multipart PNG), `POST /v1/assets` (`display_name`, `asset_type: food_beverages`, `quantity`/`unit` where shelf says, `evidence_ids` where photo), `POST /v1/plugins/expiry-tracker/assets/{id}/classification {"category":"food"}`, `POST …/expiry {"expiry_date":…}` via httpx from the backend venv (no install). PNGs made with the backend venv's Pillow (12.3.0, 256×256, two-tone + one shape: bottle/carton/box/jar/sack/tin/ellipse; 786–1407B seed + 792B `oats.png` for C1). They remain stand-ins; they prove loaded vs placeholder tiles, not real photography. Nothing in `backend/` was changed.
- No provider network: the seed never calls the import/run path; backend ran with `SG_PROVIDER_ID=fake OPENCODE_API_KEY= JINA_API_KEY= OPENROUTER_API_KEY= SG_CONSENT=false`, `cwd=backend` (root `.env` not read); `provider_call` table count is 0 after seeding (sqlite check quoted in seed log); backend log shows only household/asset/evidence/classification/expiry/gone routes.
- Backend: `DATABASE_URL`, `STORAGE_ROOT`, `CORS_ORIGINS=http://127.0.0.1:14345`, fake-provider envs, `cwd=backend`, `nohup ./venv/bin/uvicorn app.server:app --host 127.0.0.1 --port 18345 > scratch/logs/backend.log 2>&1 &` (PID 2682217, 200 quoted). First attempt from repo root failed (`ModuleNotFoundError: No module named 'app'` in `backend.log`) and was restarted once the same way from `backend/` — stated, not hidden.
- Frontend: `VITE_API_BASE=http://127.0.0.1:18345`, `NPM_CONFIG_CACHE` under scratch, `node node_modules/vite/bin/vite.js build --outDir scratch/build` from `frontend/` (rc 0), then `nohup node …/vite.js preview --host 127.0.0.1 --port 14345 --strictPort --outDir scratch/build > scratch/logs/frontend.log 2>&1 &` (PID 2682938, 200 quoted; pre-walk re-probe 200/200 quoted).
- Bundle check on `build/assets/index-D3S3eXv1.js`: `grep -o 127.0.0.1:18345 | wc -l` = 9 (> 0); `grep -o 8003 | wc -l` = 0 (else STOP, did not stop).
- Driver: one headless Chrome (`/usr/bin/google-chrome --headless=new --no-sandbox`, `--remote-debugging-port 18346`, `--user-data-dir` under scratch, `HOME`/`TMPDIR` under scratch, `PID 2687335`, `/json/list` 200), new targets via `/json/new`, one DevTools WS session per script, built-in `WebSocket` only. Theme via `localStorage["sg-theme"]="light"` + reload, `household_id` the same way (SG-333 method); per-row defaults (no click; wide 5 / narrow 3 defaults). Full-page screenshots (`captureBeyondViewport:true`, full-content clip) into `docs/worklogs/SG-345_shots/`. Every action via UI clicks/typed values with the native value setter plus `input` and `change` events (PB-1–PB-6 binding); API only to read back. Oats photo via CDP `DOM.setFileInputFiles` with `output/SG-345-scratch/oats.png`.

## shelf.json (ground truth, copied before scratch removal)

Run date 2026-11-27. Dates computed from it via `date -d`: +6 months 2027-05-27; +5 days 2026-12-02; yesterday 2026-11-26; +3 weeks 2026-12-18; +1 year 2027-11-27; +8 months 2027-07-27; +4 days 2026-12-01; +2 months 2027-01-27 (Honey target); +5 months 2027-04-27; +3 months 2027-02-27; +10 months 2027-09-27 (Rice second pack target); +11 months 2027-10-27; +1 week 2026-12-04; +4 months 2027-03-27 (C6 Olive edit target).

```json
{
  "run_date": "2026-11-27",
  "note": "Mock shelf ground truth. Dates are ISO YYYY-MM-DD computed from run date 2026-11-27.",
  "items": [
    {"name": "Olive Oil", "packs": [{"date": "2027-05-27", "amount": null, "unit": null, "photo": true}, {"date": "2026-12-02", "amount": null, "unit": null, "photo": false}]},
    {"name": "Chopped Tomatoes", "packs": [{"date": "2026-11-26", "amount": null, "unit": null, "photo": true}, {"date": "2026-12-18", "amount": null, "unit": null, "photo": false}, {"date": null, "amount": null, "unit": null, "photo": false}]},
    {"name": "Rice", "packs": [{"date": "2027-11-27", "amount": 1, "unit": "kg", "photo": false}]},
    {"name": "Pasta", "packs": [{"date": "2027-07-27", "amount": null, "unit": null, "photo": false}, {"date": "2027-07-27", "amount": null, "unit": null, "photo": false}]},
    {"name": "Milk", "packs": [{"date": "2026-12-01", "amount": null, "unit": null, "photo": true}]},
    {"name": "Black Beans", "packs": [{"date": "2027-01-27", "amount": null, "unit": null, "photo": false}]},
    {"name": "Flour", "packs": [{"date": "2027-04-27", "amount": null, "unit": null, "photo": true}]},
    {"name": "Vinegar", "packs": [{"date": "2027-09-27", "amount": null, "unit": null, "photo": false}]},
    {"name": "Tea", "packs": [{"date": "2027-02-27", "amount": null, "unit": null, "photo": true}]},
    {"name": "Salt", "packs": [{"date": null, "amount": null, "unit": null, "photo": false}]},
    {"name": "Sugar", "packs": [{"date": "2027-10-27", "amount": null, "unit": null, "photo": true}]},
    {"name": "Coffee", "packs": [{"date": "2026-12-04", "amount": null, "unit": null, "photo": false}]}
  ]
}
```

12 names, 16 packs (2+3+1+2+8). Seed result: 16 live, `provider_call` 0, household `01a21de2-1175-7810-b1d4-7f69718485b0` (in `household_id.txt`, scratch).

## C1 — Add Honey (no photo, date in 2 months) and Oats (photo, no date)

- Honey: what I did (labels clicked): header shows `Add item` but it opens the `Import assets` dialog (photo-required, `Process 0 Items` disabled with no staged file — proved by `AssetImportModal.tsx:345-372`), so for a photo-less item I used the `Capture` route `Add an item` form directly: filled `Display name (optional)` = `Honey` (native setter + input/change, `filled:Honey` quoted), left `Kind of item` = `not chosen yet`, `Quantity`/`Unit`/`Condition` blank, `Choose files`/`Take a photo` untouched; screens passed = 1 (`/capture` form) + item page `Edit` for the date = 2 screens; fields passed = 7 (`Display name`, `Kind`, `Quantity`, `Unit`, `Condition`, `Choose files`, `Take a photo`) + date editor (`Date`, `Date type`, `Save date`) = 10 fields. What the screen showed (quoted from DOM): after `Add to catalog` → item page `Honey / 1 pack / No date / Edit / Used up / added 27 Nov / Manual expiry entry / Needs a date / Asset must be classified before manual expiry entry` (drive1 log `honey after date`). Save date click returned `clicked:Save date` but the date did NOT save: packs stayed `["No date"]`. API read-back: `GET /v1/assets/{honeyId}` → `display_name Honey, status ACTIVE`, assertions contain no `expiry_date` (only classification-missing path); `GET /v1/assets?q=Honey` later returns 0 live after C8 Used up (gone). Match vs `shelf.json` as updated by the step: FAILED for the date part — Honey exists once in the catalog (`No date yet`, `Uncategorized`, no photo — matches the no-photo part) but the in-2-months date (2027-01-27) is missing because the save was rejected. This is finding T6 (flow broken), reported failed with evidence, not smoothed.
- Oats: filled `Display name` = `Oats` (`filled:Oats` quoted), uploaded `oats.png` via `DOM.setFileInputFiles` (log `setFileInputFiles: {}` + preview text `oats.png — 0.8 KB SHA 6055b087…remove` quoted), then `Add to catalog` (`clicked:Add to catalog` quoted) → id `01a21de4-8c53-7f70-8f41-6eed10858542`. Screen (quoted): `Oats / 1 pack / No date / Edit / Used up / added 27 Nov / Add another pack / History (2 changes)`. API: `display_name Oats, status ACTIVE, evidence 1, assertions exp []` (no expiry, no classification — quoted). Match: appears once in catalog (`No date yet`, `Uncategorized`, photo tile loaded — 03 probe `Oats packs '' No date yet Uncategorized img true`); no second Oats card; API shows one asset under the name. PASS for Oats (the no-date part is exactly what was asked).
- Shot 01 (`01-add-form-filled.png`) shows the `/capture` form with `Honey` typed, `Kind not chosen yet`, empty Quantity/Unit/Condition, `Choose files`/`Take a photo`, `Add to catalog` — the filled-before-saving proof.

## C2 — Second Rice pack via Add another pack

- What I did: opened Rice item page (`Rice / Food & beverages · 1 pack / Use by 27 Nov 2027 / 1 kg`), clicked `Add another pack` (`clicked:Add another pack` quoted) → new `No date` row with the editor open; filled `input[type=date]` = `2027-09-27` (`filled:2027-09-27` quoted), clicked `Save date` (`clicked:Save date` quoted). Screen after (quoted): `Rice / Food & beverages · 2 packs / Use by 27 Sep 2027 / Use by 27 Nov 2027 / 1 kg · added 27 Nov`, packs `["Use by 27 Sep 2027","Use by 27 Nov 2027"]`, muted `Food & beverages · 2 packs`. API: `GET /v1/assets?q=Rice` → 2 assets (`01a21de4-a8ea…` Sep 2027 + `01a21de2-129f…` Nov 2027, both ACTIVE, both with `expiry_date` accepted). Match: one `Rice` card with `2 packs` (03 probe `Rice packs 2 packs Use by 27 Sep 2027`; 02 shot shows both rows); no second Rice card (catalog has exactly one `Rice` entry in 03/07 probes); API shows two packs under one name. PASS. Shot 02 proves the item page after.

## C3 — Oats (no date) vs typed date

- Oats item page packs: `["No date"]`, no `[data-testid="expiry-state"]` (null quoted); body shows `Oats / 1 pack / No date / Edit / Used up / added 27 Nov / Add another pack`. Honey item page packs: `["No date"]` (date save failed, T6), same `No date` wording. A typed-date pack for comparison: Rice Sep 2027 row `Use by 27 Sep 2027` + editor `Date confirmed` (C2 log `Date confirmed` quoted after save). Quote: a typed date reads `Use by 27 Sep 2027` (catalog `Use by 27 Sep 2027`, narrow `27 Sep 2027`); none reads `No date` wide / `No date` narrow (catalog `No date yet` wide, `No date` narrow — `ProductCard.tsx:57-58`). A person CAN tell a typed date from none (different words + wash). Confirmed vs guessed: the item-page editor distinguishes `Date confirmed` (Rice after save) from `Needs a date` (Honey before save, quoted) — but the catalog does not: Oats (never classified, `exp []`) and Salt (classified `food`, no date) both read `No date yet` wide / `No date` narrow (03 probe). So from the catalog a person cannot tell whether `No date` means “classified, can add a date” or “unclassified, Save is blocked (T6)”. This is T2 confirmed; see Findings.

## C4 — Catalog

- Per card (name · N packs · date line · photo or not — 03 probe, 1280 light, quoted): `Chopped Tomatoes 3 packs Past its date · 26 Nov photo true`; `Milk (1) Use by 1 Dec · 4 days true`; `Olive Oil 2 packs Use by 2 Dec · 5 days true`; `Coffee Use by 4 Dec · 7 days false`; `Black Beans Use by 27 Jan 2027 false`; `Tea Use by 27 Feb 2027 true`; `Flour Use by 27 Apr 2027 true`; `Pasta 2 packs Use by 27 Jul 2027 false`; `Rice 2 packs Use by 27 Sep 2027 false`; `Vinegar Use by 27 Sep 2027 false`; `Sugar Use by 27 Oct 2027 true`; `Honey No date yet Uncategorized false`; `Oats No date yet Uncategorized true`; `Salt No date yet Food & beverages false`. Title: `19 things` (03 image + probe `Your things` titleRect x=24). 19 = 16 shelf packs + Honey + Oats + Rice-new (19 live at C4 time; no gone yet) — the title counts packs while the grid shows one card per name (14 cards). I37 confirmed.
- 390 (04 probe quoted): same 14 cards with narrow dates (`Past · 26 Nov`, `1 Dec`, `2 Dec`, `4 Dec`, `27 Jan 2027`…, `No date` for Honey/Oats/Salt); `Chopped Tomat…` truncated in the image (T10). Title `19 things`. Shots 03 (1280) + 04 (390) prove both widths; scroll 1265/1265 and 375/375 (no sideways scroll quoted).

## C5 — Reconcile (shelf vs catalog vs API, at C4 time)

| thing | packs on shelf (updated: +Honey +Oats +Rice-new) | what the card says | what the API says | match |
|---|---|---|---|---|
| Olive Oil | 2 (2027-05-27 photo; 2026-12-02) | `2 packs`, `Use by 2 Dec · 5 days`, photo | 2 ACTIVE, exps 2027-05-27 + 2026-12-02 | yes |
| Chopped Tomatoes | 3 (2026-11-26 photo; 2026-12-18; none) | `3 packs`, `Past its date · 26 Nov`, photo | 3 ACTIVE | yes |
| Rice | 2 (2027-11-27 1 kg; 2027-09-27 new) | `2 packs`, `Use by 27 Sep 2027`, no photo | 2 ACTIVE | yes |
| Pasta | 2 (both 2027-07-27) | `2 packs`, `Use by 27 Jul 2027`, no photo | 2 ACTIVE | yes |
| Milk | 1 (2026-12-01 photo) | `Use by 1 Dec · 4 days`, photo | 1 ACTIVE | yes |
| Black Beans | 1 (2027-01-27) | `Use by 27 Jan 2027`, no photo | 1 ACTIVE | yes |
| Flour | 1 (2027-04-27 photo) | `Use by 27 Apr 2027`, photo | 1 ACTIVE | yes |
| Vinegar | 1 (2027-09-27) | `Use by 27 Sep 2027`, no photo | 1 ACTIVE | yes |
| Tea | 1 (2027-02-27 photo) | `Use by 27 Feb 2027`, photo | 1 ACTIVE | yes |
| Salt | 1 (none) | `No date yet`, no photo | 1 ACTIVE | yes |
| Sugar | 1 (2027-10-27 photo) | `Use by 27 Oct 2027`, photo | 1 ACTIVE | yes |
| Coffee | 1 (2026-12-04) | `Use by 4 Dec · 7 days`, no photo | 1 ACTIVE | yes |
| Honey (C1) | 1 (2027-01-27 intended, NO photo) | `No date yet`, `Uncategorized`, no photo | 1 ACTIVE, NO expiry (T6) | NO — date missing |
| Oats (C1) | 1 (none, photo) | `No date yet`, `Uncategorized`, photo true | 1 ACTIVE, exp [] | yes (as asked: no date) |

Every shelf thing named; no missing/doubled/misnamed thing except Honey's date (T6). Catalog title 19 = API live 19. PASS except T6.

## C6 — Olive Oil in-5-days pack: Edit date + amount

- What I did: Olive item page showed `Use by 2 Dec 2026` + `Use by 27 May 2027` (quoted `olive before`). Clicked `Edit` on the Dec row (`clicked-edit:pack-row-01a21de2-1225…` quoted, eidx 0). Shot 05 shows the `Manual expiry entry` panel open (`Date 12/02/2026`, `Date type Expiry date`, `Save date`, `Clear expiry date`, `−1 No count yet +1`, `Quantity/Unit`, `Save amount` — image + probe). Filled `Date` = `2027-03-27` (`filled:2027-03-27`), `Quantity` = `500`, `Unit` = `ml` (`qty500,ml` quoted), clicked `Save date` then `Save amount` (both `clicked` quoted). Number of fields/clicks: opened 1 `Edit` → 4 inputs (`Date`, `Date type` left default, `Quantity`, `Unit`) → 2 saves (`Save date`, `Save amount`) = 3 clicks + 3 fills.
- Screen after (quoted): `Use by 27 Mar 2027 / 500 ml · added 27 Nov / Manual expiry entry / Date confirmed` + `Use by 27 May 2027 / added 27 Nov` (other pack unchanged text). API before: Dec pack `q null u null exp 2026-12-02 accepted`; May pack `exp 2027-05-27 accepted`. API after: Dec pack `q 500.0 u ml`, old `2026-12-02 superseded`, new `2027-03-27 accepted`; May pack unchanged (`exp 2027-05-27 accepted`, q null). No other pack changed (May pack identical before/after quoted). PASS.

## C7 — Chopped Tomatoes yesterday pack Used up then Undo

- Before: rows `["Past · 26 Nov","Use by 18 Dec 2026","No date"]` (quoted); API 3 ACTIVE (quoted with exps 2026-11-26 / 2026-12-18 / needs_evidence). Clicked `Used up` on the Past row (`clicked-usedup`, uidx 0 quoted). After-used-up: rows `["Use by 18 Dec 2026","No date"]` (one row gone, quoted), notice `Chopped Tomatoes used up · Undo` (quoted), muted `Food & beverages · 2 packs` (3→2 quoted). API mid: used pack status ARCHIVED (quoted `midApi` with one non-ACTIVE), other two ACTIVE (no other pack changed quoted). Shot 06 proves the notice with `Undo`.
- `Undo`: clicked `Undo` (`clicked-undo` quoted). After-undo: rows `["Past · 26 Nov","Use by 18 Dec 2026","No date"]` (3 rows back quoted), notice null, API all 3 ACTIVE again (quoted). Is `Undo` findable without knowing it is there: NO — the notice line reads `Chopped Tomatoes used up · Undo` where `Undo` is a 13 px text-link with no button chrome, h=16 (probe `Undo h=16 bg paper/fg ink ratio 12.74` quoted), visually a plain word after a middot (image 06 shows it inline, not a button). I41 confirmed. Otherwise PASS (right pack restored, no cross-pack change).

## C8 — Ordinary use (5 actions via UI)

Updated `shelf.json` for the 4 intended actions (mistake+fix cancels): Pasta 2→1; Honey live→gone; Rice Sep pack amount →0.5 kg; Vinegar live→gone; Olive unchanged.

1. `Used up` one Pasta (item page first row `clicked-pasta-usedup`): before `["Use by 27 Jul 2027","Use by 27 Jul 2027"]`, after `["Use by 27 Jul 2027"]`, muted `Food & beverages · 1 pack` (quoted). Card/pack counts after: catalog later shows Pasta with no packs line (1 pack).
2. `Used up` Honey (item page `clicked-honey-usedup`): after rows `[]`, notice `Honey used up · Undo` (quoted). Honey leaves the catalog (07 probe has no Honey; gone list has Honey `used_up`).
3. Rice first (Sep 2027) pack amount →0.5 kg (`rice-edit`/`rice-filled 0.5 kg`/`rice-saved` quoted): after rows `["Use by 27 Sep 2027 0.5 kg · added 27 Nov","Use by 27 Nov 2027 1 kg · added 27 Nov"]` (quoted). Other Rice pack unchanged (1 kg quoted).
4. Mark Vinegar `Gone` via `More about this item` → `Use it up` → `Used up` (`more: clicked:More about this item`, `vinegar-gone` quoted; section `section[aria-label="Use it up"]` quoted). After: Vinegar gone (`gone` list has Vinegar `used_up`; 07 catalog has no Vinegar card).
5. `Used up` last Olive Oil pack by mistake (`olive-mistake` on last row quoted): mid rows `["Use by 27 Mar 2027"]`, notice `Olive Oil used up · Undo` (quoted); fix `Undo` (`olive-undo` quoted): after `["Use by 27 Mar 2027","Use by 27 May 2027"]` (both back quoted).

After each: card count went 14→13 (Honey gone) →12 (Vinegar gone; Pasta stays as 1-pack card with no packs line); pack counts Olive 2, Rice 2, Tomatoes 3, Pasta 1. Shot 07 (`07-catalog-after-C8.png`) proves: `16 things`, `Gone (3)`, `1 item is past its date and 2 run out this week. Show them`, 12 cards (Tomatoes 3, Milk, Coffee, Black Beans, Tea, Olive 2 Mar 2027, Flour, Pasta (1, no packs line), Rice 2 Sep 2027, Sugar, Oats No date Uncategorized photo, Salt No date) — image + 07 probe quoted. Gone list API: `Honey used_up, Vinegar used_up, Pasta(one) used_up` (3 quoted). PASS.

## C9 — 390: catalog + item page

- Catalog 390 probe: `scrollWidth 375 vs clientWidth 375` (equal, no sideways scroll quoted); image 04 shows 3-across grid, wrapped toolbar, truncated `Chopped Tomat…` (T10).
- Item page 390 (08 probe + image 08: stacked photo-top, `Olive Oil / Food & beverages · 2 packs / Use by 27 Mar 2027 500 ml / Use by 27 May 2027`, `Add another pack`): `scrollW 375 vs clientW 375` (quoted); pack `Edit`/`Used up` h=44 each (quoted `Edit h=44 Used up h=44` in 08); `Add another pack` h=44 (probe list). BUT every button ≥44 px FAILS: header `Add item` h=28 (probe `Add item h=28` quoted, image shows icon-only), nav `Menu` h=24–32, `History`/`More` toggles h=16, form `Save shelf life` h=32, More `Used up` h=26, `Edit name and amount` h=26, `Undo` h=16, `Enrich` h=32, `Attach evidence` h=34 (09 probe quoted). At 390 the `Add item` control's visible label is absent: probe `addLabel {aria: Add item, txt: Add item, labelRect 0,0,0,0}` (span `.sg-import-label` 0×0 quoted) + image 04 header shows only the upload icon, no `Add item` text (image proves). T5 confirmed. `scrollWidth vs clientWidth` 375=375 quoted per shot (no sideways scroll).

## C10 — History + More on Olive Oil

Opened `History (5 changes)` (`clicked:History (5 changes)` quoted) and `More about this item` (`clicked:More about this item` quoted). Section headings inside More (quoted `heads ["Shelf life","Amount left","Use it up","Evidence","Details"]` + image 09 shows all five). What a person could not act on / would not understand (quoted from bodyText/image 09): `Use it up` repeats the per-pack `Used up` (I40 first half: pack rows already have `Used up`; More adds `Used up / Thrown away / Given away` — a second way to do the same); `Evidence` shows a raw native `Choose Files No file chosen` button plus a disabled `Attach evidence` (h=34, ratio 4.80 quoted; image 09 shows the unstyled OS control — I40 second half); `Details` table uses `Kept` for State and `Live` for Status (owner words, not `ACTIVE`/`ARCHIVED` — image 09 `Status Live … Kept` quoted; forbidden scan `[]` proves no raw state); `Shelf life` select shows `Food & beverages` + `Save shelf life`; `Amount left` reads `500 ml left — change the amount with Edit above.`; `Enrich costs up to $0.05 a press`; `The date is kept when the category changes; check it still applies.` Shot 09 proves both open (History 5 entries `Added / Accepted / Date entered by you ×2 / Updated — Today, 16:41/16:46` quoted in image).

## C11 — Recount + deliberate difference

Recount table (updated shelf after C8: Pasta 1, Honey gone, Rice Sep 0.5 kg, Vinegar gone, Olive 2 (Mar 500 ml + May); Tomatoes 3, Rice 2, others 1):

| thing | shelf packs | card says | API says | match |
|---|---|---|---|---|
| Olive Oil | 2 (Mar 500 ml; May) | `2 packs Use by 27 Mar 2027` photo | 2 ACTIVE | yes |
| Chopped Tomatoes | 3 (Past; Dec 18; none) | `3 packs Past its date · 26 Nov` photo | 3 ACTIVE | yes |
| Rice | 2 (Sep 0.5 kg; Nov 1 kg) | `2 packs Use by 27 Sep 2027` | 2 ACTIVE | yes |
| Pasta | 1 (Jul 27) | `(no packs line) Use by 27 Jul 2027` | 1 ACTIVE | yes |
| Milk/Coffee/Beans/Tea/Flour/Sugar | 1 each | dated lines as C4 | 1 ACTIVE each | yes |
| Salt/Oats | 1 each none | `No date yet` | 1 ACTIVE each (Oats exp []) | yes |
| Honey/Vinegar | gone (0) | no card (Gone 3) | ARCHIVED used_up | yes |
| Title | 16 live packs | `16 things` | 16 live | yes |

Deliberate difference: shelf has 3 `Chopped Tomatoes` but I found only 2 — introduced by clicking `Used up` on the last row (`delib` quoted): mid rows `["Past · 26 Nov","Use by 18 Dec 2026"]`, notice `Chopped Tomatoes used up · Undo` (quoted). Fix through the UI: clicked `Undo` (`fixed` quoted): rows back `["Past · 26 Nov","Use by 18 Dec 2026","No date"]` (quoted). Steps: 2 (`Used up` + `Undo` on the item page). App agrees again (10 probe `muted Food & beverages · 3 packs`, packs 3 quoted; shot 10 proves the fixed item page with `Past · 26 Nov` wash + `Use by 18 Dec 2026` + `No date`). PASS.

## Shots (full proofs in `docs/worklogs/SG-345_shots/INDEX.md`)

Run date 2026-11-27; light theme unless stated; household `01a21de2-…85b0`.

| # | file | sha12 | bytes | proving DOM text |
|---|---|---|---|---|
| 01 | 01-add-form-filled.png | b4e17f9fa986 | 50261 | `Add an item / Display name (optional) / Honey / Kind of item / not chosen yet / Quantity / Unit / Condition / Choose files / Take a photo / Add to catalog` |
| 02 | 02-rice-item-after.png | 6fdbae2a0b97 | 46948 | `Rice / Food & beverages · 2 packs / Use by 27 Sep 2027 / Use by 27 Nov 2027 / 1 kg / Add another pack` |
| 03 | 03-catalog-1280.png | 5b1e651ed2c9 | 138195 | `Your things / 19 things / Gone / 1 item is past its date and 3 run out this week. Show them / Chopped Tomatoes 3 packs Past its date · 26 Nov` … 14 cards |
| 04 | 04-catalog-390.png | d99345dc9314 | 69474 | same on 390, narrow `Past · 26 Nov / 1 Dec / 2 Dec / No date`; `Chopped Tomat…` truncation visible |
| 05 | 05-edit-panel-open.png | 1261049804c1 | 73334 | `Olive Oil / Use by 2 Dec 2026 / Manual expiry entry / Date confirmed / Date 12/02/2026 / Save date / Clear expiry date / Save amount` |
| 06 | 06-notice-undo.png | 158318d5d2dd | 55131 | `Chopped Tomatoes / Food & beverages · 2 packs / Use by 18 Dec 2026 / No date / Chopped Tomatoes used up · Undo` |
| 07 | 07-catalog-after-C8.png | 7bb8872b0886 | 131735 | `Your things / 16 things / Gone (3) / 1 item is past its date and 2 run out this week / Olive Oil 2 packs Use by 27 Mar 2027` … 12 cards |
| 08 | 08-item-390.png | 2c1d7026f7b6 | 42309 | `Olive Oil / Food & beverages · 2 packs / Use by 27 Mar 2027 500 ml / Use by 27 May 2027 / Add another pack` at 390 |
| 09 | 09-both-open.png | 63f3cab66c11 | 126330 | `History (5 changes) Added/Accepted/Date entered by you ×2/Updated / More about this item / Shelf life / Amount left / Use it up / Evidence / Details / Status Live Kept` |
| 10 | 10-fixed-item.png | d626393e6a7f | 61417 | `Chopped Tomatoes / Food & beverages · 3 packs / Past · 26 Nov / Use by 18 Dec 2026 / No date` |

Per-shot INDEX holds: sha (12) + size; on-screen proving text; smallest computed `font-size` 13 px on all ten with under-13 `[]`; every visible button label/height/bg/color/contrast (minima: 01 min 24; 02/05/06 pack buttons 44, Undo 16 ratio 12.74; 09 `Attach evidence` h=34 ratio 4.80 weakest but ≥4.5; Add item h=28 ratio 12.74 everywhere); forbidden `hits []` + ISO `isoHits []` on all ten (quote: `document.body.innerText` checks; native `12/02/2026` in 05 is an `<input value>`, not body text); distinct-hash `10/10` (`b4e17f9fa986, 6fdbae2a0b97, 5b1e651ed2c9, d99345dc9314, 1261049804c1, 158318d5d2dd, 7bb8872b0886, 2c1d7026f7b6, 63f3cab66c11, d626393e6a7f` — no two share); layout claims quote `getBoundingClientRect()` + image (title x=24 = grid x=24 = first card x=24 on 03; each `chipR ≤ cardR` per card list; pack rows with rects; 390 `scrollW=clientW`; 04 `labelRect 0,0,0,0` + image icon-only). No claim describes what its image does not show — every defect visible in an image is named below.

## Findings, numbered from T6

| T | step | what happened | what a person would expect | evidence (shot, DOM quote, API read) | kind |
|---|---|---|---|---|---|
| T6 | C1 Honey date | After `Save date` (2027-01-27) the page kept `No date` and showed `Asset must be classified before manual expiry entry`; the date never saved. | `Add item` with a date should either classify the new item (e.g. Food) or let the date save; at least the form should say a shelf life is needed BEFORE typing a date. | 01 form has no shelf-life/date field; drive1 `honey after date packs ["No date"]` + `Manual expiry entry / Needs a date / Asset must be classified…`; API Honey has no `expiry_date`; Oats `exp []` | flow broken |
| T7 | C1 Add entry | Header `Add item` opens `Import assets` (photo-required, `Process 0 Items` disabled empty) — a photo-less `Honey` cannot be made there; the working path is the separate `Capture / Add an item` form. | One `Add item` should make both (or say which items need a photo). | `AppHeader.tsx:83-104` (`aria-label Add item` → `setImportOpen(true)`); `AssetImportModal.tsx:345` disabled empty; 01 shot is `/capture`, not the import dialog | confusing |
| T8 | C1 kinds | `AssetForm` `Kind of item` offers only `not chosen yet/equipment/product/component/consumable/container/document/collection` — no `Food & beverages`. Honey/Oats stay `Uncategorized` while all seeded food is `Food & beverages`. | The manual add should offer the same kinds the catalog shows (or classify automatically). | 01 image `Kind of item / not chosen yet`; 03 probe `Honey Uncategorized / Oats Uncategorized` vs `Salt Food & beverages`; `AssetForm.tsx:174-183` options | confusing |
| T9 | C4/C9 390 name | At 390 `Chopped Tomatoes` clips to `Chopped Tomat…`. | Names should wrap, not truncate, at 390. | 04 image `Chopped Tomat…`; 04 probe card `Chopped Tomat…` path (image authority) | looks wrong |
| T10 | C9 buttons | At 390 many controls are under 44 px: header `Add item` h=28, `Undo` h=16, `Save shelf life` h=32, More `Used up` h=26, `Edit name and amount` h=26, `Enrich` h=32, `Attach evidence` h=34, nav/menu 16–32. Only pack `Edit`/`Used up`/`Add another pack` are 44. | Every button ≥44 px at 390 (packet C9). | probes: 06 `Undo h=16`; 08/09 `Add item h=28`; 09 `Save shelf life h=32 / Used up h=26 / Edit name h=26 / Attach h=34`; images 04/08/09 show small chrome | looks wrong |
| T11 | C10 Evidence | `More → Evidence` shows the raw OS control `Choose Files No file chosen` plus a disabled `Attach evidence` (h=34, ratio 4.80). | One styled attach control with an enabled state a person can act on. | 09 image `Choose Files No file chosen / Attach evidence` (disabled grey); 09 probe `Attach evidence h=34 ratio 4.8` | confusing |
| T12 | C10 Use it up repeat | `More → Use it up` repeats the per-pack `Used up` with two extra reasons (`Used up / Thrown away / Given away`) on the opened item only — while each pack row already has its own `Used up`. | One obvious place to use things up (per pack), not two. | 09 image `Use it up / Used up / Thrown away / Given away` + pack rows `Edit / Used up` above; DOM `section[aria-label="Use it up"]` quoted | confusing |
| T13 | C3/C10 dates | Native date input shows US `12/02/2026` (05 image) while rows/catalog speak owner words (`Use by 2 Dec 2026`, `Past · 26 Nov`). The input locale is the browser's, not the app's words. | The editor should show the date the same way the row does. | 05 image `12/02/2026` vs row `Use by 2 Dec 2026`; ISO scan `[]` holds only because the input value is not bodyText (quoted) | looks wrong |

Known items (confirm or deny, never re-discover as new):

- I37 title counts packs while grid shows one card per name: `confirmed` — 03 `19 things` vs 14 cards; 07 `16 things` vs 12 cards (probes + images quoted).
- I38 tiles ≈350 px at 1920: `not seen` — no 1920 shot in this slice (1280/390 only); 1280 tiles are airy but no 1920 claim is made.
- I39 a pack's `Edit` is the old `Manual expiry entry` form: `confirmed` — 05 image/probe `Manual expiry entry / Date confirmed / Save date / Clear expiry date` (quoted).
- I40 `More about this item` repeats `Use it up` and shows a raw `Choose Files`: `confirmed` — 09 `Use it up / Used up / Thrown away / Given away` + `Choose Files No file chosen` (image + probe quoted).
- I41 `Undo` does not look like a control: `confirmed` — 06 `Chopped Tomatoes used up · Undo`, `Undo h=16` text-link, no button chrome (probe + image quoted).
- I42 `Food & beverages` under every card: `different: Honey and Oats read Uncategorized` — 03 probe `Honey Uncategorized / Oats Uncategorized` vs 12× `Food & beverages` (quoted); seeded singles are food, manual adds are not (T8).
- T2 `No date` may hide whether a date was confirmed: `confirmed` — catalog `No date yet` is identical for Oats (unclassified, `exp []`, Save blocked per T6) and Salt (classified food, no date); item pages differ (`Needs a date` + classification error vs `Date confirmed` after save) but the catalog does not.
- T5 phone `Add item` has no label: `confirmed` — 04 image icon-only + C9 probe `labelRect 0,0,0,0`, `Add item h=28` (quoted); 03 shows the `Add item` text at 1280.

Open-PNG re-check (every defect visible in an image is named): 01 plain capture form (no shelf-life/date hint — T6/T7/T8); 02 no photo tile (cube) on a food item; 03 `19 things` vs cards + `Uncategorized` Honey/Oats + attention `1 past and 3 this week`; 04 truncation + icon-only Add + narrow dates; 05 US date + small Save/Clear + `−1/+1`; 06 inline Undo; 07 `16 things / Gone (3)` + Oats photo tile vs Salt cube, both `No date yet`; 08 stacked 390 with small header chrome; 09 raw Choose Files + disabled Attach + `Kept/Live` Details + `500 ml left — change the amount with Edit above.` + `None left` absent (has amount); 10 Past wash + `added 27 Nov` on every row. All named above (T6–T13 + known).

## Contract

I received no contract version line for this run, so I echo no version line (stating this exactly as instructed, never the project file's `AGENTS.md` line). The contract folder was never read; the denial was never probed, so no STOP arose.

## UNCLEAR / REMAINING

- UNCLEAR: font-load proof (`document.fonts` status) not checked; the Instrument Sans stack is quoted from computed style only (same caveat as SG-333/SG-340).
- UNCLEAR: photo tiles are drawn Pillow stand-ins (sizes quoted: 786–1407B seed, 792B oats) — they prove loaded vs placeholder tiles, not real photography.
- UNCLEAR: a `> /tmp/...` redirect was typed once in a stop-phase shell line; the tool refused the call (`external_directory … deny`), so no `/tmp` file was created and `ls output/` after removal shows only `SG-324-scratch` + `dispatch` (untouched). No `/tmp` bytes remain; stated so the audit can check.
- UNCLEAR: Honey's `honeyId`/`oatsId`/Rice-new id come from the drive logs (`01a21de4-56d8…`, `01a21de4-8c53…`, `01a21de4-a8ea…`) — the first driver crashed before writing `drive-results.json`, so C1/C2 creation evidence is the log + API re-reads, not a single JSON artifact (stated, not hidden).
- REMAINING: none — C1–C11 all walked via the screen (one failed step T6 reported failed, one blocked-by-design path T7 documented); 10 shots with every G2 proof in INDEX.md.

## Criteria

- A1 — Preflight verbatim + `date +%s`; health 200 start (8003) and 200 end (8003 + scratch 18345/14345 quoted); phase seconds above from stamps. PASS.
- A2 — Scratch app on 18345/14345, background starts with PIDs 2682217/2682938 and 200s quoted, pre-walk re-probe 200/200 quoted; bundle check 9/0 quoted; `shelf.json` in the report; photos via evidence upload of Pillow PNGs (method + sizes quoted) with no-provider evidence (`provider_call` 0, fake envs, `cwd=backend`, no import path). PASS.
- A3 — C1–C11 each with action, screen quote, API read-back and match; C5 + C11 tables complete; ten shots with every proof in G2/INDEX (hash/size/proving text/min-font/under-13/buttons+contrast/forbidden+ISO/distinct/layout quoted). PASS (C1 Honey date reported FAILED per T6, not smoothed).
- A4 — Findings T6–T13 with evidence + kind; every known item marked (I37 confirmed, I38 not seen, I39 confirmed, I40 confirmed, I41 confirmed, I42 different, T2 confirmed, T5 confirmed). PASS.
- A5 — Zero product/test/backend/migration/Dockerfile/compose/lockfile/`.env`/live-DB/stored-files/host/provider/container/deploy bytes; `frontend/dist` untouched (`git status` beyond worklogs clean — checked at publish); no `/tmp` (all logs/builds/profiles/caches under scratch via `TMPDIR`/`NPM_CONFIG_CACHE`/`HOME`/`--user-data-dir`; scratch removed by exact path before the report — absent). PASS (one `/tmp` redirect typed but refused by the tool; no bytes remain — stated under UNCLEAR).
- A6 — Vacuity: a failure would look like a second `Rice` card (checked: one `Rice` card + `2 packs` quoted), an `Undo` restoring the wrong pack or changing another (checked: rows 3→2→3 + API ACTIVE all three quoted), an `Edit` changing both Olive packs (checked: May pack identical before/after quoted), a reconcile table with silent mismatch (checked: C5/C11 tables name every thing; Honey mismatch LOUD as T6), a button under 44 px at 390 (checked: many listed, pack buttons 44 pass, rest fail as T10), an ISO date (checked: `isoHits []` ×10 quoted), `unknown` in text (checked: `hits []` ×10 quoted; `Uncategorized` is the designed word, not `unknown`), a step done through the API instead of the screen (checked: every C-action cites clicked/filled labels; API only to read back), a bundle pointing at 8003 (checked: grep 0), scratch left behind (checked: absent). PASS.
- A7: see last line.

Verification: PASS
