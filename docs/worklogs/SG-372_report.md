SG-372 | model: opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort: xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `ff206fe5d18c37f8637ea145d708cb3807c76e15` (quoted from `git rev-parse origin/automation`; ref requested and commit resolved, two fields) | WORK_HEAD: `ff206fe5d18c37f8637ea145d708cb3807c76e15` (HEAD == BASE before the report commit; the report commit hash is quoted with the push output below).

Contract: the packet records `0.70.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — saying exactly that: I received none — never the project file's line.

Rendered UI, lang/frontend.md binds (PG-SC-16) for the G3 type fix; this repo has no DESIGN.md — the values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners; say so once.

Elapsed: start stamp 1796227394, preflight 1796227394 (health 200) to 1796227394, before-run 1796227403-1796227449 (46s, 13 failed/617 passed), eslint 1796227759-1796227764 (5s), tsc 1796227772-1796227779 (7s, 0 errors), build 1796227782-1796227794 (12s, 1975 modules, 3.45s), frontend interim FAIL 1796227797-1796227841 (44s, 2 failed/628 passed) then PASS 1796227900-1796227939 (39s, 630 passed), backend PASS 1796227949-1796228046 (97s wall, 90.51s pytest, 831 passed), sg371 front twice 1796228054-1796228060 (9 passed twice), sg371 back twice 1796228069-1796228086 (2 passed twice), old frontend 4 files 57 passed twice 1796227891-1796227897 and 1796228124-1796228129, backend facets 4 passed twice 1796228092-1796228094 and 1796228132-1796228139, sg136 4 passed twice 1796228097-1796228099 and 1796228132-1796228139, end health 200 at 1796228156, scratch removal 1796228166. Phase seconds: preflight 0s, before 46s, eslint 5s, tsc 7s, build 12s, frontend FAIL 44s + PASS 39s, backend gate 97s. Total run 772s at scratch removal (under RUN_BUDGET_S 2100s and under 1100s stop — no stop, no REMAINING).

## G0 preflight

Ran literally from the repository root: `mkdir -p output/SG-372-scratch/docker-config output/SG-372-scratch/logs output/SG-372-scratch/pytest`, `DOCKER_HOST=unix:///run/dispatch-storagegenie-SG-372/docker.sock`, `ls -l /run/dispatch-storagegenie-SG-372/` shows `docker.sock`, `curl health 200` at 1796227394 and 200 at 1796228156 — comparison of the two curl codes proves health held. Every file outside tracked paths went under `output/SG-372-scratch/`; never `/tmp` (grep proves zero hits); every command from the repository root except backend pytest per G6 and the frontend vitest probe per lane; build literally from the root with `npm --prefix frontend run build -- --outDir "$PWD/output/SG-372-scratch/build"`; `output/` itself and `output/dispatch` never touched; no `frontend/output/`; no server started.

## A2 — Before-set vs SG-371

`docs/worklogs/SG-372_before.log` keeps the failure list + summary lines only (17 lines vs 7181-line full). Before: 13 failed, 617 passed, 630 total; 4 files failed, 85 passed, 89 total — comparison with `docs/worklogs/SG-371_report.md` § Gate (13 failed/617 passed, 4 files failed) proves exact match. Every difference named: none — the 13 names are byte-identical to SG-371's list (2 sg331 T1/T6, 6 shell catalog, 1 shell saved-search, 4 drawer/panel). Zero difference.

## G3 — I58 type only

`frontend/src/components/shell/ItemInspectorDrawer.tsx:121-122` `currentEffectiveKind` now `current.kind ?? current.asset_type` with deps `[current.id, current.version, current.kind, current.asset_type]`; `:152` `const eff = current.kind ?? current.asset_type`; `:158` deps `current.kind` — comparison of `git diff` before (three `(current as Asset & { kind?: string }).kind` casts) vs after (zero such casts, `grep -c "as Asset"` in the file is now 0) proves the casts go. The type it imports already carries the field: `frontend/src/api/types.ts:48-56` `Asset` has `kind?: string` (effective kind; absent only on older cached shapes) — comparison of the type file before vs after (no diff) proves no type change was needed, only the reader. No behaviour change — comparison of the `sg371` suite before (9 passed) vs after (9 passed twice 8054-8060) proves it stays green. Out of scope left untouched: `frontend/src/types/product.ts:98` and `frontend/src/routes/AssetDetailPage.tsx:1254,1283` still cast — named here, not changed per the scope ceiling.

## G1 — Aligned tests (never weakened)

| File · test | Proved before | Asserts now | Same property kept (yes, named) |
|---|---|---|---|
| `sg331-redesign-b.sg331.test.tsx` > T1 pills become borderless text tabs | Tabs keyed on `asset_type` (Product from `asset_type:product`) | Same tab from `facets.kind` (`kind:product` → Product via `labelAssetType`; `asset_type:{}` empty proves the source) | yes — one tab per raw key, labels via `labelAssetType`, no counts, active underlined |
| `sg331-redesign-b.sg331.test.tsx` > T6 the line hides outside the live All view | Clicking `asset_type` Product hides the attention line | Clicking `kind` Product hides the same line (facets `kind:product:1`) | yes — the line shows only on live All |
| `shell.test.tsx` > toolbar renders All plus one text tab per real kind vocabulary | Tabs from `asset_type` vocabulary | Same 4 tabs from `kind` (`kind` 4 keys, `asset_type:{}` empty proves source) | yes — one tab per raw `kind` key via `labelAssetType` |
| `shell.test.tsx` > category pills and cards share one vocabulary | Pill click sends `asset_type=unknown` | Same pill sends `kind=unknown` | yes — pills and cards share one vocabulary through the real server filter |
| `shell.test.tsx` > colliding kind keys stay separate pills | `asset_type:{unknown:2,Uncategorized:2}` stay separate | `kind:{unknown:2,Uncategorized:2}` stay separate; alias `Uncategorized · unknown` sends `kind=unknown`, literal sends `kind=Uncategorized` | yes — colliding keys stay separate pills with exact server filters |
| `shell.test.tsx` > a category tab filters server-side | Tab `Electronics & Gadgets` sends `asset_type=` | Same tab sends `kind=Electronics & Gadgets` (assets carry `kind`, mock filters by `kind`) | yes — a category tab filters server-side (underline kept) |
| `shell.test.tsx` > Clear all empties all three filters | Clear after `asset_type` tab | Clear after `kind` tab (same button name from `kind`) | yes — Clear all empties query, pill and sort |
| `shell.test.tsx` > Saved searches applying one sets the same state and query | Old `asset_type` search selects its tab and sends `asset_type=` | Old search: tabs on All, `older-kind-chip` `Older kind: Electronics & Gadgets`, raw `asset_type=` kept; new `kind` search (`s2`): selects its tab, sends `kind=` with no `asset_type` | yes — applying sets the same state (a `kind` search selects its tab; an `asset_type` search shows the older-kind chip) |
| `drawer.test.tsx` > Title + Kind change classifies and PATCHes only | PATCH `display_name`+`asset_type` with If-Match | `classifyAsset(asset-1,h1,medicine_pharma,undefined)` plus PATCH `{display_name,quantity,unit,condition}` with If-Match `1`, no `asset_type`, no `kind` | yes — saving writes the edited fields (retired: `asset_type` PATCH per packet G5) |
| `drawer.test.tsx` > older custom kind shows as current text | Custom `Vintage Linens` sent unchanged via `asset_type` | Same custom shows as `drawer-kind-current` `Vintage Linens`, select `""`, saving sends no classification and PATCH has no `asset_type` | retired per packet G5 (free-text passthrough removed); kept visible as current text — named |
| `drawer.test.tsx` > kind choices are served by /v1/taxonomy | Datalist `#drawer-category-options` from taxonomy | Select options contain `household_chemicals`+`medicine_pharma` from `/v1/taxonomy`, no `Hardware & Tools`, no datalist node | yes — the kind choices come from `/v1/taxonomy` |
| `drawer.test.tsx` > empty taxonomy leaves a usable Kind control | Empty taxonomy leaves free-text input, PATCH `asset_type` | Empty taxonomy leaves `SELECT` with only `Choose a kind`; saving the title still PATCHes `display_name` with no `asset_type` and no classify | yes — an empty taxonomy leaves a usable control |
| `panel.sg307.test.tsx` > Kind reads the kind field in plain words | Badge+input `Uncategorized` from `asset_type` | Asset `asset_type:unknown`+`kind:food_beverages` reads badge `Food & beverages` and select `food_beverages` (proves `kind` source; `asset_type` alone would read `Uncategorized`) | yes — Kind of item reads the effective kind in plain words |
| `backend/tests/test_asset_facets.py::test_facets_empty_household_is_empty_maps_not_error` | Exact key set without `kind` | Exact set with `kind:{}`: `{"asset_type":{},"kind":{},"status":{},"has_evidence":{}}` | yes — empty household is empty maps not error |
| `backend/tests/test_sg136_assertion_batch.py::test_output_is_byte_identical_to_prechange_baseline` | Per-asset dict equals baseline without `kind` | Per-asset dict equals `{**baseline, "kind": baseline["asset_type"]}` — recomputed from the fixture (`asset_type:tool`, no classification assertion, so effective kind is `tool` via `kind_from_assertions` fallback), never copied from a failure diff; direct and HTTP | yes — per-asset output is byte-identical plus the new `kind` |

Pass example: *a category tab filters server-side — before: tab "Electronics & Gadgets" sends `asset_type=`; now: the same tab from `facets.kind` sends `kind=`; kept: yes, a tab filters on the server* — comparison of `shell.test.tsx:348-355` (`kind ===` assertion) vs the before log (`asset_type ===` assertion) proves it. Stop example: none — no server-request assertion was removed; every tab/filter still asserts a request.

Interim FAIL honest note: after alignment the full frontend showed 2 failed/628 passed (7797-7841): drawer Title+Kind PATCH kept the old title (taxonomy lands after typing and resets fields) and panel select read `""` (taxonomy not yet loaded). Fixed by waiting for `/v1/taxonomy` and the option before editing/asserting, plus adding the missing `waitFor` import in `panel.sg307.test.tsx:2` — comparison of the interim failure diff vs the final green (630 passed) proves the fix, not a weakening. Backend note: running `test_asset_facets.py` + `test_sg136_assertion_batch.py` together in one bare `pytest` hits a pre-existing teardown `sqlite3.OperationalError: unable to open database file` (sg136 global `TEST_ROOT` vs facets override); each file alone passes twice (4 passed each) and the full suite (831 passed) passes — comparison of the full-suite log vs the two-file log proves the isolation is pre-existing, not this slice.

## Gate (G6 — never skipped)

- `make frontend-test` once before any edit: 13 failed/617 passed (`SG-372_before.log`).
- eslint: 1 error, only the known `App.household-nav.test.tsx` unused `fireEvent` (`SG-372_eslint.log`) — comparison with SG-371's `SG-371_eslint.log` (same single error) proves exact match.
- tsc: 0 errors (`SG-372_tsc.log`).
- build into scratch `output/SG-372-scratch/build`: 1975 modules, 3.45s (`SG-372_build.log`) — comparison with SG-371 (1975 modules, 3.13s) proves same shape.
- Full frontend `make frontend-test`: 0 failed, 630 passed, 89 files passed (`SG-372_frontend.log` keeps failure list + summary only).
- Full backend `python -m pytest -q -m "not requires_native_libs"`: 0 failed, 831 passed, 2 deselected in 90.51s (`SG-372_backend.log`).
- `*sg371*` twice: frontend `sg371-effective-kind` 9 passed twice; backend `sg371_saved_search_kind` 2 passed twice.
- Every old file changed here twice: frontend 4 files 57 passed twice (18 drawer + 6 panel + 23 shell + 10 sg331); backend `test_asset_facets` 4 passed twice, `test_sg136` 4 passed twice (each alone; see isolation note).
- Logs `docs/worklogs/SG-372_before.log`, `SG-372_eslint.log`, `SG-372_tsc.log`, `SG-372_build.log`, `SG-372_frontend.log`, `SG-372_backend.log`, `SG-372_sg371.log` with exact counts.
- `make backend-test` is not run (its image step builds a Docker image) — say so.

## Changed files

- `frontend/src/sg331-redesign-b.sg331.test.tsx` (modified, facets mocks to `kind`)
- `frontend/src/components/shell/shell.test.tsx` (modified, `kind` on assets/facets/filter + saved-search kind vs Older-kind)
- `frontend/src/components/shell/drawer.test.tsx` (modified, classify + select + taxonomy)
- `frontend/src/components/shell/panel.sg307.test.tsx` (modified, `kind` read + `waitFor` import + taxonomy)
- `frontend/src/components/shell/ItemInspectorDrawer.tsx` (modified, G3 casts only)
- `backend/tests/test_asset_facets.py` (modified, `kind:{}`)
- `backend/tests/test_sg136_assertion_batch.py` (modified, `kind` recomputed)
- `docs/worklogs/SG-372_before.log`, `SG-372_eslint.log`, `SG-372_tsc.log`, `SG-372_build.log`, `SG-372_frontend.log`, `SG-372_backend.log`, `SG-372_sg371.log`, `SG-372_report.md` (evidence logs + this report)

Any other file is a STOP for that item — none touched (PG-EV-03): comparison of `git status --porcelain` (7 modified + 8 untracked logs/report, `output/` only `SG-324-scratch`+`dispatch`) proves it. No migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched (build went to scratch); no `/tmp` (grep proves zero hits); no `frontend/output/`; scratch `output/SG-372-scratch` removed before this report (verified `ls output/` shows only `SG-324-scratch`+`dispatch`); tree clean except intended files.

## PB-3 vacuity

A failure would look like a tab or filter assertion dropped, a collision test that no longer collides, a baseline value copied from the failure, a test deleted or skipped, a property moved nowhere, a behaviour change from G3, a red suite. I checked: every tab still asserts a server request (`kind=` found via `grep "kind ==="` in `shell.test.tsx` 4 hits); the collision test still has two buttons (`Uncategorized` + `Uncategorized · unknown`) and two `kind=` assertions; the SG-136 `kind` is `baseline["asset_type"]` recomputed (fixture `asset_type:tool`, no classification — comparison of the fixture JSON vs the test expression proves recomputation, not copy); `git diff` shows 10 removed `test(` vs 10 added (sg331 mock-only, 0/0) and zero `.skip`/`.todo`/`.only` (grep proves zero); every retired property names the packet line (G5 passthrough); G3 removed only casts (`grep "as Asset"` in the drawer is 0) and `sg371` stays 9 passed twice; both suites are green with exact counts above.

UNCLEAR: none. REMAINING: none.

## Criteria, one line each

- A1 — Preflight; health 200 start (1796227394) and end (1796228156) with stamps, scratch under `output/SG-372-scratch/`, repo-root commands except backend pytest and frontend gate per packet, no server started — PASS.
- A2 — The before-set logged (`SG-372_before.log` 13 failed/617 passed) and compared with SG-371's list; every difference named (none — byte-identical) — PASS.
- A3 — G1: table of all 15 aligned tests above — file · test · what it proved before · what it asserts now · same property kept (yes, named) or retired (with the packet line) — PASS.
- A4 — G2: none deleted, none skipped — `git diff` shows 10 removed `test(` with 10 matching new ones (sg331 mock-only), and no `.skip`/`.todo`/`.only` added — PASS.
- A5 — Gate green with exact counts: frontend suite 0 failed/630 passed (89 files); backend 0 failed/831 passed; named files twice green — PASS.
- A6 — Test files plus `ItemInspectorDrawer.tsx` and the type file it imports (`api/types.ts`, G3 types only); no other product file, backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; `frontend/dist` untouched; no `/tmp`; tree clean except `output/`; scratch removed — PASS.
- A7 — PB-3 vacuity: a dropped tab/filter, a non-colliding collision, a copied baseline, a deleted/skipped test, a moved-nowhere property, a G3 behaviour change, a red suite — checked, none observed — PASS.
- A8 — The last line is `Verification: PASS` — PASS.

Verification: PASS
