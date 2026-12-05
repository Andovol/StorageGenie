# SG-379 audit — shots, stage C tail s15–s20 (Muse 1.3 Contributor, xhigh)

**Verdict: 90, no flag. 12 shots, every DOM read in `SG-379_shots/INDEX.md`, 393 s by stamps. The Architect opened all 12 images.** The tail holds: *Add item* on one line, square inputs and drop zone, 44 px add buttons, review date beside its app-words date, List cue and cut column at 375, no *Use it up* heading, 13 px Details, link-coloured Evidence.

| ID | Finding (shot) | Status |
|---|---|---|
| I61 | **Product gap from D50 (SG-371):** item page *Details* reads *Kind of item: Uncategorized* while the header and *Kind of item* read *Food & beverages* (09–12). Details prints the stored core `asset_type` statement (`frontend/src/routes/AssetDetailPage.tsx:~340, ~396`), not the effective kind. The builder named it but excused it as a seed artifact — it is what every hand-added food item shows | FIX QUEUED — SG-381 |
| I62 | Add page inputs 36–38 px tall at 375 (03); *Choose files* / *Take a photo* ≈24 px (03, 04) — under the 44 px floor | OPEN — pre-existing, design backlog |
| I63 | *Attach a photo* under the item photo reads as plain text beside the *Open full size* link, on a lower baseline (09–12) — not seen by the builder | OPEN — design backlog |
| I64 | Review card at 375: *Reject* wraps alone onto a second row; *Hold / Unknown* is unclear wording (05) — wrap not seen by the builder | OPEN — design backlog |
| I65 | Pantry at 375: *EXPIRED* above *Expired 7 days ago* says the same thing twice; photo-less tiles are tall empty boxes (01) | OPEN — design backlog |
| I66 | Item page at 1440: the photo column ends at ≈680 px while the right column runs to ≈1460 px — a large empty left area (10, 12) | OPEN — design backlog |

Deduction: −10 — I61 excused instead of named as a defect; I63 and I64 visible in the images and not named.
