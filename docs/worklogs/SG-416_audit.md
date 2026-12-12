# SG-416 audit — W-d2: hidden viewer `/wardrobe/:id` (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** Engine **644 s by the wrapper** (11:54:43Z–12:05:27Z), ≈564 s by the builder's stamps, against ≈550 s expected — inside the 1100 s stop line. Gate by the report: frontend **99 files / 710 passed, 0 failed** = 97/697 + 2/13 new, exact; named sg416/sg414/sg411/sg409 files 8/71 twice; eslint clean on changed files; build clean.

**Checked by me, not taken from the report:**
- `git diff --stat b12aabd9..a0f9312e`: 15 files — `App.tsx` (+3: import, one route), `client.ts` (+34, additions: optional `sources`/`version`, `FetchGarmentResult`, `fetchGarment`), new `cropView.ts`, `caption.ts`, `WardrobeViewerPage.tsx`, `WardrobeGalleryPage.tsx` (caption import + the two I110 headings), two new test files, worklogs. Within the ceiling; no old test edited; `tokens.css` untouched.
- `cropViewRaw` (`cropView.ts:32`) is the packet's formula line for line, with the degenerate guard (w/h ≤ 0, x/y < 0, x+w or y+h > 1+1e-9, W/H ≤ 0).
- `fetchGarment` returns `{notFound, detail}` on any 404 and throws otherwise; the viewer sends `detail === "Not Found"` to the wordless page (`WardrobeViewerPage.tsx:263`) and every other 404 to *This item is not in your clothes.* + *Back to clothes* (`:272-276`).
- Source line `user` → *You entered*, else *From: <value>* (`:60`); swatch `aria-hidden` beside the label (`:103-110`); *Unassigned* / *Someone not in this household's list* (`:309-310`); `data-aspect` and the `max-width` bound (`:321`, `:359`).
- `npx vitest run sg416 sg414 sg411 sg409` locally: **8 files / 71 passed**.

**Deductions:**
- −1 phase seconds written with `≈`, though computed from the stamps (A1 asked exact seconds).
- −2 T12 (the gallery's I110 headings) lives in the new viewer test file, so its FAIL-before came only from that file's import error, not from the heading assertion — **packet** (I put T12 there); the fix itself is verified by the diff and the PASS.

`slowest_waste`: none named (G0 108 s is the preflight).
`remaining`: none. `/wardrobe/:id/edit` shows the empty shell until W-d4 — expected, hidden behind the switch.
