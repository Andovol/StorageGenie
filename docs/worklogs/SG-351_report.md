SG-351 | model: not visible in process arguments — not inferred | effort: not visible — not inferred | workdir: /home/andrei/StorageGenie | remote: git@github.com:Andovol/StorageGenie.git | BASE ref: origin/automation | BASE commit: d0496c869df615645b5ec79e3be2125c29f71b9a | WORK_HEAD: 125490f842f0a33b9ca977aab7fee9b2ad1d0b40
Elapsed 727 s (1795966137→1795966864). Phases: G0 preflight 1 s (health 200 start 1795966138, end 1795966823); research ~150 s; tests FAIL 1795966285-1795966289; implementation 1795966403-1795966642; gate eslint 1795966651-1795966655, tsc 1795966734-1795966740, build 1795966709-1795966719 (2.95 s), frontend-test 1795966752-1795966783 (~30 s), sg351 pass1 1795966808-1795966812, pass2 1795966814-1795966818.
Theme: lang/frontend.md binds (rendered UI, PG-SC-16); this repo has no DESIGN.md — values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.

G1 — Quiet rows, one Save (frontend/src/routes/AssetDetailPage.tsx:555-876)
- Replaced embedded ExpiryEntryForm + separate Save amount with quiet rows: date row native input type=date aria-label Date + beside it data-testid pack-date-words via formatUseByDate (e.g. 2026-12-02 shows 2 Dec 2026, empty shows No date) (:756, :720); quiet Clear date when draft or saved date exists (:774-783) setting draft empty for Save to clear; small date-kind select aria-label Date type with SG351_DATE_TYPE_LABELS (:559-567, :744-754) defaulting to expiry_date, except documents_other → valid_until (old ExpiryEntryForm.tsx:41 default, named here); amount row quantity/unit inputs aria-label Quantity/Unit with single Save (:808-855); counted −1/+1 immediate via decrementQuantity/incrementQuantity (:621-631, :796-811).
- One Save saveAll (:657-718) writes only what changed in order classify → date → amount; If-Match per handler: classification POST optional (checked vs classification assertion id only when sent; absent ignored — plugins.py:135-140); expiry POST optional (vs active expiry id; absent ignored — plugins.py:189-194); clear POST optional (vs active expiry id — plugins.py:235-241); PATCH /v1/assets optional (vs asset version int; absent no check — assets.py:542-559). Freshness: classification/expiry writes do not bump asset.version (_write_assertion writes no version), so PATCH reuses String(detail.version); after classify success expiry token refreshes from result.expiry_assertion.id when present (:663-668).
- Partial failure: successes update saved baselines (setSavedDate/Type/Qty/Unit/Kind), drafts of failed parts stay; one plain warning role=alert class text-danger (never text-success) e.g. Date saved; amount did not save — try again (:709-717); no raw server text (catch blocks set fixed strings, never e.message); second Save sends only unsaved (dirty computed vs saved baselines :639-653). Leave ExpiryEntryForm.tsx and ExpiryPage.tsx unchanged — verified by git status (only AssetDetailPage.tsx modified).

G2 — Kind first (same file :588-607, :637-638, :723-741, :785-786)
- Unclassified (classificationAssertion null) editor first row Kind select aria-label Kind, first option Choose a kind, options active expiry categories by label (:724-741); date input disabled with line Choose a kind first until kind with dates chosen (:638, :785-786); Save classifies before date (:664-676 then :677-697). Kind without dates (notification none, e.g. non_perishable) hides date row (showDateRowResolved false :637). Amount row never waits for kind (amountDirty independent :643-653, Save always attempts amount :698-707).

G3 — Every way a pack leaves, at the pack (:1135-1149, :1424, :1440-1452, :857-875, :1468-1493, :1689-1705)
- Row Used up passes reason used_up (:1424); editor secondary Thrown away / Given away call onGone(reason) (:857-875) wired to packGoneMut.mutate({packId: detail.id, reason}) (:1440-1452) using same markGone(packId, household, reason) as row. Notice state now {name, assetId, reason} (:907) rendered as Honey thrown away · Undo via goneReasonLabel lowercased (:1482); Undo restores that pack only via putBack(packId) (:1153-1161). Removed More Use it up three live buttons; kept Put back for gone opened item (:1689-1717). More region for live item has no buttons — proven by sg351 T-G3 querying region Use it up finding none.

G4 — Unknown is not zero (:1250-1251, :1652, :651)
- noneLeft now qtyValue !== null && qtyValue <= 0 (was (qtyValue ?? 0) <= 0); PackEditor −1 disabled only when qtyValue !== null && <= 0 (:651); More −1 disabled same (:1652). Quantity null counted shows No count yet via quantityLeftText, never None left — proven by T-G4.

Premises (PB-1, each from code):
- I39 CONFIRMED: old editor embedded Manual expiry entry card with Date type, Save date, Clear expiry date then separate amount Save amount — matched by pre-change AssetDetailPage.tsx:604-612 + 613-683 and ExpiryEntryForm.tsx:113-172 (comparison: file text contained Manual expiry entry + two Saves).
- No-kind CONFIRMED: packExpiryContext returned hasWindows true when classification null (:550 pre-change) while backend refuses with Asset must be classified before manual expiry entry (expiry_tracker.py:867) — matched by string search on both.
- T12 CONFIRMED: row Used up sent used_up for pack id (:960 pre-change) while More Thrown/Given acted on opened asset.id (:1517-1528 pre-change) — matched by grep markGone call sites.
- T13 CONFIRMED: native input showed browser order while rows used formatUseByDate 2 Dec 2026 (labels.ts:193-199 vs AssetDetailPage packDateLine) — matched by reading both.
- None-left CONFIRMED: noneLeft (qtyValue ?? 0) <= 0 treated null as 0 — matched by pre-change line 1071.

Gate:
- eslint exit 1, 1 error only the known App.household-nav.test.tsx fireEvent unused (docs/worklogs/SG-351_eslint.log).
- tsc exit 0, no errors (SG-351_tsc.log).
- build exit 0 into output/SG-351-scratch/build from root (SG-351_build.log); no frontend/output/, frontend/dist untouched.
- make frontend-test exit 2: files 5 failed | 80 passed (85); tests 11 failed | 583 passed (594) (SG-351_frontend-test.log).
- sg351 twice exit 0, 6 passed each (SG-351_pass.log; FAIL 6 before in SG-351_fail.log).

Old failures (all expected — assert old behaviour removed; SG-353 aligns; zero unexpected):
- sg336 T4: first assert dateInput.value + Save date click — expected: asserts the old behaviour (Save date button).
- sg336 T9: first assert enter + list re-read — expected: asserts the old behaviour (Save date immediate).
- sg336 T10: first assert clear immediate — expected: asserts the old behaviour (immediate Clear).
- sg271 proposed Accept date: first assert find Accept date — expected: asserts the old behaviour (Accept date).
- sg272 three reasons: first assert More region has Used/Thrown/Given — expected: asserts the old behaviour (More live buttons).
- AssetDetailPage.test needs_evidence hand entry: first assert Manual expiry entry text — expected: asserts the old behaviour (Manual card).
- AssetDetailPage.test pre-fills active: first assert Date value + Save date disabled — expected: asserts the old behaviour (old form).
- AssetDetailPage.test Clear writes null: first assert clear immediate — expected: asserts the old behaviour (immediate Clear).
- AssetDetailPage.test proposed Accept: first assert Accept sends token — expected: asserts the old behaviour (Accept).
- AssetDetailPage.test documents Valid until: first assert documents form — expected: asserts the old behaviour (old form).
- sg312 Manual card Needs a date: first assert findByLabelText Manual expiry entry — expected: asserts the old behaviour (Manual card).

Changed files: frontend/src/routes/AssetDetailPage.tsx (only product file); new frontend/src/routes/AssetDetailPage.sg351.test.tsx; logs docs/worklogs/SG-351_{fail,pass,eslint,tsc,build,frontend-test}.log. No backend, migration, Dockerfile, compose, lockfile, .env, live DB, stored files, host, provider, container, deploy bytes; ExpiryEntryForm.tsx, ExpiryPage.tsx, frontend/dist untouched; no /tmp (all scratch under output/SG-351-scratch, removed before report); tree clean except output/ (SG-324-scratch pre-existing + dispatch engine, never touched).
Contract version line as received: none — I received none (this lane denies reading the contract folder; denial expected, not a STOP).

Screens for shots slice (375 + 1440 px, no browser in this lane):
- s1 item with kind that has dates: open Honey pack-a (classified food_beverages), click Edit on its row — editor shows enabled Date + 2 Dec 2026 words + Date type + Save + Thrown/Given.
- s2 item with no kind: open Honey pack-a with no classification, click Edit — editor first row Kind Choose a kind, Date disabled with Choose a kind first.
- s3 counted pack: same as s1, amount row shows −1/+1 + Quantity/Unit + Save.
- s4 save where one write failed: in s1 editor change date + quantity, mock PATCH 409 once, click Save — warning Date saved; amount did not save — try again (text-danger), amount draft stays.

UNCLEAR: none. REMAINING: none — G0-G5 done; SG-353 owns old-test alignment; shots slice owns captures; no deploy per scope (SG-353 gates, rider follows).
A1 — Preflight + health 200 start/end with stamps above: PASS.
A2 — G1-G4 with file/line, wrong premises named (none wrong), If-Match stated per handler, date-kind default named: PASS.
A3 — New tests FAIL before (6 failed) PASS after twice (6 passed each) with logs: PASS.
A4 — Gate with exact counts + 11 old failures listed expected, zero unexpected: PASS.
A5 — Frontend only, no old test edited, no forbidden touch, no /tmp, no frontend/output, tree clean except output: PASS.
A6 — PB-3 vacuity checked (old Manual card gone, one Save, kind-first order, no date without kind, partial resend only unsaved, no raw text, reason on pack, no None left on null, no old test edited): PASS.
A7 — Four screen states named with browser reachability: PASS.
A8 — Verdict line matches criteria: PASS.
Verification: PASS
