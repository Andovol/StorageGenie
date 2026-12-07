# W-b — Wardrobe API (slicing, 2026-12-07)

Authority: D49 (P2 approved: *"Both approved."*, 2026-11-27), D54 (P2 design), D58 (W-a order, done), D70 (*"D70 - ok"*: the Pantry screen switches to `module=pantry` inside the first Wardrobe screen slice). Design `docs/plans/2026-12-05-p2-wardrobe-design.md` § Fields and § Slices (W-b). L3: these are the Architect's.

**What W-b gives:** an API to create, read, list and update a garment with the design's fields. **No screen** (W-c builds the add flow, W-d the gallery). **Hidden:** every route sits behind a new flag `sg_wardrobe_enabled` (default off, the `sg_locations_enabled` pattern, `backend/app/api/v1/locations.py:23-28`): off → every Wardrobe route answers 404. The flag flips only on the owner's word after the Architect's mock-clothes walk passes (D49). So **nothing changes for the owner** when a W-b slice deploys.

**Data, per the design's table (no migration):**
- A garment is an `asset` whose `asset_type` is its part (`top` · `jacket` · `bottom` · `one-piece` · `shoes` · `accessory`); `refresh_asset_kind` then writes `asset_kind` with module `clothing` (`backend/app/services/asset_kind.py`, `MODULE_FOR_KIND`). W-a3 already keeps such an item off every Pantry and expiry surface.
- Main colour, second colour, label size and wearer are accepted assertions written by `upsert_assertion` (`backend/app/services/assertion_service.py`) under `plugin:wardrobe/colour`, `plugin:wardrobe/colour2`, `plugin:wardrobe/size`, `plugin:wardrobe/wearer`; `source_type` records who set them (each fact shows its source). **No plugin is registered**: a registered taxonomy would add categories to `taxonomy_categories()`, which Pantry, expiry and analytics read.
- Wearer: a `user` of the same household (`GET /v1/households/{id}/users` already lists them); *Unassigned* = no wearer assertion.
- Palette (judgement, uncalibrated — easy to change, `G-A9`): 16 slugs `black, white, grey, navy, blue, light-blue, green, olive, yellow, orange, red, pink, purple, brown, beige, cream`, served by the API so screens never hard-code it.
- Photo: W-c (existing evidence storage; crop as numbers).

| Slice | What |
|---|---|
| **W-b1 (SG-403)** | Flag; router `/v1/wardrobe` gated; `GET /palette`; `POST /garments`; `GET /garments` (filters part, colour, wearer incl. `unassigned`); `GET /garments/{id}` (a non-garment id → 404). Rider SG-404. |
| **W-b2** | `PATCH /garments/{id}` (any field; a part change moves the kind through the real writer); with the flag off the general catalog list and facets leave `clothing` out (design § Leakage rules: "the general catalog leaves garments out until the switch flips"). Also: create a garment and its facts in **one** commit (SG-403 audit: `create_asset` commits on its own first). Rider after it. **W-b2 lands before the flag ever flips** (SG403-B: with the flag off no garment can be created, so the catalog cannot show one before W-b2). |

Then W-c (add flow, hidden route; the Pantry `module=pantry` switch per D70), W-d (gallery), W-e (shots), the walk.
