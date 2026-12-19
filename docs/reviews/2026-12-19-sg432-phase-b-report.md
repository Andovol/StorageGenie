ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=45 exit=0 commit=dd558c41cc837d9d9b99dfdee8dcd281d94dd4dd excluded=2974 inlined=14 inline_bytes=148436 inline_dropped=3 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=2 denied=0
Files read beyond the prompt list: `docs/reviews/2026-12-19-sg432-phase-b-prompt.md`, `frontend/src/theme/tokens.css`, `AGENTS.md`, `frontend/src/routes/CapturePage.tsx`, `CLAUDE.md`, `.review-include`, `backend/app/config.py`.

### 1. Strongest case against the pick
At 1024 px, `PageContainer` (`PageContainer.tsx:10,19`, `WIDE_MAX_WIDTH = 1440`, `padding: 24`) leaves 976 px inner width. Reserving `clamp(380px, 32vw, 460px)` (380 px at 1024 px) plus a 32 px gap leaves 564 px for the gallery. Under `.sg414-gallery-grid` (`tokens.css`, `repeat(auto-fill, minmax(150px, 1fr))`, `gap: 16px` from `600px`), columns drop from 5 (`814 px`) to 3 (`482 px`), wasting 380 px on a one-line hint when nothing is chosen. Keeping both pages mounted also duplicates `fetchWardrobePalette` and `fetchHouseholdUsers` requests on wide `/wardrobe/:id` (`WardrobeGalleryPage.tsx` and `WardrobeViewerPage.tsx` each run their own effects).
**Settling observation:** Measure rendered card columns, nested panel scrolling, and request counts at 1024×768 in a real browser.

### 2. Builder-walk STOPs
- **Scope ceiling vs. panel placement:** The packet puts the panel *inside* the gallery's `wide` container under the filter rows, yet G1 keeps `WardrobeGalleryPage` prop-less and Scope ceiling lists no gallery panel prop (`WardrobeGalleryPage` owns `<PageContainer variant="wide">`, `GalleryHeader`, filters, and `groups.map`).
- **Contradicting panel rules:** The panel spec says *"While the list loads, has failed or is empty there is no panel column, unless the address names a garment"*, directly contradicting **D-c** (*"do not draw the panel before the gallery knows the section is on"*) and **D-d** (*"loading, error: the gallery alone, no panel"*).
- **Heading & 404 collision:** In wide mode on palette 404, both `WardrobeGalleryPage` and `WardrobeViewerPage` (`PlainNotFound`) render `<h1>Page not found</h1>`, failing **P7** (*"exactly one heading"*). `WardrobeViewerPage` also uses `<h1>` in `ItemNotFound` and household error branches, so `panel` must downgrade those too, not only the garment caption.
- **Unstated focus states:** No rule specifies focus when switching garment A→B directly in the panel, when the panel shows *Garment not found*, or on *Close* after returning from `WardrobeEditPage` (section remounts per **D-f**, losing the opener ref). On narrow Back, focus must run after `hidden` is removed.
- **Effect running while hidden:** On narrow `/wardrobe/:id`, `WardrobeGalleryPage`'s `initialStored` and `staleStored` `useEffect`s still call `setSearchParams(..., { replace: true })` while `hidden`.
- **Test that cannot fail pre-change:** **P7** narrow `/wardrobe/:id` palette 404 already passes (`sg416-wardrobe-viewer.sg416.test.tsx` T4).
- **Query drops:** `GarmentTile.tsx` (`to={`/wardrobe/${garment.id}`}`) and `WardrobeEditPage.tsx` (`onSave`, `Cancel`, `ItemNotFound`) drop `search` today.

### 3. React Router 6.30
- `useMatch("/wardrobe/:id")` in `WardrobeSection` behaves as assumed (`/wardrobe/add` and `/wardrobe/:id/edit` are separate sibling routes, unmounting `WardrobeSection`).
- `setSearchParams(..., { replace: true })` from the mounted gallery keeps `/wardrobe/:id` pathname per **D-e**, but fires even while `hidden` on narrow screens.
- `replace` on `<Link>` works as assumed (`opinion`: `package.json` is not inlined, so 6.30 behavior is inferred from standard RR6 behavior).

### 4. Worse than today
- **Keyboard:** The panel follows all cards in DOM order, so `Shift+Tab` from `<h2>` lands on the last card rather than the opener, and `Tab` past *Close* exits the section.
- **Screen reader:** `WardrobeGalleryPage` uses `<h2>` for part groups (`gr.label`), so the panel's `<h2>` shares heading level after every part group (`opinion`: mixes navigation levels).
- **1024 px tablet:** The gallery loses ~42% width to a static column, and `max-height: calc(100vh - 32px)` + `overflow-y: auto` adds a nested scroll container on short viewports.
