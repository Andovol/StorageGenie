# SG-380 audit — shots, D50 s21–s25 + I59 browser check (Muse 1.3 Contributor, xhigh)

**Verdict: 74, flag (stop rule). 9 of 11 shots taken; no `INDEX.md` — the per-shot DOM proofs were lost; shots 10–11, the s25 date-clear question and the I59 browser check never ran. 1247 s engine (14:07:24–14:28:11 UTC) — past the 1100 s stop rule, the fourth Muse breach (SG-271, SG-336, SG-371). Report honest: `Verification: FAIL`, every REMAINING named, cause C1 named (a driver call outlived its 120 s tool wait, a second run truncated its log and hung). The Architect opened all 9 images.**

| ID | Finding (shot) | Status |
|---|---|---|
| I67 | **Product defect from D50 (SG-371):** an old saved search shows *Older kind: Uncategorized* three times — toolbar labels, filter list beside *Clear all*, content chip with *Remove* (05, 06; `CatalogToolbar.tsx:~143`, `CatalogPage.tsx:~305, ~393`). SG-371 G3 asked for one chip | FIX QUEUED — SG-381 |
| I68 | Side panel heading *Metadata* is developer wording; *Save changes* and the amount buttons are small (09) | OPEN — design backlog |
| I69 | Shots slice lost its DOM proofs to a driver run held in the foreground tool call (C1) | FIX QUEUED — SG-383 starts the driver with `nohup … &` and reads its log by file |
| F1 | Old *Uncategorized* search lists the hand-added *Milk* too: classification never writes `asset_type`, so `asset_type=unknown` still matches it — the same items as before D50, as promised | ok — reported, not a defect |
| F2 | Tab *Food & beverages* = 4 items, 3 cards: same-name packs fold into one card | ok — by design (SG-331) |
| — | D50 holds where shot: tabs by effective kind (01–02), Gone scope (03–04), item page *Kind of item* (07–08), side panel kind is a select (09) | ok |

Remaining work moves to SG-383 after SG-381 and its rider: Drill panel, I59 held-taxonomy check, s25 question, and the fixed Details and chip, with DOM proofs.
