# SG-409 audit — W-c2: hidden `/wardrobe/add`, upload, hand-built crop box (Muse 1.3 Contributor, xhigh)

**Verdict: 86, flag: budget stop rule breached.** Engine **1507 s by the wrapper** (21:57:48Z–22:22:55Z), 1447 s by the builder, against ≈800 s expected and the **1100 s stop line** — the report states 1447 s but never says the stop rule fired or why it went on (≈535 s spent in a fix loop on test stubs, rounding and mocks). Gate by the report: frontend **93 files / 659 passed, 0 failed** = 91/639 + 2/20 new, exact; backend `test_sg409_exif_thumbnail` + `test_evidence_upload` 31 passed; eslint and build clean.

**Checked by me, not taken from the report:**
- `git diff --stat 8323acc7..54a488e9`: 15 files — `App.tsx` (+3), `client.ts`, new `WardrobeAddPage.tsx`, new `CropBox.tsx`, `tokens.css` (+21, the handle hit area, allowed by the ceiling), the two frontend tests, the backend test, worklogs. Within the ceiling; no dependency or lockfile.
- `npx vitest run sg409` locally: **2 files / 20 passed**.
- `CropBox.tsx:36-53, 80-140` read: live `getBoundingClientRect` per move; create uses min/max of anchor and point (drags up-left work); move caps at `1 − w`; resize keeps the fixed edges.

**Defect found by me — I105 (small, open, into W-c3's packet):** the 0.05 minimum does not hold at the right or bottom edge. `normalizeRect` caps `w` at `1 − x` *after* applying the minimum (`CropBox.tsx:47-48`: `nw = Math.min(MIN, capW)`), so a rectangle started at x = 0.98 gets w = 0.02. The fix moves the origin back (`x = 1 − 0.05`) instead. T8's "tiny drag" ran away from the edge, so no test caught it.

**Deductions:**
- −8 stop rule breached (1447 s against 1100 s), unflagged in the report — the fifth Muse breach on this lane (SG-271, SG-336, SG-371, SG-380).
- −4 I105: a packet rule (minimum 0.05) not met at the edges; the report's A6 says "crop<0.05: … All proven".
- −2 phase seconds approximate (`≈`), as in SG-407.

`slowest_waste`: the ≈535 s fix loop — a jsdom `PointerEvent` stub found by trial; next screen packet with pointer tests names the stub (`PointerEvent` as `MouseEvent` subclass, `setPointerCapture` no-op) up front.
