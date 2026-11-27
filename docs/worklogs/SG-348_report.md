# SG-348 report — Polish A gate: align the 11 old tests, show the "did not save" notice, drop a test-only guard

SG-348 | model and effort: not visible in the process arguments, so said exactly (not inferred) | working directory: `/home/andrei/StorageGenie` | remote: `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `71ef8dc460b1cf00e8eff0c977a81768fd2b053b` (quoted from `git rev-parse origin/automation`; the packet's ref and the commit it resolved to, two fields) | WORK_HEAD: `4368be136e97cb0591c91d891e26b44be254e85a` (product commit; the report commit hash follows in the publish step).

Elapsed ≈ 455 s by stamps (first stamp `1795799631`, product-commit stamp `1795800086`; phases: G0 reads+preflight `1795799631`→`1795799749` ≈ 118 s; new-test FAIL `1795799772`→`1795799779`; G1 PASS `1795799807`→`1795799812` (3/3, then 3/3 again); G2+G3 `1795799832`→`1795799914` (8 files 76/76); gate eslint/tsc/build `1795799934`→`1795799994`; full suite `1795799999`→`1795800036` (37 s); named 10-file sets `1795800041`→`1795800050`; health end `1795800063`; scratch-removal `1795800082`; product commit `1795800086`). Health `200` at preflight start (`1795799634`, body discarded, code quoted) and `200` at end (`1795800063`). No server started, no deploy, no restart. Backend untouched, so `make backend-test` was not run — say so.

## Premises (PB-1 — each established from the file, not the packet)

- **Old failures CONFIRMED.** `docs/worklogs/SG-347_report.md` § "Old failures" lists 11 tests with file, test name and first assertion; each quotes the exact old label/route/callback the Goals rename, re-route or extend (comparison: failing assertion text in that section matches the old code at `AssetForm.tsx` pre-change labels `Add another pack`/`Cancel`/`not chosen yet`, `App.tsx`/`AppHeader.tsx` pre-change dialog handlers, `CapturePage.tsx` pre-change outer container).
- **Notice carried but not shown CONFIRMED.** `frontend/src/routes/CapturePage.tsx:62-68` navigates to `/assets/:id?household_id=&sg347_unsaved=kind|date` with `location.state.notice` holding plain text (`Item added; its kind did not save — set it below` / `…its date did not save — set it below`), while `frontend/src/routes/AssetDetailPage.tsx` pre-change never reads navigation state (comparison: `grep location.state AssetDetailPage.tsx` = zero hits pre-change).
- **Guard CONFIRMED.** Pre-change `frontend/src/components/AssetForm.tsx:~78` `if (typeof apiGet !== "function") return;` exists only so old module mocks without `apiGet` keep rendering (comparison: `AssetForm.test.tsx` pre-change mock has only `apiPost,uploadEvidence`, no `apiGet`).

No wrong premise: all three confirmed from the files above.

## Changes (file and line)

- **G1.** `frontend/src/routes/AssetDetailPage.tsx:1-2`: imports add `useEffect,useLocation,useNavigate`. `:726-746`: `location.state.notice` (string) initializes `carriedNotice`; a mount-once `useEffect` clears the router state and deletes the `sg347_unsaved` query value with one replace navigation `navigate({pathname,search},{replace:true,state:null})` (the replace-with-null method — say which). `:1187-1191`: `{carriedNotice ? <div role="status" className="text-success" style={{fontSize:13,marginTop:6}}>{carriedNotice}</div> : null}` sits directly under the `packs-muted` line and above `<section aria-label="Packs">`, one plain line, `role="status"`, in the page's existing success-notice style `text-success 13px` (comparison: byte-identical class+style to the `classificationMessage` line at `:1445` reading "Shelf life saved." — say which). The query value is removed the same way (comparison: `URLSearchParams.delete("sg347_unsaved")` before the same `navigate replace`; no separate `setSearchParams` call); it must not stay because a reload would otherwise keep a stale `sg347_unsaved=kind|date` with no state to explain it, violating "not shown again after reload".
- **G2.** `frontend/src/components/AssetForm.tsx:77-78`: the guard line removed; the `try { const body = await apiGet<...>("/v1/taxonomy")` now runs unconditionally (comparison: `grep 'typeof apiGet' AssetForm.tsx` = zero hits post-change). `frontend/src/components/AssetForm.test.tsx:5-35`: mock gains `apiGet: vi.fn()` plus a real-shaped taxonomy (plugins `expiry-tracker`, categories `Food & beverages`/`Non-perishable` with `notification tiered-30-7-1`/`none`, `date_types`, `units` — comparison: shape mirrors `TaxonomyResponse` at `frontend/src/api/types.ts:~383` and the served body mocked in `routes/AssetDetailPage.test.tsx`); `baseReads()` returns taxonomy for `/v1/taxonomy` and `{items:[]}` for `/v1/assets` (comparison: `apiGet` is now a function returning the taxonomy fixture, so the form renders with `Choose a kind`).
- **G3.** Eight files, 11 tests (table below). No test deleted, none turned into `it.skip`.

## New tests (tests first: FAIL then PASS)

`frontend/src/sg348-notice.sg348.test.tsx` (3 tests, fed the shapes the API really sends — comparison: taxonomy fixture copies the `TaxonomyResponse` type and the served body mocked in `routes/AssetDetailPage.test.tsx`): with `state:{notice:"Item added; its date did not save — set it below"}` shows that text once in a `role="status"` element; without state shows no such text; after the first render the router location state is null (comparison: Probe reading `useLocation().state` is `null` via `waitFor`, while the carried text stays — say which: state-null assertion, not text-gone-after-rerender). FAIL log `docs/worklogs/SG-348_fail.log` (1 file failed, 2 failed | 1 passed); PASS log `docs/worklogs/SG-348_pass.log` (1 file passed, 3 passed), plus a second consecutive 3/3 run and two 10-file 91/91 runs below.

## G3 table — the 11 tests, one by one

| # | File · test | What it proved before | What it asserts now | Same property kept (yes, named) |
|---|---|---|---|---|
| 1 | `src/sg334-add-item-nav.sg334.test.tsx` > shared nav Add item colours/goes to /capture | Nav Add item (catalog-header colours) opened import dialog | Nav Add item (same colours/labels, `href="/capture"`) goes to /capture with no dialog; `Add several from photos` on /capture opens dialog | Yes — one-click entry styling + bulk dialog still reachable (colours + dialog moved, not deleted) |
| 2 | `src/components/shell/shell.test.tsx` > header Add item goes to /capture, no dialog | Header Add item opened dialog, not /capture | Header Add item navigates to `capture probe` with no dialog | Yes — header is the one-click entry (destination changed dialog→/capture) |
| 3 | `src/components/shell/import-modal.test.tsx` > header goes to /capture, bulk opens dialog | Header opened dialog instead of routing | Header goes to /capture (Add an item, no dialog); bulk `Add several from photos` opens dialog | Yes — bulk import dialog still reachable, moved to /capture |
| 4 | same file > SG-198 bulk dialog id is shared context household | Modal id = shared household via header dialog | Same id `h1` via header→/capture→bulk→Process | Yes — modal household id is shared context |
| 5 | `src/components/AssetForm.sg304.test.tsx` > Add another pack to it creates as today | Button `Add another pack` created with name+qty | Button `Add another pack to it` creates with same `display_name,quantity` + Idempotency-Key | Yes — same-name offer creates once with typed values |
| 6 | same file > Keep editing keeps draft | Button `Cancel` cleared warning, kept draft | Button `Keep editing` clears warning, `apiPost` 0 calls, draft kept | Yes — dismiss keeps draft, creates nothing |
| 7 | `src/components/AssetForm.test.tsx` > submitting posts display_name+evidence | `onCreated("asset-1")` one-arg | `onCreated("asset-1", undefined)` plus same payload+key | Yes — posts name+evidence_ids with notice channel |
| 8 | same file > nameless capture posts no display_name | `onCreated("asset-2")` one-arg | `onCreated("asset-2", undefined)` plus `asset_type unknown, evidence_ids` | Yes — no display_name key, same notice channel |
| 9 | `src/sg325-p10.sg325.test.tsx` > warning buttons themed | Buttons `Add another pack`/`Cancel` themed | Buttons `Add another pack to it`/`Keep editing` + preview remove themed (sg-paper-control ≥13px) | Yes — themed control treatment at 13px+ |
| 10 | `src/sg325-p11.sg325.test.tsx` > kind reads Choose a kind | Option `not chosen yet` | Option `Choose a kind`, no `unknown` | Yes — placeholder first option, no raw unknown |
| 11 | `src/routes/theme-adoption.test.tsx` > capture rides form-width container | First `.page-container` `maxWidth 1100px` | `.page-container--form` `maxWidth 520px`, centered, 1 combobox, no household select | Yes — shared centered container, no household select |

## Gate (G4, never skipped)

- `eslint`: 1 error, exactly the known `App.household-nav.test.tsx:2` unused-`fireEvent` (`docs/worklogs/SG-348_eslint.log`, 4 lines; comparison: log text matches SG-347's known error line-for-line).
- `tsc --noEmit`: clean, 0 errors (`docs/worklogs/SG-348_tsc.log`, empty).
- `vite build frontend --outDir "$PWD/output/SG-348-scratch/build"` from repo root: rc 0 (`docs/worklogs/SG-348_build.log`); an early mis-fire wrote `frontend/output/` (`$PWD` was `frontend/`); it was removed and the build re-run with the absolute outDir — `frontend/dist` untouched (git-ignored, no tracked change; comparison: `git diff --name-only` lists no `frontend/dist`), no `/tmp` writes.
- `make frontend-test` (whole suite): **84 files passed (84), 588 tests passed (588), 0 failed** (`docs/worklogs/SG-348_frontend-test.log`).
- `*sg347*` (12/12), `*sg348*` (3/3) and every old file changed here: 10 files 91 passed twice (`docs/worklogs/SG-348_named-once.log`, `SG-348_named-twice.log`, both 10 passed / 91 passed).
- Backend untouched, so `make backend-test` was not run — say so.

## Changed files

Product (frontend only): `frontend/src/routes/AssetDetailPage.tsx`, `frontend/src/components/AssetForm.tsx`. Tests: `frontend/src/sg348-notice.sg348.test.tsx` (new), `frontend/src/sg334-add-item-nav.sg334.test.tsx`, `frontend/src/components/shell/shell.test.tsx`, `frontend/src/components/shell/import-modal.test.tsx`, `frontend/src/components/AssetForm.sg304.test.tsx`, `frontend/src/components/AssetForm.test.tsx`, `frontend/src/sg325-p10.sg325.test.tsx`, `frontend/src/sg325-p11.sg325.test.tsx`, `frontend/src/routes/theme-adoption.test.tsx`. Logs: `docs/worklogs/SG-348_{fail,pass,eslint,tsc,build,frontend-test,named-once,named-twice}.log` + this report. No backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored file, host, provider, container or deploy bytes; `frontend/dist` untouched; no `/tmp`; scratch removed; tree holds only the pre-existing `output/` entries (`SG-324-scratch`, `dispatch`).

Contract line: I received no contract version line in my process arguments, so say exactly that (the packet's `0.67.1 (AGENTS.md)` line is the project file's, never echoed as my own; the lane denies the contract folder and it was not tried).

UNCLEAR: none. REMAINING: none. Order G0, G1 test, G1, G2, G3, G4 completed; no stop.

- A1 — Preflight ran exactly as specified; health 200 start (`1795799634`) and end (`1795800063`); elapsed ≈ 455 s by stamps.
- A2 — G1, G2 done with file+line above; every premise CONFIRMED with its comparison; no wrong premise to name.
- A3 — New test FAIL 2 failed/1 passed before, PASS 3/3 after, twice; logs named.
- A4 — G3 table above: 11 tests, file·test·before·now·same-property named; none deleted, none skipped.
- A5 — Gate green with exact counts: suite 84/588 0 failed; named 10/91 twice green.
- A6 — Frontend files only (list above); no backend/migration/Dockerfile/compose/lockfile/dependency/`.env`/live DB/stored files/host/provider/container/deploy; `frontend/dist` untouched; no `/tmp`; tree clean except `output/`; scratch removed before report.
- A7 — PB-3 vacuity: a failure would look like the notice shown twice or after reload, the guard still present, an old test deleted or `it.skip`, an import-dialog test that no longer opens the dialog anywhere, a red suite. Checked: notice once + state null (Probe null, comparison: `waitFor` null while text stays); `grep typeof apiGet AssetForm.tsx` zero; `grep -r it.skip` on touched files zero; bulk dialog opened in tests 1,3,4 above; suite 0 failed.
- A8 — This line is the verdict line.

Verification: PASS
