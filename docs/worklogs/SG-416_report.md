# SG-416 W-d2 viewer — report. Model `opencode-go/muse-spark-1.3-contributor`, effort `xhigh` (DISPATCH_MODEL/EFFORT); workdir `/home/andrei/StorageGenie`; remote `git@github.com:Andovol/StorageGenie`; BASE `origin/automation` resolved `b12aabd`; WORK-HEAD `384ef02` (code head; report commit in receipt). Engine ≈564s vs ≈550 (no stop-rule fire). Phases: G0 ≈108s (stamps 1797076500→1797076608), G7 ≈136s (→1797076744, FAIL at 1797076673), G1 ≈13s (→1797076757), G2–G4 ≈87s (→1797076844), PASS twice ≈50s (→1797076894), commits ≈13s (→1797076907), G8 ≈93s (→1797077010).

Design values, said once: this repo has no `DESIGN.md`; values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners. `lang/frontend.md` binds (rendered UI, `PG-SC-16`); screenshots are not part of this slice.

Changes (exact file and line): `cropView.ts` new — `cropViewRaw` :32, `cropView` :54; `caption.ts` new — `garmentCaption` :11; `WardrobeViewerPage.tsx` new (probe/garment/people effects, plain vs item not-found, crop box, toggle, dl, actions); `client.ts` — `sources?`/`version?` :300-301, `FetchGarmentResult`+`fetchGarment` :314-341 (additions only); `App.tsx` — import :9, `<Route path="/wardrobe/:id">` :198 (`NAV_DESTINATIONS` unchanged); `WardrobeGalleryPage.tsx` — caption import :23, I110 headings :192 and :201 (link :251 stays). `tokens.css` unchanged — every colour uses existing roles (paper/ink/line/tile/muted-foreground/link), so no addition was needed.

Premises (each confirmed by file and line): garment shape + `sources` keys `services/wardrobe.py:160-198` (keys :171-184, dict :186-198) — CONFIRMED; `user` source for W-c writes `:238` (via `upsert_assertion` default) — CONFIRMED; 404 details `Not Found` `wardrobe.py:20-22`, `Garment not found` `wardrobe.py:98` + `services:540-551`, `Household not found` `services:543` — all CONFIRMED; `apiGet` status-less `client.ts:46-50` — CONFIRMED (plain `Error`, hence `fetchGarment`); gallery caption rule `WardrobeGalleryPage.tsx:25-30` (pre-move) — CONFIRMED, moved byte-identical; `partLabel` `parts.ts:16`, `paletteLabel/Fill` `palette.ts:29,34`, tile frame `cropFrame.ts` — CONFIRMED; I110 lines `:199`/`:208` (pre-fix `Add clothing`) — CONFIRMED, fixed; worked numbers — CONFIRMED by T1 (`cropView.sg416.test.ts:11`).

Gate: eslint changed files clean; whole-tree only the known `App.household-nav.test.tsx` error; build into scratch OK (3.05s, tsc clean); `make frontend-test` 99 files / 710 tests pass (= 97/697 + 2 files/13 tests, exact); named sg416+sg414+sg411+sg409 files 8/71 pass twice; SG-409/411/414 suites untouched and green — zero old failures, so no file/test/line list is owed.

FAIL→PASS: FAIL log `SG-416_fail.log` — both new files failed collection (missing `./cropView`, `../components/wardrobe/cropView` imports); T13 failed there only via the file-level import error while its assertion already held per SG-414 T9 (guard passes before — said). PASS log `SG-416_pass.log` — 13/13 twice; jsdom kept `style.aspectRatio` (`0.75`) and `style.maxWidth` (contains `480px`), both asserted strictly in T7 alongside `data-aspect`.

`PB-3` catches (test:line): stretched/cut crop — T2 (`cropView.sg416.test.ts:47`) + T7 geometry (`sg416…:230`); gap at edge — T2 `left+width≥100` asserts; garment request with switch off — T4 calls `===0` (`:138`); Wardrobe word on not-found — six-word loops T4 `:138`/T5 `:156`; 404-as-error / 500-as-not-found — T5 views vs T6 alerts (`:188`); menu link to Wardrobe — T13 (`:416`); image request without photo — T9 no-`img` (`:322`); broken image left showing — T11 (`:375`); source line without source — T7 `dd[0]/dd[1]` exclusion + count 5 (`:230`); missing Not set/Unassigned — T9 (`:322`); colour-only-as-fill — T7/T9 text plus `aria-hidden` swatch; changed gallery caption — SG-414 T5 green unchanged; I110 relapse — T12 (`:394`). Unproven: rendered pixel sizes/positions at 375/1440 px, the 480px/70vh bounds, 44×44 targets, `:focus-visible` — values asserted as set; W-e shots prove them.

`/wardrobe/<id>/edit` (W-d4 builds it) matches no route today: the app shows the shell (nav) with empty route content. `UNCLEAR`: none. `REMAINING`: rider deploys each app-changing slice (none here — no deploy per packet).

A1: preflight literal, health 200 start+end (1797077036), phases in seconds above. A2: changes+premises as above. A3: FAIL named (T13 guard noted), PASS 13/13 twice. A4: gate counts exact, zero old failures, lint/build OK. A5: `git diff --stat origin/automation..HEAD` quoted below; ceiling kept; scratch removed by exact path (shown); status clean. A6: catches mapped, unproven named. A7: publish block run as quoted; hashes equal (receipt). Verification: PASS.

```
git diff --stat origin/automation..HEAD
 docs/worklogs/SG-416_fail.log                      |   7 +
 docs/worklogs/SG-416_pass.log                      |   6 +
 frontend/src/App.tsx                               |   3 +
 frontend/src/api/client.ts                         |  34 ++
 frontend/src/components/wardrobe/caption.ts        |  16 +
 .../src/components/wardrobe/cropView.sg416.test.ts |  86 ++++
 frontend/src/components/wardrobe/cropView.ts       |  67 +++
 frontend/src/routes/WardrobeGalleryPage.tsx        |  13 +-
 frontend/src/routes/WardrobeViewerPage.tsx         | 493 +++++++++++++++++++++
 .../routes/sg416-wardrobe-viewer.sg416.test.tsx    | 438 ++++++++++++++++++
 10 files changed, 1153 insertions(+), 10 deletions(-)
```
