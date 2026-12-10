# SG-409 report — W-c2 hidden page `/wardrobe/add`

SG-409 | model opencode-go/muse-spark-1.3-contributor effort xhigh (from DISPATCH_MODEL/DISPATCH_EFFORT) | workdir /home/andrei/StorageGenie | remote origin git@github.com:Andovol/StorageGenie.git | BASE ref origin/automation resolved 8323acc7 (G0 pair 8323acc7/8323acc7; origin unchanged) | WORK_HEAD c6165228 pre-report (the note carries the report commit). Engine ≈1447s vs ≈800s: G0 ≈176s (stamp 1796939880), G7 tests+FAIL ≈181s, G1–G5 build ≈292s, fix loop (stub/rounding/mock-loop) ≈535s, commits ≈18s, G8 gate ≈204s, report rest. Health 200 at start and end (only port-8003 use).

## Changes (file:line)
- `frontend/src/api/client.ts:181-216`: `UploadEvidenceError(status)` (same message as today's `parseRfc9457` at old :192-193); `uploadEvidence` throws it (`:203`); new `fetchWardrobePalette()` (`:212`) → `{notFound:true}` on 404, throws otherwise. No other caller behaviour changed.
- `frontend/src/App.tsx:7,192`: one import + one `<Route path="/wardrobe/add">`; `NAV_DESTINATIONS` untouched, no link.
- `frontend/src/routes/WardrobeAddPage.tsx`: probe Loading (`:73`), 404 `Page not found` + `Back to catalog` (`:81-85`), error alert + `Try again` (`:92-105`), OK `Add clothing` + picker; household branches mirror CapturePage (`:43-63`); upload maps 413/422/other (`:119-121`); `Uploading…` (`:153`); thumb error (`:177`); holds `{evidence_id, crop}` (`:126`), shows no numbers.
- `frontend/src/components/wardrobe/CropBox.tsx`: `Crop` + props `src/value/onChange` (+optional `onError`); live `getBoundingClientRect` per move (`:62`), capture-guarded (`:76`), up+cancel end (`:141`), `draggable={false}` + `dragstart` prevention (`:211,219`), `touchAction:none` (`:212,241`); `normalizeRect` rounds x/y nearest then w/h down, caps `1−x/1−y` (`:36-53`); keyboard area + 4 corner buttons (`Add crop`→`{0.1,0.1,0.8,0.8}`, arrows 0.01/Shift 0.1, `Use whole photo`→null) (`:147-206,278,287`); `.focus-ring` + `sg-paper-control` reused.
- `frontend/src/theme/tokens.css:474-493`: only addition — `.sg409-crop-handle` 24px, 44px on coarse pointers (targets need a hit area; the file input reuses the existing `input[type=file]` rule, focus reuses `.focus-ring`). No DESIGN.md in repo; values are tokens.css Midnight, Instrument Sans, square corners.
- Tests: `frontend/src/routes/sg409-wardrobe-add.sg409.test.tsx` (T1–T6,T14,T15 + 2 household), `frontend/src/components/wardrobe/CropBox.sg409.test.tsx` (T7–T13; stubs `PointerEvent`-as-`MouseEvent` + `setPointerCapture` no-ops inside the file), `backend/tests/test_sg409_exif_thumbnail.py` (`:78-99`).

## Premises (confirmed unless noted)
- 404 while switch off (`wardrobe.py:20-22`), palette shape `:52`, evidence body `:105-112`, thumb EXIF emptied (`evidence_service.py:158`): confirmed. Upload message shape (`client.ts:192-193`): confirmed, preserved. 413/422 carry `detail`: confirmed (`evidence.py:86-89`). 384×512 + tagless + red-top derivation: confirmed by the passing backend test. jsdom lacks PointerEvent/capture: confirmed (stub named in file).

## Gate
- eslint changed files exit 0; whole tree only the known `App.household-nav.test.tsx` error. Build into scratch exit 0 (tsc+vite).
- `*sg409*` twice: 2 files / 20 tests pass. Full suite: 93 files / 659 passed, 0 failed → measured base 91/639 (matches expected). Old failures: none.
- Backend `test_sg409_exif_thumbnail` + `test_evidence_upload`: 31 passed. `ruff check`: clean. No backend product bytes.

## A6 (PB-3: each failure's catcher)
- menu link: page-test:181. Wardrobe word on 404: :119-123. upload control on 404: :125. blob picture: :224-225. crop outside: crop-test:103-108. sum>1: :107-108,:117-118,:127. crop<0.05: :105-106,:134. stale rect: :166 (cached gives w=h=0.75). drag before load: :212. stuck after cancel: :226. crop kept: page-test:298-299. changed message: :311-313. thumb not upright: backend-test:93-99. All proven.

## Verdict lines
- A1: preflight literal ran; health 200→200; stamps quoted; scratch-only; no deploy. A2: G1–G6 done above; premises named. A3: FAIL was import errors (page file: missing `routes/WardrobeAddPage.tsx`; crop file: missing `components/wardrobe/CropBox.tsx`) + backend PASS-as-finding; all PASS twice after. A4: counts exact above; zero old failures; lint/build clean. A5: diff ceiling holds (5 product + 2 page-test + 1 backend-test + 8 worklogs); no dep/lockfile/backend-product/migration/env/live/stored/host/container/deploy bytes; no old test edited; no /tmp; no frontend/output; scratch removal shown at close. A6: every check caught above. A7: G0 pair quoted; receipt carries Work-HEAD.
- Contract line as received: none (no contract folder read; this lane denies it). Packet records 0.75.1. UNCLEAR: none. REMAINING: none.

Verification: PASS
