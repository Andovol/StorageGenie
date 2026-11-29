# SG-358 audit — shots of polish A and C (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag. 11 shots at 375 and 1440, every DOM proof in `SG-358_shots/INDEX.md`; blocked review state reached; ≈728 s. Polish C shows as designed (02, 07–11 opened by me). Design notes named real defects this time.**

| Check | Evidence | Result |
|---|---|---|
| Dispatch | `result=done id=SG-358 exit=0 published_head=yes` | ok |
| 02 (opened) | 3 across, no kind line, *10 things*, *Chopped Tomatoes in…* on two lines; filter tabs *All / Uncategorized* only | C ok; **I43** |
| 06 (opened) | header *Add item* wraps to two lines; inputs and drop zone with rounded corners; *Add several from photos* small | **I44, I45** |
| 08 (opened) | one heading, *Name / Use by / Lot*, no Confidence, square, 44 px actions; *Use by* shows `06/20/2027` | C ok; **I46** |

## Issues

| ID | Issue | Status |
|---|---|---|
| I43 | **Hand-added and imported items file as *Uncategorized* in the catalog's filter and List**: the catalog's kind reads core `asset_type` (`CatalogPage.tsx:163`, facets `backend/app/api/v1/assets.py:281`), which seeded data fills with expiry ids (`labels.ts:100-114`) but the add form sends `unknown` (SG-347, by the SG-346 Q3 pick) and the review card now hides. Live since `release-sg349` | NEEDS DECISION — app-database write semantics and Wardrobe kinds; second opinion first |
| I44 | Header *Add item* wraps to two lines at 375 on every page but the catalog (06, 08–11) | FIX QUEUED → stage C tail |
| I45 | Add page: inputs and drop zone keep rounded corners (6 px); *Add several from photos* 26 px, *Add to catalog* 40 px at 375 | FIX QUEUED → stage C tail |
| I46 | Native date inputs on the add page and review card show browser order (`06/20/2027`) without the app-words date (T13 fixed only on the item page) | FIX QUEUED → stage C tail |
| I47 | List view at 375: CATEGORY header cut until scrolled, no hint the table scrolls (04) | FIX QUEUED → stage C tail |

Deduction: −5 — design notes call I43 a seed artefact ("the seed's plugin classification does not set the core category") rather than the product path it is.
