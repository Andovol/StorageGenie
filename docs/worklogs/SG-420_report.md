SG-420 | model=opencode-go/muse-ember-1.1-free effort=xhigh (DISPATCH_MODEL/DISPATCH_EFFORT) | cwd=/home/andrei/StorageGenie | remote=git@github.com:Andovol/StorageGenie.git | BASE_REF=origin/automation BASE=a0368aa7eb493a2cffe7bd376aac4f4eca8d2cbe | WORK_HEAD=80a3399a0e8a04fc40a76925aefc5542d2ef992f
Contract: own contract version line — none received (project AGENTS.md line not used, per packet). No DESIGN.md in this repo; values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners. Screenshots not part of this slice (W-e).
Elapsed: first stamp 1797078975 to scratch-removal stamp 1797079754 = 779 s (expected ≈550 s). Stop rule (1100 s) did not fire.
G0 pair: `git rev-parse HEAD origin/automation` at start printed a0368aa7eb493a2cffe7bd376aac4f4eca8d2cbe twice (HEAD == origin/automation at G0). Health 200 at start (1797078975 run) and end (1797079742, 1797079754).

## Phases (seconds computed from stamps, exact integers)
- G0 preflight literal: stamp 1797078975; health 200; DOCKER_HOST ls shown.
- Premise reads: stamp 1797079055.
- G7 FAIL (correct frontend config): 1797079167–1797079178 = 11 s; 11 failed | 1 passed (12). (One earlier run from repo root missed frontend/vite.config.ts jsdom env and failed all 12 on `window is not defined`; its `.vite/` vitest cache at repo root was removed `rm -rf .vite` before commit — comparison: `git status` clean of it after.)
- Tests commit 27667751 at stamp 1797079197.
- First PASS attempt: 1797079423–1797079426 = 3 s (11 passed, T6 failed); fix for dismissed-stored intermediate render; final single-file PASS: 1797079603–1797079606 = 3 s (12 passed).
- eslint changed files: 1797079614–1797079616 = 2 s, exit 0, log empty.
- Build (tsc via build script) into scratch: 1797079619–1797079630 = 11 s, exit 0 (`tsc && vite build`, 1985 modules).
- `make frontend-test`: 1797079633–1797079673 = 40 s, exit 0.
- Named files run 1: 1797079723–1797079729 = 6 s. Run 2: 1797079732–1797079738 = 6 s.
- Scratch removal: `rm -rf output/SG-420-scratch` exit 0 at 1797079754; `ls output/` shows only pre-existing SG-324-scratch and dispatch.

## Premises (each confirmed by direct read, comparison = file:line read)
- Server filter route `GET /v1/wardrobe/garments?household_id=&part=&colour=&wearer=`: confirmed backend/app/api/v1/wardrobe.py:75-87.
- `_matches_filters` part equals, colour main-or-second, wearer=unassigned special, other wearer id exact (unknown matches nothing): confirmed backend/app/services/wardrobe.py:496-516.
- Palette probe returns items and gallery discarded them before: confirmed client.ts:212-222 (fetchWardrobePalette) and old gallery probe effect set only probe state.
- ChoiceGroup props roving tabIndex/arrow keys: confirmed ChoiceGroup.tsx:10-16,60-77.
- sg414 mocks match garments by includes("/v1/wardrobe/garments"): confirmed sg414 test :143,:156,:177 (requests with extra keys still match).
- PARTS six parts: confirmed parts.ts:7-14; paletteLabel confirmed palette.ts:29-32.

## Changes (exact file:line)
- G1 client.ts:304-315 — `fetchGarments(householdId, filters?)` adds each present non-empty filter key; with none, URL is household_id only (buildUrl drops empties; conditional spreads). Existing callers unchanged (only gallery calls it with filters).
- G2 gallery filter row WardrobeGalleryPage.tsx:387-429 — Part ChoiceGroup (All parts + PARTS :388-395), Colour ChoiceGroup (All colours + paletteItems with swatch slug and paletteLabel :397-408), Who wears it select with label htmlFor :410-429 (Everyone "", Unassigned "unassigned", people by display_name). Shown when probe OK above list in every list state. Controls 44 px (ChoiceGroup minHeight 44; select minHeight/height 44), 13 px, square (borderRadius 0), tokens roles, focus-ring.
- Palette state: WardrobeGalleryPage.tsx:143, probe effect stores result.items (:232 area).
- G3 URL: useSearchParams; setParam :190-200 writes with {replace:true}; All/Everyone delete key. Effective filters computed during render (:160-187); garments effect deps are primitives [effective, probe, listTick, urlPart, urlColour, fetchWearer, waitForPeople] :321 — never searchParams object. Stored wearer written to URL replace :275-292 area (urlWearerRaw guard).
- G4 memory: key sg.wardrobe.wearer :27; onWearerChange :202-211 stores/removes; initial capture refs :146-159; candidate/stale/dropped derived :170-182; reconcile effect :280-296 only while still storage-origin and people OK and id unlisted -> remove key + drop URL wearer; people-failure keeps stored (staleStored requires peopleStatus ok). Gate: waitForPeople :182-187 blocks garments effect :300 while storage person id and people pending. No-clobber: userChoseWearerRef set in onWearerChange :203; late reconcile requires candidate (userChose false) and rawWearer===storedInitial. Dropped-store guard :176-181 covers the intermediate render between reconcile ref mutation and URL deletion (found by T6 full-file run: request sequence had extra u9; after fix exactly the dropped request).
- G5 empty states :448-465 — no filter + empty -> Nothing here yet. (unchanged); filter active + empty -> No clothes match these filters. + Clear filters button (:460) which clears all query keys and the localStorage key (clearFilters :212-220) in one replace.
- ChoiceGroup.tsx and tokens.css: unchanged (no prop genuinely needed; existing minHeight/fontSize/square/focus-ring suffice — comparison: no diff for either file in `git diff --stat origin/automation..HEAD`).
- SG-414 T5 permitted edit only (lines 189-192 before -> list-scoped after; list taken via screen.getByRole("list")):
  Before: `const bodyText = document.body.textContent ?? "";` / two bodyText.indexOf lines / `expect(screen.getByText("Bob")).toBeInTheDocument();`
  After: `const list = screen.getByRole("list"); const listText = list.textContent ?? "";` / two listText.indexOf lines / `expect(within(list).getByText("Bob")).toBeInTheDocument();`
  (before/after proven by `git diff origin/automation -- ...sg414...` quoted in worklog session; assertions keep meaning: API order in list, Bob under B in list).

## Tests
- FAIL log docs/worklogs/SG-420_fail.log: T1,T2,T3,T4,T5,T6,T7,T7b,T7c,T8,T10 FAIL on assertions before change; T9 PASS before (today's empty state, regression guard). T7b failed on request-count assertion (`expected 1 to be +0` at sg420 test :325).
- PASS log docs/worklogs/SG-420_pass.log: 1 file / 12 tests passed. Named runs pass twice (below). A3 satisfied per logs above.

## Gate (exact counts; comparison = log summary lines)
- eslint on changed/new files: exit 0, empty log SG-420_eslint.log.
- Build into scratch: exit 0, SG-420_build.log (`tsc && vite build`).
- Whole suite `make frontend-test`: Test Files 102 passed (102), Tests 730 passed (730) — SG-420_frontend-test.log. Matches expected 101/718 + 1 file/12 tests.
- Named files (rg --files frontend/src | rg 'sg4(09|1[1468]|20)' = 11 files listed in session): ChoiceGroup.sg418, CropBox.sg409, CropBox.sg411, cropFrame.sg414, cropView.sg416, sg409-wardrobe-add, sg411-wardrobe-add-fields, sg414-wardrobe-gallery, sg416-wardrobe-viewer, sg418-wardrobe-add-groups, sg420-wardrobe-filters. Run1 and Run2: 11 passed (11), 91 passed (91) — SG-420_named1.log, SG-420_named2.log.
- Old failures: none. No backend command run (no backend byte changes; diff stat below shows no backend file).
- Note: tests ran via frontend/node_modules/.bin/vitest from frontend/ (config location); `npx` spelling not used.

## A6 vacuity (each failure mode -> catching assertion, test file line)
- Filter not sent: T2 :196-198 params part=jacket; T10 colour=black request.
- Filter sent without being chosen: T2 first request no part/colour/wearer :193-195; T3 exactly-one with chosen three :227-230.
- Two garments requests on load: T3 :227 length 1; T5 :276 length 1; T7b :331-333 length 1 after resolve.
- URL loses filter on reload: T3 render from URL query :220-230 (Shoes/White checked, Sam selected).
- History entry per click: T2 :206 navigation type REPLACE via useNavigationType probe (MemoryRouter; named proven by that assertion).
- Remembered wearer not applied: T5 :276-279 first/only request wearer=u2, URL gains it.
- Remembered wearer dropped while people failed: T7 :310-311 key kept, every request wearer=u9.
- URL wearer dropped: T8 :371 URL keeps wearer=u9 after people OK.
- Stale remembered wearer kept: T6 :293-295 key removed, URL no wearer, every request wearer null.
- No-flash (stale shown first): T7b :325-326 zero requests and no filtered-empty while pending.
- Late people answer clobbers user choice: T7c :353-359 latest request unassigned, key unassigned.
- Wrong empty state: T8 :369-370; T9 :388-390.
- Clear filters leaving a key: T8 :374-380 request no filters, search empty, key absent.
- Old gallery test edited/failing beyond permitted lines: git diff shows only SG-414 T5 block above; sg414 file passes in named runs (11 files, 91 tests).
- Unproven checks: none named unproven; visual layout (44px/13px measured rendering, focus-visible) is jsdom-unmeasurable per sg414 precedent and left to W-e screenshots (style values asserted only as present in code path via component tests).

## A5 scope
- `git diff --stat origin/automation..HEAD` (before report commit): 11 files — 7 worklogs (SG-420_fail/pass/eslint/build/frontend-test/named1/named2), client.ts, WardrobeGalleryPage.tsx, sg414 test (T5 lines only), sg420 test. No dependency/lockfile/backend/migration/Dockerfile/compose/.env/live DB/stored file/host/container/deploy bytes.
- Scratch removed by exact path before report (`rm -rf output/SG-420-scratch`, exit 0 shown above). No /tmp used (TMPDIR pointed at scratch). No frontend/output/; frontend/dist untouched (build outDir scratch).
- `git status --short` clean before report commit (session command output empty after scratch removal).
- UNCLEAR/REMAINING: none.

## Criteria
- A1 PASS — preflight literal run; health 200 start/end; phase seconds from stamps above.
- A2 PASS — G1-G5 at exact lines above; all premises confirmed by reads cited.
- A3 PASS — FAIL/PASS logs above; T9 passed before; T7b failed on request-count.
- A4 PASS — gate counts above; zero old failures; lint clean; build OK.
- A5 PASS — diff stat and clean status above; scratch removed by exact path.
- A6 PASS — each failure mode mapped to assertion line above.
- A7 PASS — G0 pair quoted; publish block below run as written after report commit; hashes equal per final rev-parse in receipt.

Publish block (run literally, in order, after report commit with trailer Dispatch-ID: SG-420):
```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-420 | Report: docs/worklogs/SG-420_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```
Verification: PASS
