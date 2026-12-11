# W-c — Wardrobe add flow (slicing, 2026-12-10)

Authority: D49 (P2 approved), D54 (P2 design `docs/plans/2026-12-05-p2-wardrobe-design.md` § Fields, § Leakage rules, § Slices W-c), D70 (*"D70 - ok"*: the Pantry screen switches to `module=pantry` inside the first Wardrobe screen slice), D72 (*"D72 - ok"*: start W-c). L3: these slices are the Architect's. **The switch `sg_wardrobe_enabled` stays off in every slice and every deploy; it flips only on the owner's word after the mock-clothes walk.**

**What W-c gives:** on a hidden page, take or pick a photo → crop it (the original file is kept, the crop is stored as numbers) → part, colours, size, wearer, name → save. Nothing in the menu. With the switch off the page shows *not found* (it asks the API, which answers 404) — no second, frontend-only switch.

**Facts measured for this plan (2026-12-10):**
- `POST /v1/evidence` only stores the file (`backend/app/api/v1/evidence.py:44-115`): no job, no provider call, no spend; the 20 MB upload cap applies (`AGENTS.md`).
- `create_asset` already links evidence (`evidence_ids` → `asset_evidence`, `backend/app/services/asset_service.py:79-84`); the garment create does not pass any yet.
- The frontend has no crop or image library (`frontend/package.json`: react, react-router, react-query, lucide, a font). The crop box is built by hand with pointer events — **no new dependency** (judgement: one rectangle does not justify one).
- Routes live in `frontend/src/App.tsx:186-197`; pages in `frontend/src/routes/`.

**Crop as numbers (judgement, easy to change — `G-A9`):** one accepted assertion `plugin:wardrobe/crop` holding `{"x","y","w","h"}` as fractions of the original image (0–1, `w,h > 0`, `x+w ≤ 1`, `y+h ≤ 1`). Fractions survive any thumbnail size. No crop = the whole photo.

| Slice | What | Size (judgement, 20–30 min target) |
|---|---|---|
| **W-c1** | API: create takes `evidence_id` (optional in the API, must be an evidence row of the same household; **the add screen always sends one**, which is how design § Fields' "photo required" holds — judgement: making the API require it would rewrite every garment fixture in SG-403/405's 20 tests for no user-visible gain) and `crop` (optional, only with a photo); `PATCH` can change both; read and list return `photo: {evidence_id, crop}`. Also I102: replace the three bare `assert`s in `wardrobe.py` with `if` narrowing. Rider after it. | backend only, ≈ SG-405 |
| **W-c2** | Screen, part 1: hidden route `/wardrobe/add`; probes `GET /v1/wardrobe/palette` → *not found* page on 404; photo pick (`<input type=file accept="image/*" capture="environment">`) → upload → the crop box (drag a rectangle, original shown whole, numbers out). Component tests only. Rider after it. | new page + one component |
| **W-c3** | Screen, part 2: the fields (part chips, palette swatches for both colours, size, wearer from `GET /v1/households/{id}/users` with *Unassigned*, name) → save → *Saved* state with *Add another*; error states for 413/422. Rider after it. | form + save |
| ~~**W-c4**~~ **dropped 2026-12-11 (D77 O1)** — SG-413's live proof found `module=pantry` 4 items vs `category=` 1 (the D65 items, no accepted classification); the owner keeps the Pantry on the AI's accepted classification. Was: | D70: the Pantry screen reads `module=pantry` instead of `category=`, with before/after shots at 375 and 1440 proving no Pantry item moved. Rider after it. | one page's query + shots |

**Crop frame (for W-c2):** the crop's fractions are of the image **as displayed upright** — browsers apply EXIF orientation, and the server's thumbnails do too (`ImageOps.exif_transpose`, `backend/app/services/evidence_service.py:122`); W-c2's packet must check a rotated-EXIF photo.

**I104 (pre-existing, found by SG407-A, 2026-12-10):** `POST /v1/evidence` reuses any stored row with the same bytes regardless of household (`evidence.py:76-78`, `evidence_service.py:196`; `evidence.sha256` is globally unique, `models/evidence.py:24`), so household B can be handed household A's row. One household is live, so nothing is exposed today; the fix needs a schema change on the live database → the owner's decision (reviewed first). The garment API refuses another household's photo either way (SG-407 C3).

Then W-d (gallery, viewer, editor, filters), W-e (shots of every Wardrobe screen against the approved mockup), **I101** (with the switch off, `GET /v1/assets/{id}`, exports and `POST /v1/assets` still see clothing — fix or accept before the flip), the walk.

**Every packet:** Gemini second opinion A/B (D51/D702); the I72 line on live paths; screen packets name `frontend/src/theme/tokens.css` and the D40/D41 look (Instrument Sans, square corners, Midnight palette), prove text pairs from the DOM in light and dark (13 px floor), give the build command literally from the repository root, set `VITE_API_BASE` for any scratch app, start servers in the background.
