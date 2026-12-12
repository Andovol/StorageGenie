# SG-418 audit — W-d3a: shared Wardrobe choice group (I107, I109) on the add page (Muse Ember 1.1, xhigh — first run on this project, D78)

**Verdict: 97, no flag.** Engine **477 s by the wrapper** (12:18:38Z–12:26:35Z), 333 s by the builder's stamps, against ≈500 s expected. Gate by the report: frontend **101 files / 718 passed, 0 failed** = 99/710 + 2/8 new, exact; 10 named files / 79 twice; eslint clean; build clean (after a test-typing fix).

**Checked by me, not taken from the report:**
- `git diff --stat 1b83b26a..d8d1ce67`: 12 files — new `ChoiceGroup.tsx` (114), `WardrobeAddPage.tsx` (+33/−92: `chipStyle`, `swatchStyle`, `paletteFill` import removed, three groups on `ChoiceGroup`), two new test files, worklogs. Within the ceiling; no old test edited; `tokens.css` untouched.
- `ChoiceGroup.tsx` read in full: roving `tabIndex` (checked, else first), arrows/Home/End wrap + select + focus with `preventDefault`, Space/Enter `preventDefault` + select, selected = bold + inset `--link` box-shadow (no inline outline), swatch span `aria-hidden` 16×16 with `paletteFill` and an ink border, button background left to `sg-paper-control`.
- FAIL log: T6 *got 6* Tab stops, T7 not checked after arrows, T8 `rgb(17, 17, 17)` equal to the control — each a real assertion failure against today's page; T1–T5 import-kind (component absent).
- `npx vitest run sg418 sg411 sg409` locally: **6 files / 53 passed**.

**Deductions:**
- −2 the selected bold is proved by reading code, not by an assertion (declared honestly in A6).
- −1 an amended commit folded the test-typing fix and gate logs into the G1-G2 commit — allowed, but the history no longer shows the first build failure as its own step (the report does).

**Environment note:** `npx` was absent on the lane for this run; the builder used `frontend/node_modules/.bin/*` (same binaries). Earlier slices ran `npx`; next packets authorise both spellings.

`slowest_waste`: none. `remaining`: none.
