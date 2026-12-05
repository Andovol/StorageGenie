# SG-383 audit — remaining D50 shots, I59/I61/I67 browser proofs (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag. 7 shots with `INDEX.md` (510 lines) and `proofs.json`; ≈1068 s engine (14:41:42–14:59:30 UTC), inside the 1100 s stop. Driver run in the background with PID and log reads (I69 lesson applied). The Architect opened all 7 images.**

| Proof | Result |
|---|---|
| s25 question | dialog message verbatim *This will clear the active date; the old value stays in the audit.*; *Cancel* → 0 requests to `/v1/assets/` in 3 s; Yogurt's date read back unchanged |
| I59 in a browser | `/v1/taxonomy` held (`requestPaused`, intercept-all after the narrow pattern never fired — named); *Olive Oil extra* and `3` typed while held, still there after it landed; select *Food & beverages* (03) |
| I61 | Details: one *Kind of item: Food & beverages*, no *Uncategorized* (04, 05) |
| I67 | one *Older kind: Uncategorized* chip with *Remove*; after *Remove* the list request carries no `asset_type` (06, 07) |
| s25 older text | *Drill* shows *Hardware & Tools* above *Choose a kind* (01) |

| ID | Finding (shot) | Status |
|---|---|---|
| F3 | The old *Uncategorized* search lists *Olive Oil* and *Yogurt*, food items (06, 07): their stored `asset_type` is still `unknown`, so the old filter matches them — exactly the D50 promise (*"Searches you already saved … return the same items as before"*), but it reads oddly beside the chip | OPEN — by design (D50); owner may revisit with P2's permanent *kind* |
| I70 | A pack line with no unit reads *1 · added 5 Dec* (04, 05) | OPEN — design backlog |
| I71 | Side panel: the older kind text sits above the select, off the label's line (01); *Metadata* heading (I68) | OPEN — design backlog |

Deduction: −5 — I70/I71 visible in its images and not named.
