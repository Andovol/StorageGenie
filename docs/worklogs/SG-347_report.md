# SG-347 report — Polish A: one *Add item* with kind and date in one step

SG-347 | model and effort: not visible in the process arguments, so said exactly (not inferred) | working directory: `/home/andrei/StorageGenie` | remote: `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `d3d335d71095647bae44f5f6a9e23e7764b` (quoted from `git rev-parse origin/automation`; the packet's ref and the commit it resolved to, two fields) | WORK_HEAD: `bb68e90e` (product commit; the report commit hash follows in the publish step).

Elapsed ≈ 800 s by stamps (first stamp `1795798687`, scratch-removal stamp `1795799437`; phases: G0 reads+preflight `1795798687`→`1795798912` ≈ 225 s; new tests FAIL `1795798985`→`1795799014`; implement G1–G5 `1795799014`→`1795799151`; new tests PASS `1795799151`→`1795799237` (12/12, then 12/12 again); commit `1795799246` + amend `1795799297`; gate eslint/tsc/build `1795799250`→`1795799305`; full suite `1795799310`→`1795799346` (36 s); triage+cleanup `1795799350`→`1795799437`). Health `200` at preflight start (`1795798818`, body discarded, code quoted) and `200` at end (`1795799400`). No server started, no deploy, no restart. Backend untouched, so `make backend-test` was not run.

## Premises (PB-1 — each established from the file, not the packet)

- **T6 CONFIRMED.** `backend/app/plugins/expiry_tracker.py:865-867`: `store_manual_expiry` raises `Asset must be classified before manual expiry entry` when no classification exists; the old form (`AssetForm.tsx` pre-change, `createItem` at old `:121-150`) posted only `POST /v1/assets`, never classified — so a typed date could never save.
- **T7 CONFIRMED.** `frontend/src/components/shell/AppHeader.tsx` old `:83-87` and `frontend/src/App.tsx` old `:156-160`: both `Add item` links `preventDefault()` and opened `AssetImportModal`; the photo-less form lived only at `/capture`.
- **T8 CONFIRMED.** Old `AssetForm.tsx:173-183` listed the core `asset_type` values (`equipment…collection`); the catalog kinds are the expiry tracker's served categories (taxonomy via `frontend/src/hooks/useAssets.ts:80-85`, consumed at `routes/AssetDetailPage.tsx:538-540`).
- **A1 CONFIRMED.** Old `CapturePage.tsx`: the `Add an item` heading sat in the outer page container while the form sat in a nested centered `variant="form"` box — different left edges.
- **T5/T10 CONFIRMED from code.** `frontend/src/theme/tokens.css` old `:342-344` hid `.sg-import-label` at `≤480px` (icon-only at 390); both `Add item` links used `padding 6px 12px` at `font-size 13` (≈30 px tall) — consistent with the packet's 28 px figure.

## If-Match finding (read before writing G3)

Both handlers take it as **optional, never required**: `backend/app/api/v1/plugins.py:135` (classify) and `:189` (enter_expiry) declare `if_match: str | None = Header(default=None, alias="If-Match")`, and `_require_if_match` (`:64-66`) only `409`s when a header **is** present and mismatched — an absent header is never checked. Sent: **none** on either follow-up. A fresh item has no active classification/expiry assertion to match, and the classify response carries no new concurrency token that could go stale; passing an id is only needed when re-saving over an existing active assertion (as `ExpiryEntryForm.tsx:77-82` does with `activeAssertion?.id`).

## Changes (file and line)

- **G1.** `frontend/src/components/shell/AppHeader.tsx:74-101`: the header `Add item` is now a plain `to="/capture"` link (no `preventDefault`, no dialog state), `minHeight: 44`, label kept. `frontend/src/App.tsx:148-173`: the legacy nav `Add item` is the same plain link (modal state, `AssetImportModal` import and `preventDefault` removed). `frontend/src/routes/CapturePage.tsx:52-60,69-71`: `Add several from photos` button between heading and form opens the existing `AssetImportModal` unchanged. `frontend/src/theme/tokens.css:342-350`: the `≤480px` rule hiding `.sg-import-label` removed (word stays visible at 390). The manual add never calls the import run path (comparison: `grep /v1/imports AssetForm.tsx` = zero hits; asserted in T-G3a).
- **G2.** `frontend/src/components/AssetForm.tsx:50-51,84-108,275-283`: the `Kind of item` select is `Choose a kind` (`value=""`) plus the served active expiry-tracker categories read live from `GET /v1/taxonomy` (guarded `typeof apiGet` so old module mocks without it keep rendering); the core `asset_type` list is gone; the payload keeps `asset_type: "unknown"` (`:212-214`). Choosing nothing is allowed (empty string skips classify/expiry).
- **G3.** `AssetForm.tsx:66-69` one `Idempotency-Key` per draft (made once via ref, reused on retry); `:167-169` a date with no date-capable kind is refused on the form, zero calls; `:195-257` on submit: create (as today, photos included) → `classifyAsset` → `enterManualExpiry` (date only if given; `date_type` is `valid_until` for `documents_other`, else `expiry_date`, mirroring `ExpiryEntryForm`; a blank date is never sent as a clear); partial failure navigates to the item page with exactly one plain message (`:16-17`: `Item added; its kind did not save — set it below` / `…its date did not save — set it below`), never the raw server text. The taxonomy exposes **no `has_expiry` field** — the date-capable signal used is **`notification !== "none"`** (`:109`; `Non-perishable` carries `notification: "none"`; comparison: served descriptor shape in `backend/app/api/v1/assets.py:58-67` has `id/name/active/notification/opened_date_tracking/chat` and no `has_expiry`, while `expiry_tracker.CATEGORIES` pairs `has_expiry False` with the `none` notification). G3's whole date signal therefore reads: date field appears iff the chosen category's `notification !== "none"`.
- **G4.** `CapturePage.tsx:48-49`: heading, bulk link and form share the one `variant="form"` container, so the heading's left edge is the form's left edge at 1280 and at 390 (comparison: both inside the same 520 px box instead of the old 1100 px outer + 520 px inner nesting).
- **G5.** `AssetForm.tsx:113-117,383-390`: a same-name match focuses the offer (`tabIndex -1` + effect), draft untouched; choices read `Add another pack to it` (was `Add another pack`), `Open it` (unchanged), `Keep editing` (was `Cancel`); `:171-175` a second `Add to catalog` press while the offer is open only refocuses it — no repeat lookup, no create.

## New tests (tests first: FAIL then PASS)

`frontend/src/sg347-add-flow.sg347.test.tsx` (12 tests: T-G1 ×3 + order probe, T-G2, T-G3a/b/c/d ×5 incl. idempotency retry, T-G5, T-G3c end-to-end through `CapturePage` → stub item route reading `location.state`). Fed the shapes the API really sends (comparison: taxonomy fixture copies the `TaxonomyResponse` type at `frontend/src/api/types.ts:~383` and the served body mocked in `routes/AssetDetailPage.test.tsx`). FAIL log `docs/worklogs/SG-347_fail.log` (12 failed, run `1795799003`→`1795799014`); PASS log `docs/worklogs/SG-347_pass.log` (12 passed `1795799233`→`1795799237`, second of two consecutive 12/12 runs; a third 12/12 run followed the tsc cast fix at `1795799283`→`1795799292`).

## Gate (G6, never skipped)

- `eslint`: 1 error, exactly the known `App.household-nav.test.tsx:2` unused-`fireEvent` (`docs/worklogs/SG-347_eslint.log`, 6 lines).
- `tsc --noEmit`: clean, 0 errors after a one-line test cast fix (`docs/worklogs/SG-347_tsc.log`).
- `vite build --outDir /home/andrei/StorageGenie/output/SG-347-scratch/build`: rc 0 (`docs/worklogs/SG-347_build.log`).
- `make frontend-test` (whole suite, `1795799310`→`1795799346`): **83 files (75 passed, 8 failed), 585 tests (574 passed, 11 failed)** (`docs/worklogs/SG-347_frontend-test.log`).
- `*sg347*` twice: 12/12 PASS both runs (logs above). An early build mis-fire wrote `frontend/output/` (`$PWD` was `frontend/`); it was removed and the build re-run with the absolute outDir — `frontend/dist` untouched (git-ignored, no tracked change), no `/tmp` writes (no explicit write; preflight `TMPDIR` pointed at scratch; scratch removed before this report, `output/` holds only pre-existing `SG-324-scratch` + `dispatch`).

## Old failures: every one listed, none fixed (SG-348 aligns)

1. `src/sg334-add-item-nav.sg334.test.tsx` > "the shared nav carries Add item in catalog-header colours and opens the import dialog" — first assertion: dialog `Import assets` present after clicking nav `Add item` (now routes to `/capture`). **expected: asserts the old behaviour (nav opens the import dialog).**
2. `src/components/shell/shell.test.tsx` > "the header Add item CTA opens the import dialog and does not render /capture" — first assertion: dialog present after click (now `capture probe` renders, no dialog). **expected: asserts the old behaviour (header opens the import dialog).**
3. `src/components/shell/import-modal.test.tsx` > "the header Add item link opens the dialog instead of routing to /capture" — first assertion: dialog present after click. **expected: asserts the old behaviour (header opens the import dialog).**
4. same file > "SG-198: the modal id is the shared context's household" — first assertion: `import-dropzone` present (dialog never opens now). **expected: asserts the old behaviour (header opens the import dialog).**
5. `src/components/AssetForm.sg304.test.tsx` > "Add another pack creates the item as today…" — first assertion: button named `Add another pack` (renamed `Add another pack to it` by G5). **expected: asserts the old label.**
6. same file > "Cancel creates nothing, removes the warning…" — first assertion: button named `Cancel` (renamed `Keep editing` by G5). **expected: asserts the old label.**
7. `src/components/AssetForm.test.tsx` > "submitting with a staged file posts display_name and evidence_ids" — first assertion: `onCreated` called with `("asset-1")`, got `("asset-1", undefined)`; the payload assertions passed. **expected: asserts the old one-arg callback (G3 adds the notice channel).**
8. same file > "a nameless capture with a photo posts no display_name key" — `("asset-2")` vs `("asset-2", undefined)`. **expected: asserts the old one-arg callback.**
9. `src/sg325-p10.sg325.test.tsx` > "the warning's buttons and the preview remove use the themed control style" — first assertion: button named `Add another pack`. **expected: asserts the old label.**
10. `src/sg325-p11.sg325.test.tsx` > "the kind select reads not chosen yet" — first assertion: option named `not chosen yet` (now `Choose a kind` by G2). **expected: asserts the old first option.**
11. `src/routes/theme-adoption.test.tsx` > "capture screen rides the shared centered container…" — first assertion: first `.page-container` styled `maxWidth 1100px` (now the form-width 520 px box by G4 design, the old 1100 px outer container removed). **expected: asserts the old layout.**

Zero unexpected failures: no failure names a behaviour this packet did not ask to change (comparison: each failing assertion quotes the exact old label/route/callback the Goals rename, re-route, or extend; product code was fixed instead wherever the behaviour was not requested — none was needed).

## Changed files

Product (frontend only): `frontend/src/components/AssetForm.tsx`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/components/shell/AppHeader.tsx`, `frontend/src/App.tsx` (legacy nav `Add item` only), `frontend/src/theme/tokens.css`. New: `frontend/src/sg347-add-flow.sg347.test.tsx`. Logs: `docs/worklogs/SG-347_{fail,pass,eslint,tsc,build,frontend-test}.log` + this report. No backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored file, host, provider, container or deploy bytes; no old test edited.

Contract line: I received no contract version line in my process arguments, so say exactly that (the packet's `0.67.1 (AGENTS.md)` line is the project file's, never echoed as my own; the lane denies the contract folder and it was not tried).

UNCLEAR: none. REMAINING: painting the carried plain notice on the real item page — `CapturePage.tsx:61-68` navigates to `/assets/:id?household_id=&sg347_unsaved=kind|date` with `location.state.notice` holding the exact plain text (proven end-to-end by the stub-route test), but the real `AssetDetailPage.tsx` (outside this slice's scope ceiling) does not render navigation state — SG-348 aligns the one-line surface there. No second-opinion re-run was needed (SG-346 already picked this shape; its additions — bulk-link placement, date-field validation, one key per draft, the `If-Match` check — are all in this slice).

- A1 — Preflight ran exactly as specified; health 200 start (`1795798818`) and end (`1795799400`); elapsed ≈ 800 s by stamps.
- A2 — G1/G2/G4/G5 done with file+line above; G3 done except the notice paint REMAINING (out-of-scope file); every premise named CONFIRMED with its comparison; `If-Match` stated OPTIONAL for both handlers (`plugins.py:135`, `:189`, `:64-66`) with none sent.
- A3 — New tests FAIL 12/12 before, PASS 12/12 after, twice (logs named); a third 12/12 pass followed the tsc fix.
- A4 — Gate counts quoted (eslint 1 known, tsc 0, build rc 0, suite 574/585 with 11 expected old failures listed); zero unexpected.
- A5 — Frontend files only (list above); no old test edited; `frontend/dist` untouched; no `/tmp`; scratch removed; tree holds only the pre-existing `output/` entries.
- A6 — PB-3 vacuity checked, each named: no dialog on either header (T-G1 asserts navigation, not dialog); no `equipment` option (T-G2); order create→classify→date via `invocationCallOrder` (T-G3a); no date without kind, zero calls (T-G3d); one key on retry (T-G3d); no raw server text in form or e2e stub (T-G3c); no second lookup (T-G5); `git status` shows no old test touched.
- A7 — This line is the verdict line.

Verification: FAIL — G3 notice paint on the real item page REMAINING (needs `AssetDetailPage.tsx`, outside this slice's scope ceiling; the notice channel is proven, SG-348 aligns the surface).
