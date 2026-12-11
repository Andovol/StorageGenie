# SG-414 audit — W-d1: hidden `/wardrobe` gallery, distortion-free crop tiles (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag.** Engine **485 s by the wrapper** (17:30:01Z–17:38:06Z), 418 s by the builder's stamps, against ≈650 s expected — inside the 1100 s stop line. Gate by the report: frontend **97 files / 697 passed, 0 failed** = 95/684 + 2/13 new, exact; `*sg414*`, `*sg411*`, `*sg409*` twice (6 files / 58); eslint clean on changed files; build clean.

**Checked by me, not taken from the report:**
- `git diff --stat 8f6e9b21..a3441a8a`: 16 files — `App.tsx` (+3), `client.ts` (+21, additions), new `cropFrame.ts`, `parts.ts`, `WardrobeGalleryPage.tsx`, `WardrobeAddPage.tsx` (17 lines: `PARTS` import + the link), `tokens.css` (+16, one grid class, allowed), two new test files, worklogs. Within the ceiling; no old test edited.
- `npx vitest run sg414 sg411 sg409` locally: **6 files / 58 passed**.
- The three `cropFrame` worked cases were recomputed by SG414-B and by the builder, all equal to the packet.

**Noted, not a defect:** `/wardrobe/:id` matches no route until W-d2 — the shell renders with an empty page (report § REMAINING). Hidden behind the switch; W-d2 defines it.

**Deductions:**
- −2 phase times given as stamp offsets (`0215→0633`) rather than computed seconds per phase, as A1 asked.
- −2 report says "push commands literal below" but the publish block is not in the report (it is in the receipt note, which holds).

`slowest_waste`: none named.
