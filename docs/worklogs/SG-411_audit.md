# SG-411 audit — W-c3: fields, save, Saved + Add another; I105 (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag.** Engine **545 s by the wrapper** (16:24:09Z–16:33:14Z), 482 s by the builder's stamps (1797006258–1797006740), against ≈900 s expected and the 1100 s stop line — the first Muse screen slice on this lane well inside it, with the jsdom pointer stub handed over up front. Gate by the report: frontend **95 files / 684 passed, 0 failed** = 93/659 + 2/25 new, exact; `*sg411*` and `*sg409*` twice; eslint clean on changed files; build clean.

**Checked by me, not taken from the report:**
- `git diff --stat 6ae6b82f..39c670c5`: 15 files — `WardrobeAddPage.tsx`, `client.ts` (additions only), `CropBox.tsx` (24 lines, `normalizeRect` only), new `palette.ts`, two new test files, `sg409-wardrobe-add.sg409.test.tsx` (+6), worklogs. Within the ceiling; no dependency, no `tokens.css` change.
- The old-test edit: six `if (…includes("/users")) return okJson([]);` lines, each first in its mock; no assertion touched (diff read in full).
- `npx vitest run sg411 sg409` locally: **4 files / 45 passed**.
- I105 fix read (`CropBox.tsx:36-65`): when the cap is under 0.05 the origin moves to `1 − 0.05`; T11/T12 failed before (w = 0.02), pass after; T13/T14 passed before as the packet predicted.
- Save handler read (`WardrobeAddPage.tsx:249-275`): body built from required keys, optional keys added only when set, text trimmed; only a 404 whose `detail` is `Not Found` goes to the not-found state; `client.ts` `createGarment` keeps a list `detail` as `null`.

**Observation, not a defect of the packet — I107 (small, open, for W-d or W-e):** the chip and swatch groups use `role="radio"` buttons, each its own Tab stop, with no arrow-key movement inside the group; the ARIA radio-group pattern expects one Tab stop and arrows. The packet did not ask for it. Carry into the W-d editor packet (same controls).

**Deductions:**
- −2 phase seconds given as raw stamp ranges and "~450 s" rather than computed per phase.
- −2 change locations given as approximate line ranges (`~230-340`).

`slowest_waste`: none named; the gate took ≈110 s.
