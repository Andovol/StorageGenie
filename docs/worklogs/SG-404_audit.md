# SG-404 audit — deploy rider serving W-b1 (SG-403), switched off (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** Engine 277 s (20:50:09Z–20:54:46Z) against ≈350 s expected. State **S1, no rollback**; healthy 5 s after the recreate. Publish verified by me: `origin/automation` = `52dddb48`, note `Dispatch-ID: SG-404` present; commit touches only `docs/worklogs/SG-404*`.

**Checked by me, not taken from the report:**
- Runtime diff = the four derived files (`api/v1/wardrobe.py`, `services/wardrobe.py`, `config.py`, `main.py`) + the added test; served hashes = `HEAD`.
- Switch served off: `settings.sg_wardrobe_enabled` → `False` inside the running container; Wardrobe routes 404 before (no route) and after (switch).
- Analytics 21 stats identical, facets identical, taxonomy 6 categories before and after (no plugin registered), census 31 names identical to SG-402's.

**Deductions:** −3 none of substance.

`slowest_waste`: none.
