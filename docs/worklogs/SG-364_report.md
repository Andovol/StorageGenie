SG-364 | model: opencode-go/muse-spark-1.3-contributor (from DISPATCH_MODEL) | effort: xhigh (from DISPATCH_EFFORT) | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `6539f564f6bc7c97f44a64d94f26dec747a7e192` (quoted from `git rev-parse origin/automation`; ref requested and commit resolved, two fields) | WORK_HEAD: `6539f564f6bc7c97f44a64d94f26dec747a7e192` (HEAD == BASE before the report commit; the report commit hash is quoted with the push output below).

Contract: the packet records `0.70.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — saying exactly that, never the project file's line.

Values: `lang/frontend.md` binds (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners.

Elapsed: 856 s from `date +%s` start `1796222786` to scratch-removed `1796223642`. Phases: G0 preflight `1796222786`–`1796222789` (3 s, health 200 start); premises/tests `1796222797`–`1796223196` (FAIL 9/9); fixes `1796223205`–`1796223334` (PASS 9/9, twice `1796223340`); gate `1796223351`–`1796223620` (eslint/tsc/build/frontend-test/sg363-twice); cleanup/report `1796223635`–`1796223661`. Health 200 at start (`1796222789`) and end (`1796223542`).

Premises (PB-1, each established from code):
- I44 CONFIRMED, with correction: at 375 the wrapping Add item outside the catalog is the legacy nav `frontend/src/App.tsx:153-175` (`showImport = pathname !== "/"`), not `AppHeader`. `AppHeader` (`frontend/src/components/shell/AppHeader.tsx:81-101`) renders only on the catalog via `AppShell` (`CatalogPage.tsx:331`, "the catalog is the only AppShell user"). Both declared no `white-space`, so both wrapped; both fixed with `nowrap`.
- I45 CONFIRMED: `AssetForm.tsx:270,295,303,307,311` `borderRadius: 6`, drop zone `:326` `8`, warning `:392` `6`, submit `:428` `6` with `padding "10px 16px"` and no `minHeight`; `CapturePage.tsx:55` `style={CONTROL_STYLE}` (`padding "4px 10px"`, no `minHeight`, ~26 px at 375).
- I46 CONFIRMED: native date inputs with no app words on add (`AssetForm.tsx:289-295`) and review card (`CandidateCard.tsx:131`); item page already shows words (`AssetDetailPage.tsx:719` `previewWords`, `:756` `pack-date-words`).
- I47 CONFIRMED: `ProductGrid.tsx:124-129` `data-testid="table-scroll"` with `overflowX: "auto"`, no `tabIndex`, no cue.
- I48 CONFIRMED: `AssetDetailPage.tsx:1684-1685` lone `<h3>Use it up</h3>` over Edit; SG-351 removed buttons only.
- I49 CONFIRMED: `AssetDetailPage.tsx:351` source words, rendered near `:1825` under every Details statement.
- I50 CONFIRMED: 12 px at `AssetDetailPage.tsx:760` (Date type label), `:768` (Date type select), `:1825` (Details muted).
- I51 CONFIRMED: `AssetDetailPage.tsx:1775-1776` → `EvidenceGallery.tsx:20-22` `<a>` with only `<img>`, no visible text (empty link on dark).

Changes (frontend only, one commit per goal squashed as one slice commit; message `SG-364 G1-G8: stage C tail`):
- G1 (`AppHeader.tsx:97`, `App.tsx:170`): both Add item links add `whiteSpace: "nowrap"`; kept `minHeight: 44`, name `Add item`, icon + label (chose nowrap over hiding, so one way in stays visible at every width). Catalog header not regressed (same component, same min-height).
- G2 (`AssetForm.tsx:270,295,304,308,312,327,392,429`, `CapturePage.tsx:55`): every `borderRadius` on `AssetForm.tsx` → `0` (8 spots: 7×6 + 1×8); submit adds `minHeight: 44`; Add several `style={{...CONTROL_STYLE, minHeight: 44}}` (CONTROL_STYLE already `borderRadius: 0`).
- G3 (`AssetForm.tsx:297`, `CandidateCard.tsx:130-134`): beside each date input show `formatUseByDate(value) || "No date"` (`No date` when empty), `text-muted-foreground`, `fontSize: 13`, `data-testid="add-date-words"` / `"candidate-date-words"`, derived from state so it updates as the date changes. Input value and every payload stay `YYYY-MM-DD` (checked: `dateInput.value === "2027-06-20"`, Accept sends `{expiry_date: "2027-06-20"}`).
- G4 (`ProductGrid.tsx:1,119-158`): region gains `tabIndex={0}` + `ref`; one-line note `Swipe for more` (`data-testid="table-scroll-cue"`, muted 13 px) shows only when `scrollWidth > clientWidth + 1` and not scrolled to end (`scrollLeft + clientWidth >= scrollWidth - 1` hides), via `scroll` + `resize` listeners. Chose the text note over an edge fade because it needs no extra theme work and reads aloud — matching the app's plain-words style.
- G5 (`AssetDetailPage.tsx:1684-1689`): removed the `Use it up` heading and its `aria-label` (section keeps no label); inner gone/`Put back` stays; `Edit name and amount` untouched in its own section below.
- G6 (`AssetDetailPage.tsx:1826`): Details muted shows source word only when `a.source_type !== "user"`; user lines show no `You entered`. `extraction` keeps `Photo read` (13 px). Pass: three user lines → no `You entered`; stop: imported line keeps its word (checked via extraction).
- G7 (`AssetDetailPage.tsx:760,768,1825`): Date type label, Date type select, Details muted → `fontSize: 13`. Grep for `fontSize: 12`/`11` in `AssetDetailPage.tsx` now returns none (was exactly those three; list done).
- G8 (`EvidenceGallery.tsx:27-67`): every link carries visible text (`e.original_filename || "Photo"` in a `text-link` 13 px span) with `text-link` colour + underline; `borderRadius` 6→0; none renders an empty `<a>`. Token pairs from `tokens.css`: light `--link 222.2 37.4% 19.4%` on `--paper 45 14.3% 94.5%` = 12.74:1; dark `--link 222.1 50.5% 81.8%` on `--paper 222.9 16.3% 8.4%` = 10.90:1 (computed HSL→RGB→luminance→contrast; both ≥ 4.5:1).

Tests first: new `frontend/src/sg363-stage-c-tail.sg363.test.tsx` (fed API shapes from `api/types.ts` + `*.sg356`/`AssetDetailPage` mocks, SG-322), 9 tests. FAIL run 9 failed (log `docs/worklogs/SG-364_fail.log`): T-G1 `expected '' to be 'nowrap'`; T-G2 `expected ['INPUT:6px',…] to deeply equal []`; T-G3 add `Unable to find No date`, review `Unable to find 20 Jun 2027` (computed via `formatUseByDate` in test, never hand-written); T-G4 `expected '-1' to be '0'`; T-G5 `expected <h3> to be null`; T-G6 `Found multiple You entered`; T-G7 `expected '12px' to be '13px'`; T-G8 `expected '' not to be ''`. PASS run 9 passed, twice (`docs/worklogs/SG-364_pass.log`, `SG-364_sg363-twice.log` run1+run2 9/9).

Gate (G9, backend untouched so no `make backend-test`):
- `eslint`: 1 error, only known `App.household-nav.test.tsx:2:10 'fireEvent' unused` (`docs/worklogs/SG-364_eslint.log`).
- `tsc --noEmit`: pass, no output (`SG-364_tsc.log` empty).
- build `npm --prefix frontend run build -- --outDir "$PWD/output/SG-364-scratch/build"` from root: pass, 1975 modules, `✓ built in ~3 s` (`SG-364_build.log`).
- `make frontend-test`: 88 files, 618 tests — 3 failed files, 4 failed tests, 614 passed (`SG-364_frontend-test.log` failure list + summary only).
- `*sg363*` twice: 9/9 + 9/9.
Old failures (not fixed per slice rule; all `expected`, zero `unexpected`):
- `src/routes/AssetDetailPage.sg272.test.tsx > a live item offers the three reasons; Used up marks it gone` — first assertion `Unable to find region "Use it up"` — `expected: asserts the old behaviour (Use it up heading/region which G5 removed)`.
- `src/routes/AssetDetailPage.sg272.test.tsx > a gone item reads Gone with Put back and never a raw state name` — same first assertion — `expected: asserts the old behaviour (G5 removed it)`.
- `src/routes/AssetDetailPage.sg351.test.tsx > T-G3: Thrown away in pack B editor marks pack B only; More has no live gone buttons; gone keeps Put back` — first assertion `Unable to find region "Use it up"` — `expected: asserts the old behaviour (G5 removed it)`.
- `src/routes/AssetDetailPage.sg352.test.tsx > T-G2: no table, Amount statement with source beneath, no dash cells` — first assertion `Unable to find /You entered/` — `expected: asserts the old behaviour (per-line You entered·Kept which G6 removed)`.

Changed files: `frontend/src/components/shell/AppHeader.tsx`, `frontend/src/App.tsx` (Add item link only), `frontend/src/components/AssetForm.tsx`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/components/CandidateCard.tsx`, `frontend/src/components/catalog/ProductGrid.tsx`, `frontend/src/routes/AssetDetailPage.tsx`, `frontend/src/components/EvidenceGallery.tsx`, new `frontend/src/sg363-stage-c-tail.sg363.test.tsx`, plus `docs/worklogs/SG-364_*.log`. No backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live DB, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched (pre-existing, git-clean); no `/tmp`; no `frontend/output/`; tree clean except `output/` (only `SG-324-scratch`, `dispatch` remain); scratch `output/SG-364-scratch` removed before report.

PB-3 vacuity (a failure would look like): Add item on two lines (T-G1 nowrap), a rounded add-page corner (T-G2 borderRadius), a 26 px or 40 px button (T-G2 minHeight), a date in browser order alone (T-G3 words + `queryByText("06/20/2027")` null), a payload date not `YYYY-MM-DD` (T-G3 Accept sends `2027-06-20`), a cut table with no cue (T-G4 cue), a lone `Use it up` (T-G5), `You entered` under user lines (T-G6), a 12 px label (T-G7), an empty link (T-G8), an old test edited (git shows none). Checked all.

Screens (no browser on lane; how a browser reaches each):
- s15 any non-catalog header at 375: open `/pantry` (or `/inbox`, `/settings`) at 375 px — top nav shows `Add item` on one line.
- s16 add page at 375: open `/capture` at 375 px — square inputs/drop zone, 44 px `Add to catalog` + `Add several from photos`.
- s17 pending review card with Use by: open `/review/<candidateId>` (or Inbox → pending review with `expiry_date 2027-06-20`) — date input beside `20 Jun 2027` / `No date`.
- s18 List at 375: open `/` → density List at 375 px — `CATEGORY` cut until scrolled, `Swipe for more` cue until end.
- s19 item More: open `/assets/<id>?household_id=<hh>` → `More about this item` — no `Use it up` heading, `Edit name and amount` present.
- s20 Details + Evidence on dark: same item page in dark, `More about this item` open — Details muted 13 px with no `You entered` on user lines, Evidence links show file name/`Photo` in link colour.

UNCLEAR: none. REMAINING: none (G0–G9 done; gate shows only expected old failures).

A1 — Preflight done; health 200 start/end; phase seconds from stamps above.
A2 — G1–G8 done with file:line; wrong premise named (I44: non-catalog header is `App.tsx` nav, not `AppHeader`).
A3 — New tests FAIL 9/9 before, PASS 9/9 after twice; logs named.
A4 — Gate counts exact; 4 old failures listed with expected/unexpected naming G5/G6; zero unexpected.
A5 — Frontend only; no backend/migration/deploy; no old test edited; `frontend/dist` untouched; no `/tmp`; no `frontend/output/`; tree clean except `output/`; scratch removed.
A6 — PB-3 vacuity checked per bullet above.
A7 — s15–s20 named with browser routes above.
A8 — This line governs the verdict below.

Verification: PASS
