SG-377 | model: opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort: xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `ff0759ec8db6e2b30ba6c156f4a98c78725ce911` (quoted from `git rev-parse origin/automation`; ref requested and commit resolved, two fields) | WORK_HEAD: `ff0759ec8db6e2b30ba6c156f4a98c78725ce911` (HEAD == BASE before the report commit; the report commit hash is quoted with the push output below).

Contract: the packet records `0.70.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — saying exactly that: I received none — never the project file's line.

Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md — the values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners; say so once. This slice changes no visible style.

Elapsed: start 1796478509 (env check), preflight 1796478515 health 200 to 1796478515 (0s), FAIL test 1796478571 (1 failed | 3 passed), PASS 1796478585 (4 passed) + 1796478589 (4 passed), eslint 1796478603 (2 errors incl. new-file unused) then 1796478618 (1 known error only), sg377 re-pass 1796478624 (4 passed), tsc 1796478637 (0 errors, empty log, exit 0), build 1796478647 (1975 modules, built in 2.78s into scratch), frontend suite 1796478661 start, 32.72s, 90 passed / 634 passed, old-8 1796478698 (8 passed / 54 passed), sg377 final twice 1796478705 (4 passed + 4 passed), logs 1796478722, end health 200 at 1796478725, scratch removal 1796478741. Phase seconds: preflight 0s (health 200 start and end proves DB+storage answer at both ends), test-first ~56s, fix+PASS ~18s, eslint+tsc+build ~30s, full suite 33s, old-8 4s, final twice 4s. Total 210s at end health (well under RUN_BUDGET_S 2100s and under 1100s stop; no optional goal; no backend suite — no backend byte changes, say so).

## Changes (files only within the ceiling)

- `frontend/src/components/shell/ItemInspectorDrawer.tsx:146-158` SG-377 I59 split: (a) title/quantity/unit/condition reset only on `[current.id, current.version, current.display_name, current.quantity, current.unit, current.condition]` — never taxonomy; (b) kind choice `setCategory(isPantrySlug && currentEffectiveKind ? currentEffectiveKind : "")` only on `[current.id, current.version, currentEffectiveKind, isPantrySlug]`. Comparison proving exactness: old deps were `[current.id, current.version, current.display_name, current.kind, current.asset_type, current.quantity, current.unit, current.condition, expiryPlugin]` with inline `expiryPlugin?.categories` lookup; new (a) drops `kind/asset_type/expiryPlugin`, new (b) uses memoised `isPantrySlug/currentEffectiveKind` instead of inline `expiryPlugin` — `git diff` shows 10 insertions / 8 deletions, no other hunk.
- `frontend/src/components/shell/sg377-late-taxonomy.sg377.test.tsx:1-195` new test-first file, shapes copied from `frontend/src/sg371-effective-kind.sg371.test.tsx` (SG-322 rule): `taxonomyPantry` identical 3-category `expiry-tracker` block (`food_beverages`/`medicine_pharma`/`non_perishable`), `baseAsset()` identical id/household/display/kind/asset_type/status/qty/unit/version/created fields plus `assertions: [classificationAssertion(...)]` to use the copied assertion shape, `assertion()` + `classificationAssertion()` verbatim. Comparison proving fed-shapes: `diff` of the taxonomy block vs sg371 lines 94-108 shows same plugin_id/version/categories/date_types/units; asset fields match sg371 lines 299-315.
- `docs/worklogs/SG-377_fail.log`, `SG-377_pass.log`, `SG-377_eslint.log`, `SG-377_tsc.log`, `SG-377_build.log`, `SG-377_frontend.log`, `SG-377_sg377.log`, `SG-377_old8.log` gate logs with exact counts (see Gate).

No backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database read/write, stored files, host, provider, container or deploy bytes. No old test edited (verified by `git status` showing only the two product/test paths plus new logs). `frontend/dist` untouched (status shows no `frontend/dist` modification; build went to `output/SG-377-scratch/build` via `--outDir "$PWD/output/SG-377-scratch/build"`). No `/tmp` (every `TMPDIR` export pointed to `$PWD/output/SG-377-scratch`; `grep -r /tmp` in new test shows none). No `frontend/output/` (ls says no such file). Tree clean except `output/` (scratch removed at 1796478741; `output/` now holds only pre-existing `SG-324-scratch` + `dispatch`, never touched).

## Premises PB-1 (each established from the code; every wrong premise named — none wrong)

- Reset effect `:~148-158` confirmed: old file lines 150-158 `useEffect` set all five fields and listed `expiryPlugin` in deps — quoted in FAIL log as cause of wipe.
- `allPantryCategories` `:115` confirmed: `useMemo(() => expiryPlugin?.categories ?? [], [expiryPlugin])` — read at 1796478519.
- `currentEffectiveKind` + `isPantrySlug` `:120-127` confirmed: `current.kind ?? current.asset_type` on `[current.id, current.version, current.kind, current.asset_type]` and `.some(c.id === currentEffectiveKind)` on `[allPantryCategories, currentEffectiveKind]` — read at 1796478519.
- Old tests driving panel confirmed by listing: `drawer.test.tsx`, `ItemInspectorDrawer.sg272.test.tsx`, `ItemInspectorDrawer.sg300.test.tsx`, `panel.sg307.test.tsx`, `sg307r1-fixes.sg307r1.test.tsx`, `sg318-plain-words.sg318.test.tsx`, `sg324-p7.sg324.test.tsx`, `sg371-effective-kind.sg371.test.tsx` — all exist (ls 1796478594) and were run (old-8 gate).
- I59 named in `docs/worklogs/SG-372_audit.md:15` as queued defect — comparison of that line vs this slice's T-1 proves this slice fixes the queued item.

PB-2: no privileged operation requested; no denied privileged operation encountered (no `PB-2` STOP, `PG-PR-03` clean). PB-3 vacuity checked (see A6). PB-4 model/effort from `DISPATCH_MODEL`/`DISPATCH_EFFORT` env (quoted above; never inferred). PB-6 one commit with message `SG-377 G1: …` plus `Dispatch-ID: SG-377` trailer. PB-7 full frontend suite ran here as gate (see A4).

## G1/G2

- G1 done at `ItemInspectorDrawer.tsx:146-158` (split above). Pass example observed: type *Oat milk* then resolve taxonomy → name still *Oat milk* and kind shows *Food & beverages* (T-1 PASS log). Stop example that would fail: any typed field going back to stored value when taxonomy lands — observed in FAIL run (`Received: Milk`).
- G2 keeps, each pointed at proving test:
  - different item without unmount resets every field on `id` change → T-2 (`re-render with a different id shows the new item values`, `findByDisplayValue("Beans")` + qty 9/cans/fresh).
  - successful save (`version` change) resets to saved values → T-3 (`re-render same id at higher version shows the new name`, `findByDisplayValue("Oat milk saved")`).
  - Pantry slug shows selected once taxonomy lands → T-1 kind part (`kindControl.value` is `food_beverages`, option `Food & beverages` found).
  - older free-typed kind shows as current text with *Choose a kind* → T-4 (`drawer-kind-current` has `Hardware & Tools`, select value `""`).
  - date-clear question + classification call unchanged (SG-371 G5): product `save()` lines 294-316 untouched (diff shows no hunk there); PATCH bodies exactly as today (no `asset_type`/`kind` in PATCH — preserved from old code, proven by old `drawer.test.tsx` Title+Kind test still passing in old-8 gate).
  - focus + Escape handling unchanged (no hunk near `closeRef`/`keydown`).

Suggested shape adopted with one improvement named: (b) guards with `&& currentEffectiveKind` so an empty-string effective kind never becomes a selected value (old code `isPantry ? eff : ""` could select `""` if a category id were `""`; new code explicitly yields `""`).

## T-1–T-4 FAIL/PASS

- FAIL before (1796478571, `sg377-fail-raw.log`): T-1 FAIL — `expect(screen.getByLabelText("Title")).toHaveValue("Oat milk")` Received `Milk` (first assertion, logged in `SG-377_fail.log`); T-2 PASS before; T-3 PASS before; T-4 PASS before. Say which: only T-1 FAILs before, the three keeps PASS before as expected (they do not type before taxonomy).
- PASS after (1796478585 + 1796478589 + final twice 1796478705, `SG-377_pass.log` + `SG-377_sg377.log`): all 4 PASS, twice (run1 `Test Files 1 passed (1) | Tests 4 passed (4)`, run2 same — exact counts quoted from `grep` at 1796478713).
- Held-back promise quoted from test lines 92-95 + 104: `let resolveTaxonomy!: (value: unknown) => void;` `const taxonomyPromise = new Promise<unknown>((resolve) => { resolveTaxonomy = resolve; });` with `apiGet` returning `taxonomyPromise` for `/v1/taxonomy`, typing before resolve, then `resolveTaxonomy(taxonomyPantry)` — order certain, never a timer. No `waitFor` loop/sleep added to make T-1 pass: T-1 uses only `findByTestId` (drawer present) then synchronous `fireEvent.change`, then `resolveTaxonomy`, then `findByRole(option Food & beverages)` to observe taxonomy landing; typed-value checks are synchronous `toHaveValue`/`value` reads. If T-1 passed only by waiting it would be FAIL — it does not; FAIL run proves it fails without the fix.

## Gate G3 (PB-7 binds; full suite is this slice's gate)

- `eslint` 1796478618: `docs/worklogs/SG-377_eslint.log` shows exactly `1 problem (1 error)` — `/frontend/src/App.household-nav.test.tsx 2:10 fireEvent unused` (the one known error); new-file unused fixed by using `classificationAssertion` (interim 2-error run at 1796478603 logged the fix).
- `tsc` 1796478637: `./frontend/node_modules/.bin/tsc --noEmit --project frontend/tsconfig.json` exit 0, empty log = 0 errors (exact).
- `build` 1796478647: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-377-scratch/build"` from root, `SG-377_build.log` shows `1975 modules transformed`, `built in 2.78s`, outDir outside root not emptied (proves `output/` itself + `output/dispatch` never touched; no `frontend/output/`).
- `make frontend-test` 1796478661: `Test Files 90 passed (90)` + `Tests 634 passed (634)` (exact counts from `frontend-full-raw.log`), zero failures — `SG-377_frontend.log` keeps only those two summary lines (failure list empty). Proves zero old failures; this packet removes no behaviour so any old failure would be a product defect — none occurred, no product-code fix beyond G1 needed.
- `*sg377*` twice final: `SG-377_sg377.log` run1 + run2 both `1 passed / 4 passed` (exact).
- Eight old panel files once more by name 1796478698: `SG-377_old8.log` `Test Files 8 passed (8)` + `Tests 54 passed (54)`, files `drawer.test.tsx (18) + sg272 (4) + sg300 (2) + panel.sg307 (6) + sg307r1-fixes (4) + sg318 (10) + sg324-p7 (1) + sg371 (9) = 54` (exact sum proves all ran).
- No backend suite runs: no backend byte changed (diffstat shows only `ItemInspectorDrawer.tsx`); say so.

## Changed files

- `frontend/src/components/shell/ItemInspectorDrawer.tsx` (modified, 10+/8-).
- `frontend/src/components/shell/sg377-late-taxonomy.sg377.test.tsx` (new).
- `docs/worklogs/SG-377_fail.log`, `SG-377_pass.log`, `SG-377_eslint.log`, `SG-377_tsc.log`, `SG-377_build.log`, `SG-377_frontend.log`, `SG-377_sg377.log`, `SG-377_old8.log`, `SG-377_report.md` (new logs/report).

## UNCLEAR / REMAINING

- UNCLEAR: none — taxonomy shape, reset deps and test order all read directly from code and observed runs.
- REMAINING: none — G1/G2/G3 done, gate green, scratch removed, no optional goal taken. Rider deploy follows (no deploy in this slice; no server started; restart none).

## Acceptance (one line per criterion)

- A1: preflight ran literally with `date +%s` stamps; health 200 at 1796478515 start and 200 at 1796478725 end; phase seconds preflight 0s, full run 210s.
- A2: G1 done at `ItemInspectorDrawer.tsx:146-158` split; G2 keeps each mapped to T-2/T-3/T-1-kind/T-4 above; no wrong premise (all PB-1 confirmed).
- A3: T-1 FAIL before (Milk vs Oat milk) + T-2/T-3/T-4 PASS before, all 4 PASS after twice; logs `SG-377_fail.log`/`SG-377_pass.log`/`SG-377_sg377.log` named; held-back promise quoted above.
- A4: gate exact counts eslint 1 known, tsc 0, build 1975 modules 2.78s, suite 90/634, sg377 twice 4/4 each, old-8 8/54; zero old failures, no extra product fix.
- A5: files only within ceiling (one product + one new test + nine worklogs); no backend/migration/Docker/compose/lockfile/dep/env/DB/files/host/provider/container/deploy; no old test edited; `frontend/dist` untouched; no `/tmp`; no `frontend/output/`; tree clean except `output/` (pre-existing scratch + dispatch only); scratch `output/SG-377-scratch` removed at 1796478741 before report.
- A6: PB-3 vacuity checked — typed-field reset on taxonomy land (T-1 FAIL proves would-be failure), kind left empty (T-1 kind check), item switch keeps old text (T-2), save not showing saved name (T-3), added wait (none added — only `findBy` for taxonomy arrival), old test edited (none — `git status` proves).
- A7: verdict line below checked against every criterion above.

Verification: PASS
