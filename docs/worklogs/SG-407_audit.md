# SG-407 audit — W-c1: garment photo + crop in the API; I102 (Muse 1.3 Contributor, xhigh)

**Verdict: 94, no flag.** Engine 749 s by the wrapper (21:06:58Z–21:19:27Z), ≈690 s by the builder, against ≈600 s expected. Gate **937 passed, 0 failed, 2 deselected** = 930 + 7 new, exact. `ruff` clean. Publish verified by me: `origin/automation` = local HEAD, note `Dispatch-ID: SG-407` present.

**Checked by me, not taken from the report** (`git diff 4928b780..HEAD -- backend/app`, read whole):
- Only `services/wardrobe.py` and `api/v1/wardrobe.py` changed. The photo is linked by the service's own `asset_evidence` insert (existing pair skipped), never through `create_asset`'s `evidence_ids`, so an unnamed garment stays unnamed.
- Validation before any write: evidence exists, same household, `image/` media type; crop exactly `{x,y,w,h}`, numbers (bool refused), in bounds; crop needs a photo (current or new); `evidence_id: null` refused.
- Patch: a new photo keeps the old link, clears the crop unless one is sent; `crop: null` clears; `version` moves once (one `update_asset` call).
- Photo and crop added to `WARDROBE_FIELDS`, read in the existing single batched query; C5 counts assertion queries (1 vs 3 garments equal).
- I102: the three bare `assert`s became explicit `raise AssertionError` guards — they survive `-O`. I102 closed.

**Deductions:**
- −3 the crop-write branch is written out twice in `_write_patch_photo_facts` (new photo + crop, crop alone); `_write_patch_optional_fact` already does exactly that — a later edit has two places to keep equal.
- −3 phase seconds given as approximations (`≈`) rather than from quoted stamps; engine 15 % over the estimate.

`slowest_waste`: none.
