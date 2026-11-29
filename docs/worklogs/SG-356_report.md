# SG-356 report — Polish C: catalog says each thing once, counts what it shows, whole names; review card plain words

SG-356 | model and effort: not visible in the process arguments, so I say so and do not infer them | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `8e6cbeb665af21512f6c5a247d57414a15c88a7d` (quoted from `git rev-parse origin/automation`; the ref the packet requests and the commit it resolved to, two fields) | WORK_HEAD: `20674d256086b37371ff529fd28e8afa70df78c0` (product commit; the report commit below moves HEAD one further, quoted with the push output).

Contract: the packet records the contract as `0.69.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — say exactly that.

Rendered UI binds `lang/frontend.md` (`PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

Second opinion: SG-355 (blind, Sol 6.2, `docs/worklogs/SG-355_report.md`; disposition in `docs/reviews/review-ledger.md`). Approval: stage C (*"d14 ok"*, L3); owner 2026-11-27: *"Both approved."* (D48, D49 — finish stage C first).

## Time

- Start stamp 1795968662 (preflight health 200). End stamp 1795969231 (health 200). Elapsed ≈569 s, inside RUN_BUDGET_S 2100; at 1100 s I had not stopped (elapsed then ≈300 s) — no stop, no REMAINING.
- G0 1795968662→1795968662 (≈0 s + fetch): scratch dirs, DOCKER_* exports, `echo $DOCKER_HOST` = `unix:///run/dispatch-storagegenie-SG-356/docker.sock`, `ls -l /run/dispatch-storagegenie-SG-356/` shows `docker.sock`, health 200. `date +%s` at the start of every step.
- Tests-first 1795968806→1795968842: new file written, FAIL run 7 failed / 1 passed.
- G1–G5 1795968900→1795968993: edits, PASS run 8 passed, second PASS 8 passed (run twice).
- Gate 1795968996→1795969197: eslint 1 known error, tsc 0, build rc 0 into scratch, frontend-test 14 failed / 595 passed, sg356 twice 8/8.
- No backend change, so `make backend-test` is not run — say so.

## G1 — the kind once

- `frontend/src/components/catalog/ProductCard.tsx:~5`: removed `labelAssetType` from the import (now unused).
- `frontend/src/components/catalog/ProductCard.tsx:~227-240`: removed the kind line `<span data-testid="product-kind" className="sg-card-kind">{labelAssetType(item.category)}</span>` — grid cards show name + date (+ packs) at every width, never the kind. Kinds stay in the filters (`CatalogPage.tsx:categoryOptions`) and in the List kind column (`ProductGrid.tsx:191-197`).
- `frontend/src/theme/tokens.css`: removed the `.sg-card-kind` rule (base + the `display:none` media rule) — I say removed, not left unused.

## G2 — the count is what the view shows

- `frontend/src/routes/CatalogPage.tsx:~344`: `titleCount={statusFilter === "gone" ? displayed.length : density === "table" ? visibleItems.length : groupedItems.length}` — grid counts cards rendered (`groupedItems`), List counts rows rendered (`visibleItems`), Gone counts rows rendered (`displayed`). Follows search/filters/Load more because all three arrays derive from the same loaded `displayed` array the view renders.
- `frontend/src/components/shell/AppShell.tsx:~77-84` (the count line only): `{titleCount} {pack/packs vs thing/things}` — `density === "table" && statusFilter !== "gone" ? pack/packs : thing/things`, singular handled. Pass example proves it: 13 loaded packs in 10 cards → grid `10 things`; switch to List → `13 packs`.
- Comparison that proves it: the new test builds 13 Asset rows (10 distinct names) through the real `assetToProductItem` + `groupCatalogPacks` (10 cards), renders `CatalogPage`, asserts `10 things`, clicks List, asserts `13 packs`.

## G3 — whole names

- `frontend/src/theme/tokens.css:~204-216`: `.sg-card-name` is now two-line clamp (`display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; white-space:normal; overflow-wrap:break-word; line-height:1.3; min-height:2.6em`), 16 px wide / 13 px narrow (floor kept).
- `frontend/src/components/catalog/ProductCard.tsx:~186-200`: the same clamp inline on the name span (`WebkitLineClamp:2`, `minHeight:2.6em`) + `data-testid="product-name"` — property asserted in the test is `-webkit-line-clamp` (inline `WebkitLineClamp`).
- `frontend/src/components/catalog/ProductGrid.tsx:~177-190`: the List name cell wraps likewise (`-webkit-line-clamp:2`, `whiteSpace:normal`) without widening the table (`maxWidth:200` kept, column `200px` kept).
- Card heights in one row stay aligned: the grid's default `stretch` makes cards in a row share the row height, and the name reserves two lines via `min-height:2.6em`, so a one-line name never collapses its card — say how.

## G4 — the review card in plain words

- (a) `frontend/src/routes/ReviewPage.tsx:~100`: `<h1>Review workspace</h1>` is gone; pending renders `<h1>Check this item</h1>`, committed (`candidate.asset_id`) renders `<h1>In your catalog</h1>` — one `h1` per page. `frontend/src/components/CandidateCard.tsx:~121-124`: the card's own `<div><h2>Check this item</h2></div>` is gone (article opens with no heading). Committed section keeps no duplicate heading (inner `In your catalog` status div removed; the page `h1` is the one heading).
- (b) `frontend/src/components/CandidateCard.tsx:~124-134`: `Object.entries(candidate.fields).filter(([key]) => key !== "asset_type" && key !== "status")` — `asset_type` and `status` never render (neither `Kind of item`/`Status` labels nor `unknown`/`ACTIVE` values). Raw values stay in `values` (initialised from all entries) and in every decision payload unchanged: Accept `onDecision("accept", values)`, `It's another pack` `("accept", values, {asNewPack:true})`, `It's the same pack` `("accept", values)`, keyboard `a` path sends `candidate.fields` (still holding both keys), edits send `values`. Pass example: payload equals `expect.objectContaining({asset_type:"unknown", status:"ACTIVE"})`. Stop example avoided: `status` is present.
- (c) `frontend/src/components/CandidateCard.tsx:~153` (old): the `Confidence: … · Source: …` line is gone (with `fieldInfo` confidence/source use and `labelSourceWord` + its four label-map imports removed).
- (d) `frontend/src/components/CandidateCard.tsx:~202-206`: blocked reads `Finish checking this item in the <Link to=/inbox>Inbox</Link> first.` with the existing Inbox link (`/inbox?household_id=` kept).

## G5 — phone floor and square corners

- `frontend/src/components/AssetForm.tsx:~366`: formats note `fontSize: 11` → `13`.
- `frontend/src/components/CandidateCard.tsx`: photo fallback `fontSize: 11` → `13`; review inputs `minHeight:44`; duplicate choices `minHeight:44`; Accept / Save edits / Hold / Reject / Split `minHeight:44`.
- `frontend/src/components/catalog/ProductGrid.tsx:~221-234`: List row action (`More actions…`) `minHeight:44, minWidth:44`.
- `frontend/src/routes/CatalogPage.tsx:~460`: `Load more` `minHeight:44`.
- Corners: every `borderRadius` in `CandidateCard.tsx` (`10`, `6`, `5`) → `0`; committed section in `ReviewPage.tsx` (`10`) → `0`.

## Premises (PB-1)

- I42 confirmed: `ProductCard.tsx:~238-240` rendered `labelAssetType(item.category)` under every card; `.sg-card-kind` hid it under 640 px — removed at every width.
- I37 confirmed: `titleCount={displayed.length}` while grid rendered `groupedItems` and List ungrouped rows — now counts the rendered array.
- T9 confirmed: `.sg-card-name` one line ellipsis + table cell one line `maxWidth:200` — now two-line clamp both.
- I8 confirmed: review card listed every field incl `asset_type`/`status` — now hidden, kept in payloads.
- I11 confirmed: `Confidence … · Source …` under each field — removed.
- I12 confirmed: page `<h1>Review workspace</h1>` + card `<h2>Check this item</h2>` — replaced by one `h1`.
- I13 confirmed: capture formats note 11 px + review photo fallback 11 px — both 13 px.
- Corners confirmed: `borderRadius` 10/6/5 — all 0.

## Gate (G6)

- eslint `docs/worklogs/SG-356_eslint.log`: 1 error — only the known `App.household-nav.test.tsx:2:10 fireEvent unused`. (An intermediate `CandidateCard.tsx raw unused` was fixed before commit.)
- tsc `docs/worklogs/SG-356_tsc.log`: 0 errors (`tsc --noEmit -p frontend/tsconfig.json`).
- build `docs/worklogs/SG-356_build.log`: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-356-scratch/build"` rc 0 (1975 modules; scratch removed before this report).
- frontend-test `docs/worklogs/SG-356_frontend-test.log` (failure list + summary only): Test Files 9 failed / 78 passed (87); Tests 14 failed / 595 passed (609).
- sg356 twice `docs/worklogs/SG-356_sg356_run1.log`, `SG-356_sg356_run2.log`: both Test Files 1 passed (1); Tests 8 passed (8).
- New tests: `docs/worklogs/SG-356_fail.log` (7 failed / 1 passed before), `docs/worklogs/SG-356_pass.log` (8 passed twice after).

## Old failures — every one listed, none fixed (SG-357 aligns them); zero unexpected

1. `sg325-p12.sg325.test.tsx` > heading reads Check this item — first assertion `getByRole heading Check` in card-only render (card h2 gone) — `expected: asserts the old behaviour (G4a removed the card h2)`.
2. `sg325-p12.sg325.test.tsx` > every field key has plain label — first assertion `getByText Status` (Status hidden) — `expected: asserts the old behaviour (G4b hides status)`.
3. `sg325-p12.sg325.test.tsx` > confidence line 13px — first assertion `getAllByText /Confidence:/` length (Confidence removed) — `expected: asserts the old behaviour (G4c drops Confidence)`.
4. `sg330-r5.sg330.test.tsx` > no date kind shows below — first assertion `getByTestId product-kind` (kind removed) — `expected: asserts the old behaviour (G1 removes kind)`.
5. `CandidateCard.sg271.test.tsx` > kind and shelf life — first assertion `getByText Kind of item` (Kind hidden) — `expected: asserts the old behaviour (G4b)`.
6. `CandidateCard.test.tsx` > keeps evidence Confidence — first assertion `toHaveTextContent Confidence: 0.94` (Confidence removed) — `expected: asserts the old behaviour (G4c)`.
7. `CandidateCard.test.tsx` > hold Unknown — first assertion `getAllByText /Confidence:/ Unknown` (Confidence removed) — `expected: asserts the old behaviour (G4c)`.
8. `CandidateCard.test.tsx` > blocked zero dedup Inbox link — first assertion `toHaveTextContent Acceptance is blocked…` (blocked line changed) — `expected: asserts the old behaviour (G4d new blocked line)`.
9. `CandidateCard.test.tsx` > blocked dedup reason once — first assertion old blocked sentence count 2 (new sentence) — `expected: asserts the old behaviour (G4d)`.
10. `sg318-plain-words.sg318.test.tsx` > W1 food_beverages card — first assertion `getByTestId product-kind Food & beverages` (kind removed) — `expected: asserts the old behaviour (G1)`.
11. `theme-adoption.test.tsx` > review header token-styled — first assertion `expectPageHeader /review workspace/i` (Review workspace gone) — `expected: asserts the old behaviour (G4a)`.
12. `catalog.sg307.test.tsx` > card well kind 13px — first assertion `getByTestId product-kind` (kind removed) — `expected: asserts the old behaviour (G1)`.
13. `catalog.test.tsx` > renders name and kind line — first assertion `getByTestId product-kind` (kind removed) — `expected: asserts the old behaviour (G1)`.
14. `shell.test.tsx` > pills and cards vocabulary — first assertion `getAllByTestId product-kind` (kind removed) — `expected: asserts the old behaviour (G1)`.

Zero `unexpected` failures — no product defect in this slice.

## Changed files

- `frontend/src/components/catalog/ProductCard.tsx` (kind removed, two-line name)
- `frontend/src/components/catalog/ProductGrid.tsx` (two-line List name, row-action 44px)
- `frontend/src/routes/CatalogPage.tsx` (true titleCount, Load more 44px)
- `frontend/src/components/shell/AppShell.tsx` (count line packs/things only)
- `frontend/src/theme/tokens.css` (card-name two-line, card-kind removed)
- `frontend/src/components/CandidateCard.tsx` (plain card, hidden system fields, no Confidence, new blocked line, 13px/44px/0-radius)
- `frontend/src/routes/ReviewPage.tsx` (one heading, committed radius 0)
- `frontend/src/components/AssetForm.tsx` (formats note 13px only)
- `frontend/src/sg356-catalog-review.sg356.test.tsx` (new, 8 tests)
- `docs/worklogs/SG-356_*.log` (evidence only)

Frontend only; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; no `/tmp`; no `frontend/output/`; tree clean except `output/`; `output/SG-356-scratch/` removed before this report.

## Screens (375 and 1440 px by shots slice SG-358; builders run no browser)

- s9 grid with same-name packs: browser → open Your things (catalog) in Photo grid with duplicate display names (e.g. Milk ×2) — one card per name with `<N> packs`.
- s10 List view: browser → catalog → click the List (table) density button — one row per pack with the kind column.
- s11 long name at 390 three across: browser → 390 px viewport, catalog grid, Per row 3, long display name — wraps to two lines then ellipsis.
- s12 pending review card: browser → `/review/:candidateId?household_id=` with pending candidate (no `asset_id`) — `Check this item`, `What we read`, `Photo`, Accept/Hold/Reject.
- s13 duplicate review card: browser → same URL with `dedup_matches: duplicate_of_asset` — `This may already be in your catalog` + `It's another pack` / `It's the same pack` / `Decide later`.
- s14 blocked review card: browser → same URL with `blocking_review_task_ids` non-empty — `Finish checking this item in the Inbox first.` with the Inbox link, Accept disabled.

## UNCLEAR / REMAINING

- UNCLEAR: the packet's `13 packs, three names twice and one name three times (10 cards)` does not add up (three doubles alone give 13→10; adding a triple gives 14–15 packs) — the test uses three doubles to hit the 13→10 pass example and notes the triple pattern.
- No REMAINING: G0–G5 done in order; no STOP; no optional goal.

## Criteria

- A1 — Preflight; health 200 start (1795968662) and end (1795969231); phase seconds above.
- A2 — G1–G5 done with file and line; every wrong premise named (none — all eight confirmed); card-row alignment via grid stretch + name `min-height:2.6em`.
- A3 — New tests FAIL before (7/1) and PASS after twice (8/8); logs `SG-356_fail.log`, `SG-356_pass.log`.
- A4 — Gate run with exact counts; all 14 old failures listed expected with goals; zero unexpected.
- A5 — Frontend only; no backend/migration/lockfile/env/database/files/host/provider/container/deploy; no old test edited; `frontend/dist` untouched; no `/tmp`; no `frontend/output/`; tree clean except `output/`; scratch removed.
- A6 — PB-3 vacuity: checked kind under a card, packs-vs-cards count, one-line name, two headings, `asset_type`/`status` shown or dropped from payload, `Confidence:` line, 11 px note, rounded corner, old test edited — none present after.
- A7 — Screen states s9–s14 named with how a browser reaches each.
- A8 — Verdict line below matches every criterion above.

Verification: PASS
