# SG-381 — I61 + I67 | model opencode-go/muse-spark-1.3-contributor effort xhigh | wd /home/andrei/StorageGenie | remote origin git@github.com:Andovol/StorageGenie.git | BASE ref origin/automation resolved 815416a4a5e5ba97f6ccb8bbaf3eec4616f92c90 | WORK_HEAD 815416a4a5e5ba97f6ccb8bbaf3eec4616f92c90 (pre-report; report commit quoted in publish)

Elapsed ~270s from 1796481035 to 1796481305. Phases: G0 preflight 0s (1796481124-1796481124, health 200); PB-1 grep 4s (1796481128); test-first FAIL 27s (1796481148-1796481175, 5 tests 2 failed 3 passed); implement ~20s (1796481155-1796481175); PASS twice 8s (1796481175-1796481183, 5 passed each); eslint 4s (1796481190-1796481194); tsc 0s (1796481215); build 10s (1796481224-1796481234); full suite 38s (1796481236-1796481274); sg381-twice 6s (1796481278-1796481284); old-details 6s (1796481286-1796481292); logs+scratch-rm 13s (1796481297-1796481310). RUN_BUDGET_S 2100, well under 1100 stop line; no stop needed.

Rendered UI, lang/frontend.md binds; values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners. This slice changes no visible style.

## Changes (files within ceiling only)

- frontend/src/routes/AssetDetailPage.tsx:1814-1852 — Details rows: build baseRows as before, then if served `kind` is a non-empty string and any row labels `Kind of item`, rewrite that single kept row's value to `kindLabel` (labelAssetType(detail.kind), same comparison as the header Kind line at :1284) and drop any further Kind rows; when no Kind statement exists add none; shapes without served `kind` keep statement value. Caller `detailVisible` at :1255 unchanged; `visibleDetailAssertions` at :446-460 unchanged so Shelf-life repeat rule still drops a Shelf life equal to the effective kind (comparison is `kindValues.has(plainDetailValue(...))` where `kindValues` contains `effectiveKindLabel`).
- frontend/src/components/shell/CatalogToolbar.tsx:136-144 — drop the `savedSearchLabels` `Older kind:` push (toolbar copy); keep `q:`, `kind:`, `status:`, `has_evidence:` labels. Comment now names SG-381 G3 single-chip ownership.
- frontend/src/routes/CatalogPage.tsx:301-309 — drop `if (legacyKind) filters.push(Older kind…)` from `activeFilters` (active-filter copy); deps now `[qRaw, category, statusFilter, sort]`; `legacyKind` still drives `useAssets(..., legacyKind ?? undefined)` at :230 and the content chip at :390-405 with `Remove` at :395-403. Clear all at :311-318 unchanged; it hides when only the legacy filter is active (allowed by G3).
- New frontend/src/routes/sg381-details-kind.sg381.test.tsx — 5 tests T-1..T-5, fed real API shapes copied from frontend/src/sg371-effective-kind.sg371.test.tsx T-G4/T-G3 and classification `{category,label,profile}` from backend/tests/test_sg369_effective_kind.py.
- Docs logs docs/worklogs/SG-381_fail.log, SG-381_pass.log, SG-381_eslint.log, SG-381_tsc.log, SG-381_build.log, SG-381_frontend-test.log, SG-381_sg381-twice.log, SG-381_old-details.log.

## PB-1 premises (each established from code)

- P1 `plainFieldLabel` at :331-348 maps `asset_type|category` to `Kind of item` at :340 — CONFIRMED by reading :340.
- P2 `plainDetailValue` at :371-408 maps `asset_type|classification|category` through `labelAssetType` at :375-376, :391, :396 — CONFIRMED by reading those lines; this is why the older `unknown` read as `Uncategorized`.
- P3 `visibleDetailAssertions` at :446-460 filters superseded and drops Shelf life whose value is in `kindValues` (old Kind values plus `effectiveKindLabel`) — CONFIRMED; caller at :1255 passes `labelAssetType(effectiveKindEarly)` where `effectiveKindEarly=(asset.kind ?? asset_type)` at :1254.
- P4 Details render at :1813-1850 (packet said ~1500-1540; actual is :1813 after growth — FALSIFIED line number, CONFIRMED behaviour: maps via `plainFieldLabel`/`plainDetailValue`, merges Amount+Unit, filters `—`/empty) — CONFIRMED after line correction.
- P5 I67 triple: toolbar saved-label at CatalogToolbar.tsx:143, active-filter at CatalogPage.tsx:305, content chip at CatalogPage.tsx:393 — CONFIRMED by grep `Older kind` showing exactly those three.
- P6 old Details tests are exactly `grep -rlE 'visibleDetailAssertions|Details'`: frontend/src/sg336-item-page.sg336.test.tsx, frontend/src/routes/AssetDetailPage.test.tsx, frontend/src/routes/AssetDetailPage.sg352.test.tsx, frontend/src/routes/sg318-plain-words.sg318.test.tsx, frontend/src/sg324-p3.sg324.test.tsx, frontend/src/sg364-stage-c-tail.sg364.test.tsx — CONFIRMED by running that grep (output lists those six).

Wrong premise named: Details render line ~1500-1540 is stale; actual is :1813-1850. No other wrong premise.

## T-1..T-5 FAIL/PASS

- FAIL run (before fix): 5 tests 2 failed 3 passed — log docs/worklogs/SG-381_fail.log.
  - T-1 FAIL first assertion `within(details).getByText("Kind of item: Food & beverages")` — found `Kind of item: Uncategorized` instead (proves I61).
  - T-5 FAIL first assertion `getAllByText(/Older kind: Uncategorized/).length toBe 1` — got 3 (proves I67 triple).
  - T-2 PASS before, T-3 PASS before, T-4 PASS before (stated in fail log).
- PASS run (after fix) twice: each 1 file 5 passed — log docs/worklogs/SG-381_pass.log and SG-381_sg381-twice.log.
  - T-1 now finds one `Kind of item: Food & beverages` and `queryByText("Uncategorized")` is null (comparison is exact text match in Details plus whole-page null check).
  - T-2 finds `Kind of item: Hardware & Tools` (comparison is exact text in Details).
  - T-3 finds `Kind of item: Uncategorized` (comparison is exact text in Details).
  - T-4 finds `Kind of item: Food & beverages` and `queryByText(/Shelf life/)` null (comparison is exact text plus null check).
  - T-5 finds `getAllByText(/Older kind: Uncategorized/)` length 1 (comparison is length equals 1) and after Remove the last `useAssets` call has `last[5]` falsy and `last[3]` falsy (comparison is args inspection, proves filter dropped).

## Gate (exact counts)

- eslint: 1 error, known only — `frontend/src/App.household-nav.test.tsx 2:10 fireEvent unused` — log SG-381_eslint.log.
- tsc `--noEmit -p frontend/tsconfig.json`: 0 errors — log SG-381_tsc.log.
- build `npm --prefix frontend run build -- --outDir output/SG-381-scratch/build`: 1975 modules, 2.99s, exit 0 — log SG-381_build.log.
- `make frontend-test`: Test Files 91 passed (91), Tests 639 passed (639), 0 failed — log SG-381_frontend-test.log (failure list: none, summary lines only).
- `*sg381*` twice: run1 1 passed/5 passed, run2 1 passed/5 passed — log SG-381_sg381-twice.log.
- old Details six files once: Test Files 6 passed (6), Tests 65 passed (65), 0 failed — log SG-381_old-details.log (failure list: none).
- No backend suite runs: no backend byte changed (verified by `git diff --stat` showing only 3 frontend files).

## Old-failure list

Zero old failures. Every old suite passed, so no file/test/first-assertion/why table is needed.

## Changed files

- M frontend/src/routes/AssetDetailPage.tsx
- M frontend/src/routes/CatalogPage.tsx
- M frontend/src/components/shell/CatalogToolbar.tsx
- A frontend/src/routes/sg381-details-kind.sg381.test.tsx
- A docs/worklogs/SG-381_fail.log, SG-381_pass.log, SG-381_eslint.log, SG-381_tsc.log, SG-381_build.log, SG-381_frontend-test.log, SG-381_sg381-twice.log, SG-381_old-details.log, SG-381_report.md
- No backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live DB, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched (verified `git status frontend/dist` empty); no `/tmp` (all scratch under `output/SG-381-scratch`, removed before report); no `frontend/output/` (verified missing); tree clean except `output/` (contains pre-existing `SG-324-scratch` and `dispatch` only after `rm -rf output/SG-381-scratch`).

Own contract version line as received: I received none. Recorded contract 0.70.0 per packet; lane denies reading the contract folder so no attempt was made (denial would be expected, not a STOP).

UNCLEAR: none. REMAINING: rider deploy follows (no deploy in this slice).

- A1 Preflight health 200 start (1796481124) and end (1796481297) with phase seconds above — PASS.
- A2 G1 at AssetDetailPage.tsx:1829-1849 with kindLabel comparison, G2 keeps proved by T-2/T-3/T-4, wrong premise (Details line) named — PASS.
- A3 T-1/T-5 FAIL before and all PASS after twice, T-2..T-4 PASS before as stated — PASS.
- A4 Gate 91/639, 5/5 twice, 6/65, zero old failures — PASS.
- A5 Files only within ceiling, no backend/migration/deploy bytes, no old test edited, dist untouched, no /tmp, no frontend/output/, tree clean except output/, scratch removed — PASS.
- A6 PB-3 vacuity checked: Uncategorized beside food kind checked by T-1 whole-page null; two Kind lines checked by `getAllByText(/Kind of item/).length toBe 1`; free-typed hidden checked by T-2; never-classified no-line checked by T-3 exact line; repeating Shelf life shown checked by T-4 null; superseded shown checked by full suite (sg324-p3 superseded test passes); two Older chips checked by T-5 length 1; chip removal keeping filter checked by T-5 args falsy; old test edited checked by `git diff --stat` (none) — PASS.
- A7 Verdict line matches every criterion above — PASS.

Verification: PASS
