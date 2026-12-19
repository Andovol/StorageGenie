ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=85 exit=0 commit=9774923461985698da73a6d2acf5fc30d92a4195 excluded=2966 inlined=18 inline_bytes=149855 inline_dropped=17 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=12 denied=0
Extra files read: `docs/reviews/2026-12-19-sg430-phase-b-prompt.md`, `docs/packets/SG-424-we1-shots-gallery-viewer.md`, `frontend/src/theme/tokens.css`, `AGENTS.md`, `frontend/src/App.tsx`, `frontend/src/components/wardrobe/cropFrame.ts`, `frontend/src/components/wardrobe/cropFrame.sg414.test.ts`, `frontend/src/components/shell/PageContainer.test.tsx`, `CLAUDE.md`.

**1. Case against the pick**
- **Scope:** `SG-430` edits/adds/deletes 13+ files, rewrites `WardrobeGalleryPage.tsx` (client filter/count, groups, Colour toggle, `ChoiceGroup`, cards, `cropView`, state) and `sg414`/`sg420`/`sg422` tests under a 1300 s stop (`SG-430`: ≈700 s vs `SG-422` 308 s; `wlook-phase-b-report.md`: >30 min combined, `opinion`).
- **Architecture:** Unfiltered fetch (`WardrobeGalleryPage.tsx:218-228`) drops pagination (60-item limit, `wardrobe.py:403-413` via `wlook-phase-b-report.md`) and leaves `WardrobeGalleryPage.tsx:53` navigating away, requiring another rewrite for Look 2's panel (`SG-424` M2, `opinion`).
- **Settling observation:** SG-430 finishing under 1300 s with 0 gate failures and no `UNCLEAR`/`REMAINING`, plus W-e 375/1440 px screenshots.

**2. Builder walk — STOPs**
- **Contradictions:** L6 shows "only colours **that some garment has**"; G1 counts by part+wearer and drops 0-count colours unless chosen. G2 limits *Loading clothes…* wait to *remembered* wearers; G3 sets *Current person* "while loading or failed" (ambiguous for `?wearer=` during people load).
- **Hand-worked counts (7 garments):**
  - **U2:** *Tops 2* (Tee, Shirt), *Jackets 1* (Rain coat), *Bottoms 1* (Jeans), *One-pieces 1* (Dress), *Shoes 1* (Boots), *cape 1* (Old thing); `PARTS` sum 6, *All parts* 7.
  - **U4 (`?part=top`):** *2 of 7 garments shown*; part counts unchanged; colour counts = Black 1, White 1 (Navy=0: dropped per G1, kept per L6).
  - **U5 (`?colour=white`):** shows *Rain coat* (`colour2`) and *Tee* (`colour`).
  - **U7 (`u9`):** pending → *Loading clothes…*; loaded → key dropped, 7 cards; failed → *Current person*, *Old thing* (`1 of 7`, `PARTS` buttons 0, `cape 1`).
- **No-rule states:** *All colours* count; `?colour=` set when no garment has a colour (L6 hides button); unknown `?colour=` slug; empty wardrobe (`0` total) with URL filters (G5 hides filters and *Clear filters*).
- **Accessible names:** G4 (`"Tops, 3"`) breaks `"Tops"` queries and gives `"Tops3"` `textContent`; L8 card text inside `<Link>` breaks `sg414` `"Rain coat"` queries if `aria-label` is dropped.
- **Unlisted old tests:** `sg416`, `sg418`, `sg426`, full `sg422` are un-inlined (`opinion`); `sg422` T13 only allows `:464,:470` edits, so *Add clothing* or `fetchGarments` checks there STOP.
- **Files outside ceiling:** None required (`App.tsx` waits for Look 2; `tokens.css` covers CSS), unless `client.ts` rejects `fetchGarments(effective)` or un-inlined files import `cropFrame`.
- **T1–T10 lost:** T2–T8, T10 assert `garmentCalls` params (gone); T1/T3/T10 expect `Colour` open on load and `<select>` for ≤4 people.
- **Ref-to-state loop:** In `WardrobeGalleryPage.tsx`, moving `initialRef`/`userChoseWearerRef`/`dismissedRef` to state ping-pongs `setSearchParams` between storage-sync and `staleStored` effects if `fromStorageCandidate` checks live `urlWearerRaw === null` instead of captured initial state + `dismissed`.

**3. Worse at 375 px / keyboard / SR**
- **375 px:** Six joined wearer buttons (`padding: 16px`, L4) + sentence + 32 px group gaps push tiles down and risk wrap breakage (`opinion`); L9 letterboxing shrinks 2-column garments (`opinion`).
- **Keyboard/SR:** *Colour* adds a toggle stop and stays closed when active (L6); `ChoiceGroup` replaces `<select>`, writing `localStorage` on every arrow press; `hideLabel` + `", N"` names add verbosity (`opinion`).

**4. M1–M7 gaps**
None unnamed: M2's panel is deferred to Look 2, M5's "no colour filter" is overridden by D82 (L6), and M1/M3/M4/M6/M7 map to L1–L8 (neither M7 nor L8 sets card name font size).
