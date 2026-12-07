# SG-403 audit — W-b1: hidden Wardrobe API (Muse 1.3 Contributor, xhigh)

**Verdict: 93, no flag.** Engine 497 s (20:40:25Z–20:48:42Z) against ≈800 s expected. Gate **919 passed, 0 failed, 2 deselected** = 910 + 9 new, exact. `ruff` clean. Publish verified by me: `origin/automation` = `faa85f30`, note `Dispatch-ID: SG-403` present.

**Checked by me, not taken from the report** (`git diff 7b76e07c..HEAD -- backend/app`, read whole):
- `config.py` one flag, default `False`, locations-style comment; `main.py` one import, one include.
- `api/v1/wardrobe.py`: router-level dependency → 404 when off (locations pattern); palette, create (201), list, read.
- `services/wardrobe.py`: part set derived from `MODULE_FOR_KIND` (no second list); validation before any write (part, both colours in the palette, size ≤ 12, wearer a user of this household); unknown household → 404 on every path; list = one `only_module(..., "clothing")` query ordered `(created_at, id)` desc + one batched accepted-assertion read; read → 404 for a non-garment or another household's id. No plugin registered.

**Deductions:**
- −3 **create is not one transaction** as the packet asked: `asset_service.create_asset` commits on its own (`asset_service.py` ~`:107`), then the four `upsert_assertion` calls commit separately — a failure between them would leave a garment without its colour. Validation runs first, so no known input triggers it. Fix in W-b2 (create the asset and its facts in one commit).
- −2 report too terse to audit from alone (15 lines; A7 marks the per-garment-query check unproven by test — I confirmed the single batched read by reading the code); R1's pre-change state relies on POST → 405.
- −2 list filters (part, colour, wearer) run in Python over every garment of the household — fine at household scale, noted for W-d's gallery.

`slowest_waste`: none.
