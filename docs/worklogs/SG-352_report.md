SG-352 | model: not visible in process arguments — not inferred | effort: not visible — not inferred | workdir: /home/andrei/StorageGenie | remote: git@github.com:Andovol/StorageGenie.git | BASE ref: origin/automation | BASE commit: 2687708c416d3223853826f319b86818018e56fd | WORK_HEAD: 3fd22335f4310296b19550c497d99195613d4927
Elapsed 446 s (1795967007→1795967453). Phases: G0 preflight 0 s (health 200 start 1795967007, end 1795967434); tests FAIL 1795967150-1795967155 + 1795967178-1795967183; implementation 1795967241-1795967256; T-G2 fixes 1795967286-1795967321; PASS twice 1795967331-1795967337 (7+7); eslint 1795967342-1795967346 exit 1; tsc 1795967353-1795967359 exit 0; build 1795967362-1795967371 exit 0 (2.87 s vite); frontend-test 1795967374-1795967407 exit 2 (~33 s). No server started; build from root with --outDir "$PWD/output/SG-352-scratch/build".
Theme: lang/frontend.md binds (rendered UI, PG-SC-16); this repo has no DESIGN.md — the values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.

G0b — SG-351 regression, accept a proposed date (frontend/src/routes/AssetDetailPage.tsx:637,641,757-759,852)
- PackEditor: isProposedActive from ctx.activeAssertion.review_state === proposed (:637); dateDirty adds (isProposedActive && dateDraft !== "" && dateDraft === savedDate) (:641) so unchanged proposed counts dirty; date row shows Proposed date beside pack-date-words (:757-759); Save reads Accept date when proposed else Save (:852, saving → Saving…); saveAll sends expiry_date (as shown or edited) with expiryToken = activeAssertion.id (:657-697 path unchanged, token from ctx.activeAssertion.id).
- Non-proposed unchanged still sends nothing: dateDirty false, anythingDirty false, Save disabled, saveAll early return — proven by T-G0b-stop (PASS before and after).
- Data path: an AI import writes the date as proposed via backend/app/plugins/expiry_tracker.py:538 (inside _adopt_candidate_committed_date :532-540, _write_assertion(..., "extraction", "proposed", ...)); also observed-date path writes proposed at :579 (_resolve_dated_expiry). The AI-import writer named is :538.

G1 — Attach in one clear control (:899,1778-1797,1105-1123)
- State File[]|null (:899); label htmlFor attach-input styled secondary (THEMED_CONTROL_CLASS, minHeight 44, inline-flex) with text Choose files over visually hidden but focusable input (position absolute 1px, clip rect, aria-label Choose files, multiple accept image/*,.pdf) (:1778-1780); onChange Array.from(files) (:1780).
- Files listed by name with Remove each (aria-label Remove <name>, minHeight 44) (:1781-1791); Remove filters state and clears input value; Attach primary (minHeight 44) only when files chosen, text Attach (not Attach evidence) (:1793-1797). Nothing chosen → no disabled grey button, only Choose files — proven by T-G1. Upload stays attachMut (uploadEvidence loop + POST /v1/assets/:id/evidence) (:1105-1123).

G2 — Details in plain words (:350-351,1799-1832)
- plainSourceLabel user now You entered (:351) so muted source reads You entered (pass example).
- No table inside More: old 6-column table (Detail/Value/Source/State/Confidence/Evidence with —) replaced by div list (:1799-1832). Each: Label: value (:1824) + muted line: plainSourceLabel, ProvenanceBadge, Confidence only when != null, evidence count only when present (:1825-1829). Empty values (plainDetailValue === —) filtered, never shown; Unit/Amount merge rule kept (detailCombined, Unit filtered when combined) (:1802-1814). Pass: Amount: 500 ml with You entered beneath; stop: exact — cell absent in Details (scoped to heading next sibling) — proven by T-G2.

G3 — No paid button on the item page (:43 removed, :35 removed, :1128, :1765)
- Removed import WebAlternates (:43 gone), EnrichResponse from type import (:35 gone), enrichMut block replaced by comment no enrichMut no request (:1128), section replaced by comment no button no alternates (:1765). Kept EnrichButton export, enrichCapRefusal, ENRICH_PER_PRESS_CAP_USD (other code/tests import them).
- Importers found: AssetDetailPage.test.tsx imports EnrichButton/enrichCapRefusal/ENRICH_PER_PRESS_CAP_USD; sg312-screens.sg312.test.tsx imports EnrichButton; CandidateCard.tsx + WebAlternates.test.tsx import WebAlternates (different surface, untouched). No other page changed. No request to /v1/enrich/ — proven by T-G3 (query Enrich/costs up to null + apiPost calls filtered).

G4 — Every control a phone can tap, Undo a real control (inline minHeight 44 throughout)
- Undo: was text-link padding 0 border none (16 px at 390); now THEMED_CONTROL_CLASS + CONTROL_STYLE + minHeight 44 + cursor pointer (:1481) — secondary-button look (border via sg-paper-control), non-zero padding.
- History toggle (:1539) and More toggle (:1567): added minHeight 44 + inline-flex center (kept text-link look).
- Edit name and amount toggle (:1728) + its Save (:1756) + edit inputs display/quantity/unit/condition (:1737-1743): added minHeight 44.
- Save shelf life (:1599) + Shelf life select (:1587): added minHeight 44.
- Amount Take off 1 (:1648) + Put 1 back (:1661): added minHeight 44.
- Put back (:1699): added minHeight 44.
- Choose files label (:1778), Remove (:1787), Attach (:1795): minHeight 44.
- Pack row Edit/Used up already 44; Add another pack already 44; PackEditor Kind/Date/Quantity/Unit/Save/Clear/−1/+1/Thrown/Given already 44 except Date type select fixed (:1768 minHeight 44).
- Catch-all: Locations Remove (:182) + Assign select (:197) + Relations Remove (:281) + Link (:317) + rel selectStyle (:262) + left Attach a photo label (:1344) all minHeight 44.
- Old heights (CSS): Undo padding 0 → ~16 px; Edit toggle/Save shelf life/Put back/Attach evidence/History/More padding 6px12px or 0 without minHeight → <44 px at 390 (packet T10). New: all minHeight 44 inline. Proven by T-G4 checking style.minHeight ≥44 for Undo, History, More, Edit toggle, Save, Choose files label, Remove×2, Attach, Put back.

G5 — A failure looks like a failure (:1362-1363)
- Carried did-not-save notice was text-success green; now text-danger. Partial-save warn already text-danger (PackEditor :853). Success notices stay text-success (classificationMessage, qtyMessage, goneMessage, ok Saved. — T-G5 checks Saved. has text-success).
- Warning token: text-danger (maps to --badge-failed-fg), defined for both themes in tokens.css (:376-378). Contrast on page background (paper): light 8.36212917747465:1 (danger 8.2 56.4% 30.6% vs paper 45 14.3% 94.5%), dark 11.710772742856765:1 (danger 7.2 62.5% 84.3% vs paper 222.9 16.3% 8.4%) — both ≥4.5:1, not rounded up (python colorsys/hls_to_rgb + WCAG). Words say what did not save (carried text e.g. Date did not save — try again.; PackEditor warn e.g. Date saved; amount did not save — try again.).

Premises (PB-1, each from code before change):
- T11 CONFIRMED: More Evidence used raw input id attach-input type file + separate Attach evidence button disabled until files chosen (pre-change :1788-1796).
- I40 CONFIRMED: Details was six-column table Detail/Value/Source/State/Confidence/Evidence with — in empty/confidence/evidence cells (pre-change :1803-1842).
- A1/Q4 CONFIRMED: EnrichButton lastSpendUsd={null} in More (:1772 pre) + enrichMut POST /v1/enrich/:id (:1130 pre); EnrichButton turns null into 0 via lastSpendUsd ?? 0 (:111) so cap check never refuses; press would POST.
- I41/T10 CONFIRMED: Undo padding 0 plain link (:1486 pre); Edit name and amount toggle (:1733 pre CONTROL_STYLE no minHeight), its Save (:1761 pre no minHeight), Attach evidence (:1793 pre no minHeight), History/More toggles padding 0 (:1544/:1572 pre) all <44 at 390.
- A7 CONFIRMED: carriedNotice used text-success (:1368 pre) although it reports failure.

Gate:
- eslint exit 1, 1 error only the known App.household-nav.test.tsx fireEvent unused (docs/worklogs/SG-352_eslint.log).
- tsc exit 0, no errors (SG-352_tsc.log).
- build exit 0 into output/SG-352-scratch/build from root (SG-352_build.log, 2.87 s vite, 1975 modules).
- make frontend-test exit 2: files 6 failed | 80 passed (86); tests 17 failed | 584 passed (601) (SG-352_frontend-test.log).
- sg352 twice exit 0, 7 passed each (SG-352_pass.log; FAIL 6+1pass before in SG-352_fail.log).
- Backend untouched, so make backend-test not run — say so.

Old failures (17 total, 0 unexpected; 9 already after SG-351, 8 new from this slice, all expected — assert old behaviour removed):
- sg324-p3 Shelf life hides when repeats Kind — FAIL Unable to find role table — expected: asserts old behaviour (Details table) — new in SG-352 (SG-351 had Details table, passed).
- sg324-p3 superseded Replaced hidden — FAIL Unable to find text Amount — expected: asserts old behaviour (table rows) — new.
- sg324-p3 Amount/Unit 300 ml — FAIL Unable to find text 300 ml — expected: asserts old behaviour (table 300 ml cell) — new.
- sg336 T4 Edit opens date editor — FAIL Unable to find button Save date — expected: asserts old behaviour (Save date button) — already after SG-351.
- sg336 T9 saving re-reads — FAIL Save date — expected: old Save date immediate — already.
- sg336 T10 clearing — FAIL Clear expiry date — expected: old immediate Clear — already.
- sg272 live offers three reasons — FAIL Unable to find button Used up in More — expected: old More live buttons — already.
- AssetDetailPage.test needs_evidence hand entry — FAIL Unable to find text Manual expiry entry — expected: old Manual card — already.
- AssetDetailPage.test Enrich renders button — FAIL Unable to find button Enrich — expected: asserts old behaviour (Enrich button on page, removed G3) — new.
- AssetDetailPage.test Enrich handler POSTs — FAIL Enrich — expected: old enrich endpoint wiring — new.
- AssetDetailPage.test Enrich press renders alternate — FAIL Enrich — expected: old alternates on page — new.
- AssetDetailPage.test pre-fills active — FAIL Save date — expected: old form — already.
- AssetDetailPage.test Clear writes null — FAIL Clear expiry date — expected: old immediate Clear — already.
- AssetDetailPage.test documents Valid until — FAIL Unable to find heading Manual date entry — expected: old form — already.
- sg312 Enrich line — FAIL Unable to find text Enrich costs up to $0.05 — expected: old Enrich wording (removed G3) — new.
- sg312 Manual card — FAIL Unable to find label Manual expiry entry — expected: old Manual card — already.
- sg318 Details plain — FAIL Unable to find text 7 Nov 2026 (exact cell; now Label: value single div) — expected: asserts old behaviour (table cells) — new.
- Fixed by G0b (were expected after SG-351, now pass): sg271 proposed Accept date, AssetDetailPage.test proposed Accept.

Changed files: frontend/src/routes/AssetDetailPage.tsx (only product file); new frontend/src/routes/AssetDetailPage.sg352.test.tsx; logs docs/worklogs/SG-352_{fail,pass,eslint,tsc,build,frontend-test}.log. No backend, migration, Dockerfile, compose, lockfile, dependency, .env, live database, stored files, host, provider, container or deploy bytes; no old test edited; frontend/dist untouched; no /tmp (TMPDIR + basetemp under output scratch, removed); no frontend/output/; tree clean except output/ (SG-324-scratch pre-existing + dispatch engine, never touched); scratch output/SG-352-scratch removed before report.
Contract version line as received: none — I received none (this lane denies reading the contract folder; denial expected, not a STOP).

Screens for shots slice (375 + 1440 px, no browser in this lane):
- s5 More open on live item with evidence and details: open Honey pack-a (classified food_beverages, evidence ev-1, assertions quantity 500/unit ml + expiry), click More about this item — shows Details plain statements + Evidence Choose files.
- s6 files chosen but not yet attached: in s5 Evidence click Choose files, pick two files — names list + Remove each + Attach enabled.
- s7 Undo notice after Used up: in packs click Used up on pack-b — notice Honey used up · Undo (secondary button).
- s8 carried did-not-save notice: navigate to item with router state {notice: Date did not save — try again.} (sg347_unsaved path) — top warning text-danger Date did not save — try again.

UNCLEAR: none. REMAINING: none — G0b,G1-G5 done; SG-353 owns old-test alignment; shots slice owns captures; no deploy per scope (SG-353 gates, rider follows).
A1 — Preflight; health 200 start/end with stamps and phase seconds: PASS.
A2 — G0b and G1–G5 done with file/line, wrong premises named (none wrong; all confirmed), EnrichButton importers named, warning token + two ratios stated: PASS.
A3 — New tests FAIL before (6 failed +1 pass stop) PASS after twice (7+7) with logs: PASS.
A4 — Gate with exact counts, every old failure listed expected/unexpected + SG-351 already had, zero unexpected: PASS.
A5 — Frontend only, no old test edited, no forbidden touch, no /tmp, no frontend/output, tree clean except output, scratch removed: PASS.
A6 — PB-3 vacuity: unchanged proposed not sent vs sent, raw Choose Files gone, no disabled grey, no — in Details, no Enrich/button/call, 16px Undo gone, green failure gone, no old test edited — checked: PASS.
A7 — Screen states s5–s8 named with browser reachability: PASS.
A8 — Verdict line matches every criterion: PASS.
Verification: PASS
