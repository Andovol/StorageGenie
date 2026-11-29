# Second-opinion context pack — the catalog and the review card (stage C polish C)

**Prepared by:** the Architect, 2026-11-29. **Trigger:** `SECOND_OPINION.md` T3 (a packet with design choices no earlier review covered). **Blind by construction:** the Architect's packet is not in the repository. Do not open `STATE.md`, `docs/decisions/`, `docs/packets/SG-356*` or any other `docs/reviews/*` file.

## The problem in plain words

The catalog (the grid of everything owned, title *Your things*) and the review card (where an AI-suggested item is checked before it joins the catalog) carry small faults found across several audits: repeated words, a count that disagrees with what is shown, names cut short on a phone, and developer words. One polish slice closes them; it is the last before stage C closes. The questions are the shape of each fix.

## The evidence, verbatim

From `docs/worklogs/SG-340_audit.md` (images `docs/worklogs/SG-340_shots/`):

- **I42:** *"Food & beverages under every card — the same words twelve times."* (image 01, 03)
- **I37:** *"Title says 13 things while the grid shows 10 cards (counts packs)."* (image 01)

From `docs/worklogs/SG-345_report.md` (images `docs/worklogs/SG-345_shots/`): **T9** *"Chopped Tomat… truncated at 390"* (image 04: 3-across grid at 390). And from `SG-345_audit.md`: *"I42 different (manual adds read Uncategorized)."*

From `docs/worklogs/SG-326_audit.md` (review card, its shots):

- **I8:** *"Review card shows raw values in inputs: Kind of item `unknown`, Status `ACTIVE`."*
- **I11:** *"Confidence: 0.97 · Source: extraction / deterministic under every field — developer words."*
- **I12:** *"Page title Review workspace above Check this item — two headings, the first developer-ish."*
- **I13:** *"Capture form's formats note still 11 px."*

**Binding (not reopened):** design quality is first-class (owner); the *Midnight* look, Instrument Sans, square corners; the grid groups same-name packs into one card with *N packs* (owner-approved redesign); frontend preferred over backend; **no provider or image spend this stage**; text floor 13 px; controls ≥ 44 px at 390. The Wardrobe module (clothing, `docs/plans/2026-11-27-wardrobe-phased-plan.md` P2) will reuse the catalog grid with its own kinds.

## Where it lives

| What | Where |
|---|---|
| Grid card (name, kind line) | `frontend/src/components/catalog/ProductCard.tsx` (name `:~186`, kind `:~239`); CSS `.sg-card-name` / `.sg-card-kind` `frontend/src/theme/tokens.css:~202-236` (kind hidden under 640 px, name one line with ellipsis, 13 px narrow) |
| Grid / table | `frontend/src/components/catalog/ProductGrid.tsx` (table name cell `:~177-188`) |
| Title count | `frontend/src/components/shell/AppShell.tsx:~72-78`, fed `titleCount={displayed.length}` from `frontend/src/routes/CatalogPage.tsx:~344` |
| Kind labels | `frontend/src/lib/labels.ts` (`labelAssetType`) |
| Review page and card | `frontend/src/routes/ReviewPage.tsx:~100` (title), `frontend/src/components/CandidateCard.tsx` (provenance line `:~156`, `labelSourceWord` `:~71`, field labels `:~51`) |
| Formats note | `frontend/src/components/AssetForm.tsx:~366` (`manual-formats-note`, 11 px) |

## The questions — options WITHOUT the Architect's pick

**Q1 — The kind under every card (I42).** (a) drop the kind line from the card; (b) show it only when the visible cards are not all one kind (or when no kind filter is on); (c) show it only for *Uncategorized* as a nudge to set one; (d) keep it, quieter.

**Q2 — The title count (I37).** (a) count cards (what the grid shows); (b) count packs and say so (*13 packs in 10 things*); (c) count things and drop packs from the title entirely.

**Q3 — Names cut at 390 (T9).** (a) wrap the name to two lines, then ellipsis; (b) two cards across instead of three at 390; (c) smaller type; (d) keep one line, the full name on the item page.

**Q4 — The review card (I8, I11, I12).** Raw values (`unknown`, `ACTIVE`): (a) map to words (*Not chosen yet*, *Live*); (b) hide fields a person should not edit. Provenance under every field: (a) drop it; (b) one line for the whole card (*Read from your photo*); (c) show it only where confidence is low. Two headings: (a) one heading *Check this item*; (b) keep both, the first renamed.

**Q5 — Anything else** on these two pages a person on a phone would trip on (`opinion` allowed, labelled), including I13.

## Closing section — whole approach

Is one build slice plus a separate old-test alignment slice the right cut for this, given the catalog and the review card are different pages? Name what the build must prove on screen.
