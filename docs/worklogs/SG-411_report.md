# SG-411 W-c3 report — fields, save, Saved + Add another; I105 edge minimum

SG-411 | model `opencode-go/muse-spark-1.3-contributor` effort `xhigh` (DISPATCH_MODEL/DISPATCH_EFFORT) | workdir `/home/andrei/StorageGenie` | remote `git@github.com:Andovol/StorageGenie.git` | BASE ref `origin/automation`, resolved commit `6ae6b82fae43c36c81548592d6fccd03dbb63fdf` | WORK_HEAD pre-report `39bdcc9a` (report commit in receipt note). Engine ~450s vs ≈900s expected. G0 1797006258-1797006289. G7 tests+FAIL 1797006362-1797006452. G6+G1-G5 1797006452-1797006555. Commits 1797006566-1797006572. G8 1797006577-1797006688. Report 1797006690-1797006740. Stop rule never fired. No backend byte; no server started; no spend; health 200 start+end (1797006258, 1797006688).

Rendered UI, `lang/frontend.md` binds (PG-SC-16); this repo has no `DESIGN.md` — values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

Changes (file:line): `routes/WardrobeAddPage.tsx` (full form G1-G5: fields ~230-340, save ~200-228, saved ~150-180); `components/wardrobe/palette.ts` (new, fills+labels); `api/client.ts` (+`fetchHouseholdUsers`, `createGarment`, `WardrobeSaveError` ~223-270, no existing behaviour changed); `components/wardrobe/CropBox.tsx` G6 `normalizeRect` ~36-62 (origin-back fix); tests new `routes/sg411-...test.tsx`, `components/wardrobe/CropBox.sg411.test.tsx`; old `sg409-...test.tsx` only +6 `if (.../users...) return okJson([]);` branches before other branches (T2/T3/T4/T5/T6/T14 mocks). Reused `sg-paper-control` (`tokens.css:309`) for part chips, None, inputs, select, Save — named. No `tokens.css` change (swatches inline fill + `var(--border)` border).

Premises confirmed: `GarmentCreate` keys part/colour/colour2/size/wearer_id/display_name/evidence_id/crop (`wardrobe.py:28-36`); 422s `size too long` (:148), `unknown wearer` (:155), `unknown evidence` (:77,80), `evidence is not an image` (:82), `invalid crop` (:60-70); 404 `Not Found` switch (:20-22), `Household not found` (:248); users JSON array of `UserOut` (`users.py:12`, `schemas/user.py:11-17`); palette `{"items"}` (`wardrobe.py:52`); evidence 201 shape (`evidence.py:105-112`); garment 201 (`services/wardrobe.py:187-198`); stub range `CropBox.sg409.test.tsx:6-23`; `MAX_SIZE_CHARS` 12 (`services/wardrobe.py:48`); parts `asset_kind.py:19-24`, no parts endpoint (hence hard-coded with comment).

Crop paths producing a crop (`CropBox.tsx`): draw `onChange(normalizeRect…)` :128; move direct :136; resize pointer `normalizeRect` :153; area keyboard direct :173; corner keyboard `normalizeRect` :215; `Add crop` fixed :299; `Use whole photo` null :290. Invariant `0≤x,y; w,h≥0.05-1e-9; x+w,y+h≤1+1e-9` asserted on every `onChange` call in T11-T14.

Gate: eslint changed files clean (whole-tree only known `App.household-nav.test.tsx` fireEvent error); build into scratch OK (1978 modules, tsc clean); `*sg411*` twice 2 files/25 passed; `*sg409*` twice 2 files/20 passed; full `make frontend-test` 95 files/684 passed = 93/659 (SG-409 gate) + 2 files/25 tests, 0 failed. Old failures: none.

PB-3 vacuity (assertion → test): 404 field leak → T8-404 `input[type=file]` null + no-words; hard-coded colours → T1 exact order from API; unknown dropped → T1 `Teal`; swatch no text → T1 `getByRole(radio,{name})`; null/empty key → T4 deep-equal; untrimmed → T3 deep-equal trimmed; save w/o photo/part/colour → T2 disabled+hint; double POST → T5 one POST; lost value → T7 `aria-checked`/inputs/img kept; server text → T7/T8 exact sentences; refetch on Add another → T6 counts unchanged; focus → T6 `activeElement`; crop <0.05/past edge → T11/T12 invariant. All proven.

Changed: the 7 files above + `docs/worklogs/SG-411*`; pre-report `git diff --stat origin/automation..HEAD` = 2 commits (G7 tests; G1-G6) touching only ceiling files; plus this report + gate logs + 1-line lint `const` fix (same test file). No dep/lockfile/backend/migration/`.env`/data/host/container/deploy bytes; no `/tmp`; no `frontend/output/`; scratch removed by exact path `rm -rf output/SG-411-scratch` (shown in close); `git status --short` shows only this slice's files + pre-existing untracked `output/` (old `SG-324-scratch` leftover, untouched, `output/dispatch` ignored).

Contract version line as received: I received none. (Lane denies the contract folder; no attempt made; denial expected, not a STOP.)

UNCLEAR: none. REMAINING: rider follows (no deploy this slice).

A1 Preflight literal + health 200/200 + stamps above. A2 G1-G6 + premises above with lines. A3 FAIL 22 failed/3 passed (T13/T14 PASS-before as expected, I105), all PASS after twice. A4 gate counts exact, lint/build OK. A5 ceiling + stat as above. A6 vacuity mapped test-by-test. A7 rev-parse pair `6ae6b82f… 6ae6b82f…` at G0 (equal, pre-work); receipt carries post-report pair.

Verification: PASS
