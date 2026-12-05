# P2 Wardrobe catalog — first design (draft, 2026-12-05)

**Approval:** D54 (owner, 2026-12-05, *"Both approved."*): draft P2's first design for mock clothes; one private look mockup; the permanent home of *kind* goes to the owner as its own decision before any build. Scope source: `docs/plans/2026-11-27-wardrobe-phased-plan.md` § P2 (D49). Nothing here is built; slice counts are the Architect's judgement, not measured.

## What the owner gets at the end of P2

A Wardrobe screen inside StorageGenie, hidden until the Architect's walk on mock clothes passes (D49):
- **Gallery** — square garment photos in a grid, grouped by part; filter chips for part, colour and wearer.
- **Viewer** — one garment large, its facts beside it, each fact showing where it came from (you, or a draft you accepted).
- **Editor / add** — take or pick a plain photo → crop (the original is kept, untouched) → part, main colour, optional second colour, optional label size, wearer → Save.
- **Wearer filter** — *Everyone*, each household person, *Unassigned*; remembered on this device. It organises one shared catalog; nothing is private.

## Fields (per garment)

| Field | Values | Required | Stored as (today's pattern) |
|---|---|---|---|
| Part | top · jacket · bottom · one-piece · shoes · accessory | yes | the item's *kind* — **home decided by D56** |
| Main colour | a fixed palette of 16 named colours with swatches | yes | assertion `plugin:wardrobe/colour` |
| Second colour | same palette | no | assertion `plugin:wardrobe/colour2` |
| Label size | free text, ≤ 12 characters | no | assertion `plugin:wardrobe/size` |
| Wearer | household person or Unassigned | yes (default Unassigned) | assertion `plugin:wardrobe/wearer` (a person id) |
| Photo | original + crop rectangle | yes | existing evidence storage; crop as numbers, never a new file over the original |
| Name | free text | no (gallery shows part + colour when empty) | `asset.display_name` |

Every field follows the existing assertion pattern (`backend/app/models/assertion.py:13-28`: value, `source_type`, `review_state`), so "each field shows its source" comes from data already kept. **Not now** (D49 plan): brand, material, season, price, tags, warmth and formality (P3).

## Leakage rules (what the walk checks)

- A garment never appears in Pantry, its counts, its kind tabs, expiry views or reminders; a Pantry item never appears in Wardrobe.
- Wardrobe is absent from the menu, its own address answers *not found*, and the general catalog leaves garments out until the switch flips.
- No paid AI, no new service (D49).

## Slices (judgement; Muse xhigh; each build split where it nears the 1100 s stop)

| ID | Kind | What | Waits on |
|---|---|---|---|
| W-a0 | build (read-only) | Inventory of every reader of kind, `asset_type` or kind assertions (about 20 backend files) — added by D56's review | D56 |
| W-a | build | Clothing module registered (no expiry); *kind* home per D56; leakage filters on list, counts, expiry and reminders; tests | D56 |
| W-b | build | Wardrobe API: create/read/update a garment with its fields; wearer list from household people | W-a |
| W-c | build | Add flow: photo → crop (original kept) → fields → save; hidden route | W-b |
| W-d | build | Gallery + viewer + editor, filters, per-device wearer memory | W-c |
| W-e | shots | 375 and 1440, light and dark, against the approved mockup | W-d |
| — | riders | one deploy after each rated build (4) | each build |
| walk | Architect | phone add → correct → find after reload, across wearers, no Pantry/expiry leakage, on mock clothes | W-e |

Every packet: Gemini second opinion (D51/D702); near live data, the SG-376 line banning `find`/`ls`/`stat` on live paths (I72); browser drivers started in the background, log read by file (I69).

## The look

One private mockup, approved under D54: Wardrobe gallery, viewer and add sheet in the approved Midnight look (D40/D41: Instrument Sans, square corners; tokens `frontend/src/theme/tokens.css`), taking tandpfun/wardrobe's gallery-first layout (MIT) as reference. Link recorded in `STATE.md` once published.

## Open: where *kind* permanently lives → D56 (owner)

Today the catalog's kind is computed per read: the newest accepted `plugin:expiry-tracker/classification` category, else `asset.asset_type` (`backend/app/services/effective_kind.py`, D50 bridge). A garment's part needs a home, and Pantry's bridge was promised a permanent one at P2.

**D56 final text (reviewed D56-A/B, Gemini, `docs/reviews/review-ledger.md`; owner's pick pending):** K1 assertions only · K2 two columns on the item · K3 reuse `asset_type` · **K4 a side table (recommended)** · K5 defer. K4 as reviewed: table `asset_kind(asset_id, module, kind, source_assertion_id nullable)`; a row written when an item is created and whenever its kind is accepted; every catalog read uses it (one rule, `json_extract` retired); module `pantry`, `clothing`, or empty = no module yet (the temporary map moves into the backend); live rows backfilled once by their own deploy slice after a fresh backup, with no existing item or fact row changed (D50); undo = previous image + drop the table, only while Wardrobe is hidden and holds only mock garments. Before the live backfill: W-a0 inventory, migration up/down/up on a scratch copy, read parity including tie order, zero-leakage tests over every reader, restore drill re-run with the table.

## D58 final text — how the kind table is built and shipped (reviewed WA-A/B, Gemini; owner's pick pending)

Options: S1 one build · **S2 three builds (recommended)** · S3 two builds; backfill B1 inside the migration · **B2 its own slice (recommended)** · B3 at start-up.

Recommended order: **W-a1** table + model + migration (with downgrade) + one `refresh_asset_kind` function that applies today's rule (accepted classification wins, else `asset_type`; module `pantry` for `food_beverages`, `clothing` for garment parts, else empty), called in the same transaction by every writer — item create (`asset_service.py:46`, `candidates.py:889`), every kind accept, every `asset_type` change (`update_asset`), found by criterion with a committed hit map — plus an idempotent backfill command that only inserts missing rows; parity tests incl. ties; readers untouched → deploy → **backfill slice (owner first):** fresh backup, restore it to scratch, dry-run the backfill there with zero differences against today's rule, then run live; `asset`/`assertion` counts and checksums unchanged → **W-a2** every reader on the table, one tie order → deploy → **W-a3** module filters at every leak site (expiry status without a category, reminders, exports, planning, unfiltered list/facets, empty saved searches) + Clothing module registered (hidden) → deploy. 3 builds + 3 deploys + 1 backfill slice; a build is split again when its file count nears SG-371's (10 files + schema).
