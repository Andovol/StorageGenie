# SG-420 audit — W-d3b: gallery filters, URL state, remembered wearer (Muse Ember 1.1, xhigh)

**Verdict: 95, no flag.** Engine **835 s by the wrapper** (12:36:04Z–12:49:59Z), 779 s by the builder's stamps, against ≈550 s expected — inside the 1100 s stop line. Gate by the report: frontend **102 files / 730 passed, 0 failed** = 101/718 + 1/12 new, exact; 11 named files / 91 twice; eslint clean; build clean.

**Checked by me, not taken from the report:**
- `git diff --stat a0368aa7..85b43db6`: `client.ts` (+8: optional `filters`, keys added only when non-empty), `WardrobeGalleryPage.tsx` (+221), the permitted SG-414 T5 edit (`:189-192` now read from `getByRole("list")`, same three assertions), the new test file, worklogs. Within the ceiling.
- FAIL log: 11 of 12 fail on assertions (T7b on its request count), T9 passes before as the named guard.
- `WardrobeGalleryPage.tsx:140-300` read: filters from `useSearchParams`, `replace` on every write, effective wearer computed in render (URL, else the stored value captured once), garments effect gated by `waitForPeople`, stale stored id dropped only when people are `ok` and only while the wearer is still storage-origin (`userChoseWearerRef`, `dismissedRef`).
- `npx vitest run sg420 sg414` locally: **3 files / 25 passed**.

**Deductions:**
- −3 time: 835 s against ≈550 s — a first test run from the repository root (no jsdom config) and a failed first PASS (T6 on an intermediate render) cost the overrun; both recovered honestly.
- −2 the remembered-wearer logic reads two refs during render (`userChoseWearerRef`, `dismissedRef`) to derive state — correct under the tests, but fragile to change; W-d4 or a later tidy should fold it into state (judgement, `UNVERIFIED` that it misbehaves anywhere).

`slowest_waste`: the root-directory vitest run (all 12 failed on `window is not defined`), seconds not stamped separately. Next packet: "run vitest from `frontend/` (its config sets jsdom)".
`remaining`: none from the report. Architect note → I111: fold the gallery's ref-in-render wearer flags into state when the page is next touched (W-d4 touches the viewer, not the gallery — so it waits for a gallery slice; recorded in STATE).
