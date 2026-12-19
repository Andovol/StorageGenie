Second opinion, Phase A (blind), for StorageGenie, review I101-A. You are asked for your own pick; nobody's pick is shown to you. Read `docs/plans/2026-12-05-p2-wardrobe-design.md` (§ Leakage rules), `backend/app/services/asset_kind.py`, `backend/app/api/v1/assets.py`, `backend/app/api/v1/exports.py`, `backend/app/api/v1/wardrobe.py`, `backend/app/services/wardrobe.py`, `backend/app/api/v1/relations.py`, `backend/app/api/v1/locations.py`, `backend/app/api/v1/plugins.py`, `backend/app/main.py`. List every file you read beyond those.

## The situation

StorageGenie keeps one table of items. Each has an `asset_kind` row with a module: `pantry`, `clothing` or none, computed by `refresh_asset_kind` from the item's kind word. The hidden Wardrobe sits behind `sg_wardrobe_enabled`, off on the live app. With it off every `/v1/wardrobe/…` route answers 404, so no garment can be made through the Wardrobe. The approved rule: *"Wardrobe is absent from the menu, its own address answers not found, and the general catalog leaves garments out until the switch flips."* The live app holds no item in the `clothing` module (counted 2026-12-19: none = 3, pantry = 4).

## Two facts, reproduced on a throwaway database with the switch off

1. **Known (I101):** a garment is left out of the list, counts, expiry and reminders, but `GET /v1/assets/{id}` answers it, the other `/assets/{id}/…` routes act on it, and `GET /v1/export` carries it.
2. **New:** `POST /v1/assets` with `asset_type` *shoes*, *top* or *accessory* answers 201, and the item is then **missing from the catalog list**; *unknown* and *electronics* are listed. The kind word alone puts it in `clothing` (`MODULE_FOR_KIND`), the list leaves `clothing` out, and the Wardrobe that would show it is off. Import candidates write an `asset_type` read by the AI from a photo the same way (`backend/app/services/candidates.py`, `_create_asset_for_candidate`), so a photographed pair of shoes or a phone accessory could vanish for its owner (not reproduced through an import).

## The questions

**Q1 — fact 2, the vanishing item:**
- V1: with the switch off, `refresh_asset_kind` writes no module for a clothing kind; such items stay in the general catalog.
- V2: the list hides only items the Wardrobe made (they carry `plugin:wardrobe/…` facts), not every item whose kind word is a garment part.
- V3: refuse garment part words as `asset_type` on the general routes while the switch is off.
- V4: leave it; the switch will flip.

For each: what happens to these items when the switch is turned on, and when it is turned off again after real clothes exist?

**Q2 — fact 1, reading one garment by its id with the switch off:**
- G1: every route with an asset id in its path answers 404 for a garment, through one shared dependency.
- G2: only `GET /v1/assets/{id}` does.
- G3: accept it: ids are not guessable and nothing links to them.

**Q3 — the export with the switch off:**
- E1: leave garments out; E2: leave them out and say how many were left out; E3: keep them, because an export is the person's own full copy and each row already carries its module.

**Q4 —** what else in `backend/app` shows or touches a garment with the switch off that the three questions miss: chat, duplicate detection on import, enrich, review tasks, relations from another item, locations?

For each question: your pick, the strongest case against it, and the observation that would change your mind. `file:line` for every claim about the code; label anything without evidence `opinion`. Under 500 words. Do not ask questions back.
