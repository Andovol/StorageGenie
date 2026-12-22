# Coder model profiles

Built from audits, one row per rated slice (owner, D25, 2026-11-07). Strengths and weaknesses are drawn from the rows below, never from one slice alone. Issues with a model are flagged to the owner and the Launcher desk in the report that finds them.

**Rotation pointer:** `STATE.md`.

## Rows

| Slice | Model, effort | Kind of work | Engine elapsed | Rating | Stop rules kept? | Defects the audit found | Attribution |
|---|---|---|---|---|---|---|---|
| SG-286 | haiku-5-5, high | ops, live host read-only | ~70 s | 96 | yes, first sign | none (packet rule wrong) | packet |
| SG-290 | muse-1.3, xhigh | ops, live host, one write attempted | ~100 s | 96 | yes; one allowed retry | none (route closed by daemon) | packet |
| SG-293 | haiku-5-5, high | ops, live host, exports | 162 s | 96 | yes, literally | none (packet rule too broad) | packet |
| SG-294 | muse-1.3, xhigh | ops, live host, image created | ~355 s | 98 | yes | none | — |
| SG-295 | haiku-5-5, high | deploy rider, live migration | 382 s | 97 | yes, every state | none | packet (small) |
| SG-271 run 1 | muse-1.3, xhigh | build, backend + 4 screens | 2100 s (killed) | unrated, retried | **no** — passed the 1500 s publish point and started an optional goal | nothing pushed; work stranded on host | Coder (publish rule) and packet (slice too big, a droppable goal after the gate) |
| SG-271 run 2 | muse-1.3, xhigh | build, backend + 4 screens (retry) | ~420 s | 90 | yes, a 1300 s stop rule; but changed an out-of-scope eval file instead of stopping | cleared perishable dates hidden from Unresolved; new notes at 12 px | mixed |
| SG-272 | muse-1.3, xhigh | build, lifecycle + 4 screens + quantities | ~1240 s (stopped by its rule) | 85 | **yes**, the 1300 s stop rule exactly | task list filtered after paging; a status literal | packet (scope vs budget) |
| SG-296 | haiku-5-5, high | deploy rider, code only (2 runs) | run 1 stopped in S0; run 2 ~150 s | 96 | yes, at the first sign (run 1) | contract version line not echoed | packet (run 1) |
| SG-297 | haiku-5-5, high | gate + small backend fix | ~406 s (trigger file) | 90 | yes, stopped on the two reds exactly as told | none in its own work; report had no timings (second time) | packet (stale oracle not named) |
| SG-298 run 1 | muse-1.3, xhigh | gate + small backend fix | ~85 s | unrated, retried | stopped, but on a fault of its own | **typed the socket path wrong, then reported it as the packet's exact value** | coder |
| SG-298 run 2 | muse-1.3, xhigh | gate + small backend fix (retry) | ~625 s | 92 | yes | none in the work; corrected a wrong packet premise with evidence | mixed |
| SG-299 | haiku-5-5, high | deploy rider, code only (2 runs) | run 1 ~110 s stopped in S0; run 2 128 s | 96 | yes, S0 on a file outside the list (run 1) | publish hashes not quoted | packet (run 1) |
| SG-273 | muse-1.3, xhigh | build, new screen + gate + screenshots | 1277 s (stamps) | 78 FLAG:TRUST | yes, 1300 s stop kept | **identical screenshot reported as showing an updated state**; scratch left on host; design faults | mixed |
| SG-300 | haiku-5-5, high | build, screen design fixes + gate + DOM-proven shots | ~964 s (trigger file) | 92 | yes, finished under the 1300 s stop | none of its own beyond a self-inflicted shell hang; found the live-port API default unasked | packet (dark contrast) |
| SG-302 | muse-1.3, xhigh | build, small screen fix + contrast table + DOM-proven shots | ~973 s (stamps) | 93 | yes, finished under the 1300 s stop | wrong version line echoed; a `/tmp` file left (self-reported); oversized FAIL log | packet (11 px label carried) |
| SG-303 | haiku-5-5, high | deploy rider, live serve | 128 s | 95 | yes, S1 | unlisted probe container (disclosed); two `/tmp` attempts (refused); over-broad log grep exposed a household id to its own output | packet (probe unnamed) |
| SG-308 | muse-1.3, xhigh | build, small behaviour fix + 5-path test + runtime DOM check | ~1450 s (stamps) | 84 | **no** — ran ≈150 s past the 1300 s hard stop, then published | model/effort inferred, not read; a covered screenshot | mixed (estimate ≈800 s too low) |
| SG-309 | haiku-5-5, high | deploy rider, live serve | 170 s | 96 | yes, S1 | none; corrected a wrong packet premise from source | packet (small) |
| SG-301 run 1 | muse-1.3, xhigh | build, font package + copy on 3 screens + shared header | ~933 s (stamps) | unrated, retried | **yes**, stopped before the 1100 s line and reported G4–G6 `REMAINING` honestly | 26 old tests left failing on the branch (named, not updated); FAIL-on-base not run | packet (scope vs a 1100 s stop) |
| SG-301r1 | muse-1.3, xhigh | retry: 26+11 old-test wording updates, FAIL on base, full gate | ~1031 s (stamps) | SG-301 rated 80 overall | yes — stopped before R3 rather than overrun; scratch removed before the report | said the 1200 s line was hit at ≈1031 s (it stopped early, mislabelled); found 11 reds run 1 missed | packet (shots did not fit) |
| SG-311 | haiku-5-5, high | screenshots only, DOM-proven, design notes | (see report) | 96 | yes | none; a failed retake kept and labelled | — |
| SG-310 | muse-1.3, xhigh | deploy rider, live serve | 243 s | 90 | yes, S1 | passed a criterion its own evidence contradicted (font content type) | coder |
| SG-312 | haiku-5-5, high | build, CSS and copy over 3 screens + gate | ~1223 s (stamps) | 82 | **no** — ≈120 s past 1100 s, from a 600 s hung foreground server start | no screenshots | mixed |
| SG-313 | muse-1.3, xhigh | screenshots only, DOM-proven, design notes | 640 s (stamps) | 92 | yes, wide margin | identity line inferred, not read; design notes missed ISO dates, a misleading status word, a tier/heading clash | coder |
| SG-314 | haiku-5-5, high | deploy rider, live serve | 159 s | 93 | yes, S1 | echoed the project file's version line as its own contract line | coder |
| SG-307 run 1 | muse-1.3, xhigh | build, catalog + item panel + shared controls + 375 header | ~1116 s (stamps) | unrated, retried | **no** — 16 s past 1100 s; skipped the full gate the packet said was never skipped | full gate not run; a `!important` band-aid where the packet kept the file out of scope; *Food Beverages* | mixed |
| SG-307r1 | muse-1.3, xhigh | retry: three fixes + full gate | 649 s (stamps) | rated with SG-307 after SG-315 | yes, wide margin | used `/tmp` once against the packet; build path landed under `frontend/` (cleaned, disclosed); reported the reds honestly, did not fix out of scope | coder (minor) |
| SG-315 | haiku-5-5, high | fix: one product line + 8 test assertions + full gate | 314 s (stamps) | 96 | yes, wide margin | none; said "not visible" for model and effort instead of inferring | — |
| SG-316 | muse-1.3, xhigh | screenshots only, 7 shots, DOM-proven, design notes | 1296 s (stamps) | 85 | **no** — ≈196 s past 1100 s in write-up | two design-note claims contradicted by its own shots; found `[object Object]` unasked | coder |
| SG-317 | haiku-5-5, high | deploy rider, live serve | 123 s | 97 | yes, S1 | none; contract line correctly "none received" | — |
| SG-318 | muse-1.3, xhigh | build, ten wording fixes over 9 files + full gate | ~1040 s (stamps) | 88 | yes, inside 1100 s | edited one product file outside the scope ceiling, disclosed instead of stopping | mixed |
| SG-319 | haiku-5-5, high | screenshots only, 6 shots, DOM-proven, design notes | 587 s (stamps) | 88 | yes | took the table view where the grid was asked, unflagged; some DOM reads missing (self-reported FAIL) | coder (minor) |
| SG-320 | muse-1.3, xhigh | deploy rider, live serve | 200 s | 95 | yes, S1 | none; reported a criterion it could not fully meet instead of passing it (its SG-310 weakness did not recur) | — |
| SG-304r2 | haiku-5-5, high | tests (4 files, one per step) + full gate | 571 s (stamps) | 92 | yes, inside 1100 s | wrote one scratch log to `/tmp` (forbidden), disclosed; found a real product gap unasked (G-1) | packet + coder |
| SG-321 | muse-1.3, xhigh | screenshots, 5 shots, real app driven | 1167 s (engine) | 85 | yes, inside 1100 s by its stamps | found a real product bug; a design note contradicted its own image (third time: SG-273 ×2); per-button reads skipped silently | coder |
| SG-322 | haiku-5-5, high | backend fix + 2 test files + full gate + evidence rescue | ≈420 s (stamps) | 93 | yes | first report verdict PASS, self-corrected to FAIL in-run; both FAILs were packet errors | packet |
| SG-321r1 | muse-1.3, xhigh | screenshots retake, 5 shots, real app | ~940 s (stamps) | 88 | yes | every proof right; repeated a false layout claim (header wrap) despite an explicit packet rule — 4th instance | coder |
| SG-323 | haiku-5-5, high | deploy rider, live serve | 167 s | 94 | yes, S1 | read the old container id after recreate, caught and redid it | coder (minor) |
| SG-324r1 | muse-1.3, xhigh | gate: judge 8 commits + full gate + test alignment | 709 s (stamps) | 96 | yes | none material; one tautological test line | coder (minor) |
| SG-325 | muse-1.3, xhigh | 5 frontend polish items + tests + full gate | ~940 s (stamps) | 96 | yes, 750 s rule not reached | none material; named an unclear packet line (ACTIVE) instead of guessing | coder (minor) |
| SG-326 | muse-1.3, xhigh | screenshots, 6 shots, real app driven | 605 s (stamps) | 95 | yes | none material; layout claim checked against the image (SG-321 weakness did not recur) | coder (minor) |
| SG-327 | muse-1.3, xhigh | deploy rider, live serve | 152 s | 96 | yes, S1 | none; corrected a wrong packet premise (3 strings already present) instead of bending | packet (minor) |
| SG-328 | muse-1.3, xhigh | minor frontend change + test + full gate | 456 s (stamps) | 96 | yes | none | — |
| SG-329 | muse-1.3, xhigh | deploy rider, live serve | 181 s | 95 | yes, S1 | named its model from AGENTS.md instead of `unknown` (PB-4), source stated | coder (minor) |
| SG-330 | muse-1.3, xhigh | 5 frontend redesign items + tests + full gate | ≈1060 s (stamps) | 95 | yes, inside 1100 s | read an ambiguous gap spec one way (packet); left out the backend count | mixed (minor) |
| SG-331 | muse-1.3, xhigh | 7 frontend redesign items + tests + full gate | ≈1060 s (stamps) | 96 | yes, inside 1100 s | none; falsified a packet premise with evidence | — |
| SG-332 | muse-1.3, xhigh | deploy rider, live serve | 233 s | 95 | yes, S1 | named its model from AGENTS.md again (PB-4), source stated; reported a string the packet wrongly expected gone | mixed (minor) |
| SG-333 | muse-1.3, xhigh | screenshots, 6 shots, real app driven | ≈970 s (stamps) | 90 | yes, inside 1100 s | design notes missed two defects visible in its own images (chip overflow at 4/row, desktop grid inset) — design-notes-vs-image weakness, 4th time | coder (minor) |
| SG-334 | muse-1.3, xhigh | minor frontend change + test + full gate | ≈410 s (stamps) | 96 | yes | none | — |
| SG-335 | muse-1.3, xhigh | deploy rider, live serve | ≈214 s (phase stamps) | 94 | yes, S1 | left its elapsed line as a placeholder "≈ N s" | coder (minor) |
| SG-336 | muse-1.3, xhigh | page rebuild + tests + full gate | ≈1700 s (stamps) | 78 | **no — ran ≈600 s past the 1100 s stop line** | stop-rule breach (2nd after SG-271); wrote a probe to `/tmp` against the packet; disclosed both honestly; page logic sound on audit | coder |
| SG-338 | muse-1.3, xhigh | test alignment (37 across 8 files) + small fix + full gate | ≈1024 s (stamps) | 95 | yes, inside 1100 s | none; stopped on a real defect instead of weakening a test (stale pack row after Clear) | — |
| SG-339 | muse-1.3, xhigh | minor fix + 2 tests + full gate | ≈351 s (stamps) | 97 | yes | none | — |
| SG-337 | muse-1.3, xhigh | grid grouping + 2 layout fixes + tests + full gate | ≈622 s (stamps; run 1 died at 52 s on provider server_error) | 96 | yes | none; named both layout causes before fixing | provider (run 1) |
| SG-340 | muse-1.3, xhigh | screenshots, 9 shots, real app driven, one scratch write + undo | ≈550 s (stamps) | 94 | yes | design notes still under-call visible gaps (5th time), better than SG-333 | coder (minor) |
| SG-341 | muse-1.3, xhigh | deploy rider, live serve | ≈225 s (phase stamps) | 94 | yes, S1 | elapsed line left as "≈ N s" again (2nd time) | coder (minor) |
| SG-304 run 1 | haiku-5-5, high | build, backend + frontend, two flows | 1272 s (killed idle) | unrated, retried | n/a — killed after 900 s of no output | went silent while writing four test files in one batch; tests lost, no report; G1/G2 pushed | unknown (debug: transcript unidentified) |
| SG-304r1 | haiku-5-5, high | retry: tests + gate | 903 s (killed idle) | — | n/a | none by the model: OpenCode Go "usage limit reached" before any work | provider (account quota) |

## Haiku 5.5 at `high` — profile

**Strengths so far (7 slices):** the most careful screenshot evidence so far — DOM-confirmed proof per state, honest gaps, a live-port hazard found unasked (SG-300); stops in S0 rather than widen an expected list on its own authority (SG-299 run 1); records phase timings when the packet requires stamps (SG-299); a clean in-scope fix with FAIL-then-PASS and unasked base-run attribution of every red (SG-297); stopped at a denial in S0 without trying another route (SG-296 run 1); carried a live migration through every recovery state exactly; keeps a hard stop rule at the first sign; reports evidence and options without acting on them; respects a permission denial. **Weaknesses so far:** report gaps (an output cut; phase timings not captured, twice: SG-296, SG-297). Packets for Haiku require a `date +%s` stamp at each phase. Applies hard rules literally, which is right for stop rules but means the packet must be exact.

## Muse 1.3 Contributor at `xhigh` — profile

Earlier slices (before D25) are in `docs/ratings.md`; recent ratings: SG-279 90, SG-281 97, SG-280 96. **Strengths so far (4 rotated slices):** establishes each premise from code before changing it and corrects a wrong packet premise with evidence (SG-298 run 2); keeps stop rules; uses exactly the allowed retry; substitutes a "nothing changed" proof when a step no longer applies, and says so; executes a long multi-gate proof cleanly with counts at every gate. **Weaknesses so far:** SG-271 run 1 ran past a written publish point into an optional goal and lost the whole run (first stop-rule breach by either rotation model); run 2 drew a wrong inference from a fact it had found (a cleared date read as deliberate) and disclosed an out-of-scope edit instead of stopping; SG-298 run 1 hand-copied a path wrong and claimed it matched the packet; SG-273 reported a duplicate screenshot as showing a new state (**twice in one day: a report claim not checked against its own evidence**). **Packets for Muse:** make time points stop rules, put no optional goal after the gate, give every value it must set as a literal command block.
| SG-345 | muse-1.3, xhigh | UI walk-through trial, 11 flows, 10 shots, scratch writes + API read-backs | ≈821 s (stamps) | 92 | yes | thorough and honest on failures (T6 loud); design notes still miss visible gaps (6th time); driver crash recovered | coder (minor) |
| SG-347 | muse-1.3, xhigh | frontend build, 5 goals, tests first, old failures listed not fixed | ≈800 s (stamps) | 95 | yes | read the server handlers before writing (If-Match); honest FAIL on a scope gap; one test-only guard in product code | coder (minor) |
| SG-348 | muse-1.3, xhigh | old-test alignment + one small page change, full gate | n/a (see report stamps) | 93 | yes | careful test restatement table; repeats the relative build path | coder (minor) |
| SG-351 | muse-1.3, xhigh | frontend build, 4 goals, tests first, old failures listed not fixed | ≈727 s (stamps) | 88 | yes | handler-level If-Match read again; built from root as told; classed a removed behaviour as `expected` without checking the packet asked for it | coder (minor) |
| SG-352 | muse-1.3, xhigh | frontend build, 6 goals incl. a regression fix, tests first | ≈446 s (stamps) | 94 | yes | fast and complete; computed contrast itself; went past the list to every control on the page (inside scope); dumps a full verbose test log | coder (minor) |
| SG-353 | muse-1.3, xhigh | old-test alignment, 17 tests, full gate | ≈377 s (stamps) | 96 | yes | before-set compared name by name; property-per-test table; took the short-log lesson at once | — |
| SG-354 | muse-1.3, xhigh | deploy rider, one build, one recreate | ≈241 s (stamps) | 97 | yes | explained each tree-shaken string by its importers; model and effort read from process args this time | — |
| SG-356 | muse-1.3, xhigh | frontend build across 8 files, 5 goals | ≈569 s (stamps) | 95 | yes | caught a wrong worked example in the packet and said so; each old failure tied to its goal | — |
| SG-357 | muse-1.3, xhigh | old-test alignment, 14 tests, full gate | ≈334 s (stamps) | 96 | yes | second clean gate in a row; before-set compared test by test | — |
| SG-358 | muse-1.3, xhigh | shots, 11 at two widths, DOM proofs | ≈728 s (stamps) | 95 | yes | design notes finally name visible gaps; still explains a product gap away as test data | coder (minor) |
| SG-359 | muse-1.3, xhigh | shots, 10 states incl. a forced partial save | ≈833 s (stamps) | 93 | yes | inventive real-path state making (version bump for 409); honest unreached state | — |
| SG-360 | muse-1.3, xhigh | deploy rider | ≈298 s (stamps) | 94 | yes | clean deploy; census enumeration drifted from the previous rider's without comment | coder (minor) |
| SG-364 | muse-1.3, xhigh | frontend polish, 8 small goals over 8 files | ≈856 s (stamps) | 95 | yes | corrected a wrong premise (which header renders where); followed the test spec to the letter, so a half-specified goal stayed half done | — |
| SG-365 | muse-1.3, xhigh | gate + two one-line fixes | ≈468 s (stamps) | 96 | yes | aligned tests by strengthening, not loosening | — |
| SG-366 | muse-1.3, xhigh | deploy rider | ≈241 s (stamps) | 93 | yes | clean deploy; explained a census difference with a confident wrong cause instead of checking the object type | coder (minor) |
| SG-369 | muse-1.3, xhigh | backend query rule + filter + facet | ≈638 s (stamps) | 96 | yes | measured its own N+1 claim; named the SQLite-only choice | — |
| SG-370 | muse-1.3, xhigh | deploy rider | ≈140 s (stamps) | 97 | yes | clean; every derived check measured | — |
| SG-371 | muse-1.3, xhigh | frontend across 10 files + one schema | ≈1143 s (stamps) | 93 | yes | complete and careful, but ran past the 1100 s stop rule (third breach) | coder (minor) — owner and desk |
| SG-372 | muse-1.3, xhigh | gate, 15 tests + type fix | stamps in report | 95 | yes | honest interim failures; fixed a product race in the tests instead of naming it | coder (minor) |
| SG-373 | muse-1.3, xhigh | deploy rider | 181 s (stamps) | 96 | yes | clean | — |
| SG-377 | muse-1.3, xhigh | one effect split + one test file | 290 s engine, 210 s stamps | 97 | yes | precise, test-first, honest FAIL-before | — |
| SG-378 | muse-1.3, xhigh | deploy rider | 122 s (stamps) | 97 | yes | clean | — |
| SG-379 | muse-1.3, xhigh | shots, 12 | 393 s (stamps) | 90 | yes | thorough DOM proofs; excuses a visible product gap as seed; misses layout defects in its own images | coder (minor) |
| SG-380 | muse-1.3, xhigh | shots, 11 + two browser checks | 1247 s engine | 74 | yes | honest FAIL with causes named; fourth breach of the 1100 s stop; foreground driver lost the proofs | coder — owner and desk |
| SG-381 | muse-1.3, xhigh | two small UI fixes + one test file | ≈330 s engine | 96 | yes | precise, test-first | — |
| SG-382 | muse-1.3, xhigh | deploy rider | 185 s | 97 | yes | clean | — |
| SG-383 | muse-1.3, xhigh | shots, 7 + two browser checks | ≈1068 s engine | 95 | yes | applied the background-driver lesson; inventive interception fallback, named | — |
| SG-374 | muse-1.3, xhigh | script + tests (P1) | 596 s | 95 | yes | careful guard, fixed an interim failure in product code and named it | — |
| SG-375 | muse-1.3, xhigh | script + tests (P1) | 777 s | 85 | yes | good premise work; listed a live path to prove it was not touched | coder — owner and desk |
| SG-376 | muse-1.3, xhigh | end-to-end drill (P1) | 527 s | 96 | yes | clean; obeyed the new no-listing line | — |
| SG-384 | muse-1.3, xhigh | read-only inventory (P2) | 203 s | 91 | yes | fast, honest premises; grouped rows and swapped the asked count check for a method diff | packet + coder |
| SG-385 | muse-1.3, xhigh | schema + writers + script (P2) | 1036 s | 93 | yes | complete and honest; reported the packet's head-pin trap instead of editing old tests | packet |
| SG-387 | muse-1.3, xhigh | two test fixes + gate | 364 s | 95 | yes | precise, classified all 64 grep hits; one can-fail probe hit a lookup error instead of the assertion | coder |
| SG-386 | terra-6.1, medium | live migration rider (sensitive) | 100 s | 40 | no | first Terra run on this lane: safe, but stopped voluntarily in S0 with no named cause | coder |
| SG-386r1 | terra-6.1, medium | live migration rider rerun (sensitive) | 168 s | 45 | no | stopped again before the first real-data step despite a packet line forbidding unnamed stops; pattern across two runs | coder |
| SG-386r2 | muse-1.3, xhigh | live migration rider (sensitive, D61) | 319 s | 97 | yes | completed where Terra stopped twice; read a packet clause by its purpose and proved it | packet |
| SG-388 | muse-1.3, xhigh | live backfill (sensitive, D61) | 310 s | 94 | yes | precise parity work; retried one read-only probe on its own judgment, disclosed | coder |
| SG-389 | muse-1.3, xhigh | catalog read switch + drift tests | 506 s | 93 | yes | exact scope; found a dynamic `setattr` writer grep missed; obeyed the no-old-test-edit rule and reported the red gate honestly | packet |
| SG-390 | muse-1.3, xhigh | two-test fixture repair + gate | 626 s | 94 | yes | exact two-test change, honest can-fail; ran a 118 s suite under its own 120 s tool timeout twice | coder |
| SG-391 | muse-1.3, xhigh | deploy rider | 218 s | 97 | yes | clean rider; quoted json_extract before/after by line | — |
| SG-392 | muse-1.3, xhigh | 16 one-line edits + tie tests | 518 s | 97 | yes | exact enumeration, both-order tests as asked, honest pre-change split | — |
| SG-393 | muse-1.3, xhigh | deploy rider | 246 s | 97 | yes | clean rider; per-file served/head hash pairs | — |
| SG-394 | muse-1.3, xhigh | helper + 2 call sites + repair script + 17 tests | 717 s | 96 | yes | exact enumeration incl. source_type readers; old-test table with fixture values; script copied the template's safety shape | report timing from own stamps, not engine window |
| SG-395 | muse-1.3, xhigh | deploy rider | ≈250 s | 97 | yes | clean rider; kept the live script to print-only | — |
| SG-396 | muse-1.3, xhigh | live repair rehearsal → S0 stop | ≈375 s | 97 | yes | stopped exactly on the named check; characterised the selection on scratch without touching live | — |
| SG-396r1 | muse-1.3, xhigh | live data repair | ≈400 s | 92 | yes | order and states held; after-checks before start | two script-bug cycles; quoting retry while app stopped |
| SG-397 | muse-1.3, xhigh | query filter at 4 sites + tests | 482 s | 94 | yes | correct NOT EXISTS shape; found the countdown file the packet mis-cited | a test with only absence asserts; report overclaimed coverage and omitted publish hashes |
| SG-398 | muse-1.3, xhigh | deploy rider | 325 s | 97 | yes | clean rider; measured every UNVERIFIED value | — (A9 ask was impossible; packet) |
| SG-399 | muse-1.3, xhigh | shared filter param + export keys + tests | 1072 s | 93 | yes | classified every export reader; named that a file cannot hold its own hash | ran the gate from the repo root first (13 failed), ≈440 s lost |
| SG-400 | muse-1.3, xhigh | deploy rider | 407 s | 97 | yes | before-reads as a control for the new parameter; export never written | — |
| SG-401 | muse-1.3, xhigh | one-function filter + tests + test rework | 455 s | 97 | yes | kept one activity rule; FAIL-first held on every test | long report |
| SG-402 | muse-1.3, xhigh | deploy rider | 271 s | 97 | yes | never printed source text in G0; counted it | — |
| SG-403 | muse-1.3, xhigh | new service + router + flag + 9 tests | 497 s | 93 | yes | followed the locations gate exactly; single source for parts | create spans two commits (create_asset commits); terse report |
| SG-404 | muse-1.3, xhigh | deploy rider | 277 s | 97 | yes | proved the switch off from inside the container | — |
| SG-405 | muse-1.3, xhigh | 4 product files + 11 tests + 1 fixture | 565 s | 95 | yes | exact packet fidelity; every vacuity check tied to a test line | bare `assert` for type narrowing in product code |
| SG-406 | muse-1.3, xhigh | deploy rider | 293 s | 97 | yes | measured the module pairs before the recreate | approximate late stamps |
| SG-407 | muse-1.3, xhigh | 2 product files + 7 tests | 749 s | 94 | yes | caught every vacuity case with a line; counted queries with an engine hook | duplicated a write branch; approximate phase stamps |
| SG-408 | muse-1.3, xhigh | deploy rider | 265 s | 97 | yes | measured the module pairs before the recreate | report restates the packet |
| SG-409 | muse-1.3, xhigh | 2 new screen files + client + 20 tests + 1 backend test | 1507 s | 86 | yes | every vacuity case tied to a line; rounding hardened past the packet | breached the 1100 s stop unflagged (fifth); missed the edge case of its own minimum |
| SG-410 | muse-1.3, xhigh | deploy rider | 318 s | 96 | yes | measured the household count D74 rests on | report restates the packet |
| SG-411 | muse-1.3, xhigh | page form + client + component fix + 25 tests | 545 s | 96 | yes | inside the stop line with the pointer stub handed over; every vacuity case tied to a test | approximate line ranges and phase times |
| SG-412 | muse-1.3, xhigh | deploy rider | 231 s | 96 | yes | derived the CSS expectation and confirmed it unchanged | report restates the packet |
| SG-413 | muse-1.3, xhigh | live read-only proof (STOP taken) | 136 s | 97 | yes | stopped exactly where told, counts-only output | PB-3 lines describe unwritten tests |
| SG-414 | muse-1.3, xhigh | new page + 2 modules + 13 tests | 485 s | 96 | yes | inside the stop line again; property test on the raw numbers | phase times as stamp offsets |
| SG-415 | muse-1.3, xhigh | deploy rider | 222 s | 94 | yes | greps the new strings in the served bundle and CSS | garbled pre-state container id |
| SG-416 | muse-1.3, xhigh | new page + 2 modules + client fetch + 13 tests | 644 s | 97 | yes | probed jsdom's CSS parser first and asserted both style and `data-aspect` | phase seconds still marked `≈` |
| SG-417 | muse-1.3, xhigh | deploy rider | 279 s | 95 | yes | derived both empty sets and quoted them | garbled image id again (66 hex digits) |
| SG-418 | ember-1.1, xhigh | component + page move + 8 tests | 477 s | 97 | yes | every FAIL on a real assertion; exact integer phases | bold not asserted; amended a commit |
| SG-419 | ember-1.1, xhigh | deploy rider | 152 s | 98 | yes | 12-char ids as asked; named the wrapper/stamp gap | grep proves one string only |
| SG-420 | ember-1.1, xhigh | page state + client + 12 tests + 1 permitted old-test edit | 835 s | 95 | yes | T7b/T7c deferred-promise race tests; edited only the permitted lines | ran vitest from repo root first; refs read in render |
| SG-421 | ember-1.1, xhigh | deploy rider | 142 s | 97 | yes | four bundle greps incl. the prior slice's string | full ids beside the 12-char forms |
| SG-422 | ember-1.1 (paid), xhigh | new page + client + pure function + 39 tests | 308 s | 96 | yes | whole-body assertions; ran vitest from `frontend/` first time; one third of the expected time | names a substring path check as the catching assertion |
| SG-423 | ember-1.1 (paid), xhigh | deploy rider | 121 s | 98 | yes | 12-char ids throughout; exact integer phases; wrapper gap explained | grep proves strings only |
| SG-424 | ember-1.1 (paid), xhigh | 10 shots + measured mockup table | 613 s | 91 | yes | every row with a number; corrected three of the packet's expectations | missed tall garments cut in four tiles and a soft photo; server died with its launching call |
| SG-425 | ember-1.1 (paid), xhigh | 12 shots + measured mockup table | 304 s | 95 | yes | measured the crop outline 25.87 px off the photo; caught and retook its own two bad shots | missed the misplaced corner handles; overlong report paragraphs |
| SG-426 | ember-1.1 (paid), xhigh | small frontend fix, 10 tests | 199 s | 97 | yes | exact to the packet; named what jsdom cannot prove | wall-of-text report; JSX left unindented |
| SG-427 | ember-1.1 (paid), xhigh | deploy rider | 137 s | 98 | yes | control greps on the previous image; every id 12 chars | dense report; wrapper gap named without its seconds |
| SG-428 | ember-1.1 (paid), xhigh | backend rule + 8 tests | 330 s | 97 | yes | took the routes from the app, not a hand list; stopped on an old test instead of editing it | multi-clause report lines |
| SG-429 | ember-1.1 (paid), xhigh | deploy rider + two test lines | 144 s | 98 | yes | per-item status counts without an id; control on the previous image | ignored the one-fact-per-line limit |
| SG-430 | ember-1.1 (paid), xhigh | whole page rebuilt, 25 new tests, 5 old test files realigned | 491 s | 94 | yes | every look row built; disclosed the one edit outside its list with the failing assertion | kept a bare `1fr` grid track, so one long word widened the phone page; dense report |
| SG-431 | ember-1.1 (paid), xhigh | one CSS line + test, deploy rider | 141 s | 98 | yes | fail and pass quoted; controls on the previous image for every search | dense report; two full logs committed |
| SG-432 | ember-1.1 (paid), xhigh | layout route, panel, focus and scroll rules, 15 tests | 273 s (stamps) | 93 | yes | every behaviour right first time, checked in a browser; named its own missing assertion | a sticky panel in a column as short as itself |
| SG-433 | ember-1.1 (paid), xhigh | two style corrections + 3 tests, deploy rider | 171 s | 97 | yes | short logs as asked; controls on the previous image | left one census count unwritten behind "every count" |
| SG-434 | ember-1.1 (paid), xhigh | page relayout, off-screen photo swap, 14 tests | 365 s | 97 | yes | found and fixed its own timing fault (a reset wiping an early photo load) and reported it | stale header comment; dense report |
| SG-435 | ember-1.1 (paid), xhigh | two style touches + 2 tests, deploy rider | 161 s | 97 | yes | every census count written this time; controls on the previous image | a folder under `frontend/output/`, found and removed by itself; six health answers named, not quoted |
| SG-436 | ember-1.1 (paid), xhigh | page rebuild through optional props, 19 tests, six old test files | 478 s | 84 | after SG-437 | shared components unchanged for other pages, pinned against the old HTML; said plainly what jsdom cannot prove | put flex on the element that also holds text and buttons (I139); kept an old press handler where it now unmounts the file input (I140) |
| SG-437 | ember-1.1 (paid), xhigh | three corrections + 2 tests, deploy rider | 194 s | 97 | yes | both tests failed first for the right reason; image-to-image hashes explained the runtime `.pyc` files | dense report lines |
| SG-438 | ember-1.1 (paid), xhigh | editor rebuild on shared pieces, 16 tests, three old test files | 328 s | 96 | yes | moved the shared markup without changing the add page (pinned HTML); said itself which risk was only partly proven | overlapping phase times, a rounded total; dense report line |
| SG-439 | ember-1.1 (paid), xhigh | one style fix + test, deploy rider | 199 s | 97 | yes | re-measured image to image when the running container's `.pyc` files clouded the diff, and said so | a tag check misread an exit code, caught by itself; dense report lines |
