# Look 3 — the garment page: facts gathered for its packet (2026-12-19)

Read before writing the look 3 packet. Facts carry their source; proposals are marked *(proposal)* and were not reviewed.

**What it must fix** (`docs/worklogs/SG-424_report.md`, M8 and M9; issues I119, I120):
- M8: square photo, name 32 px, the facts as a two-column table with a line above each row and the source under each value. Built: photo box 472×428 shaped like the crop, name 24 px, one stacked `dl`, no lines.
- M9: *Edit* filled and *Show original photo* outlined, side by side. Built: *Show whole photo* alone under the photo; *Edit* and *Back to clothes* as text links at the bottom.
- I119: the page enlarges the 512 px copy, so a crop of 48 % width is drawn from a picture stretched to 983 px.
- I120: the link row sits 12 px off the text edge (`LINK_STYLE` padding in `WardrobeViewerPage.tsx`); the navy square is faint on dark (its border is `--line`; the gallery uses `--ink-muted`).

**The same component serves two places since SG-432:** the page (`<h1>`, `PageContainer variant="form"`) and the side panel (`panel`, `<h2>`, 380–460 px wide with 24 px padding and its own scroll). Every row must hold in both, and at 375 px.

**The sharp photo** (plan of D82, `docs/reviews/2026-12-19-wlook-phase-b-report.md`):
- `GET /v1/evidence/{id}/file` streams the stored original: raw bytes, not turned upright by the server, and hashed in full on every read (`backend/app/api/v1/evidence.py`, `get_evidence_file`).
- `GET /v1/evidence/{id}/thumb/512` is the upright JPEG copy the crop fractions refer to.
- Accepted types include TIFF and HEIC, which many browsers cannot show; uploads go up to 20 MB (`backend/app/config.py`).
- So: show the 512 copy at once, load the original off-screen, swap it in only when it loads and its natural shape matches the copy's; on error or mismatch keep the copy, silently. No new stored size.

**Old tests that pin today's page:** `frontend/src/routes/sg416-wardrobe-viewer.sg416.test.tsx` T7 (box shape equals the crop's, `max-width` 480 px, the `dt` list, five *You entered*, the two links), T8 (*Show whole photo* toggle), T9–T11; `sg432-side-panel.sg432.test.tsx` (*Edit*, *Close*, headings). Search every test for *Show whole photo*, *Back to clothes* and *You entered* before listing the editable ones (I126).

**Proposals, not reviewed:**
- *(proposal)* A square box with the whole crop centred inside it, as the gallery's card does (`GarmentTile.tsx`), keeps I118 fixed here too.
- *(proposal)* Audit in a real browser at 1440 (panel), 1024 and 375 px, with a tall crop and a 50-letter name; jsdom shows no layout. Three layout faults of looks 1 and 2 were found only that way (I127, I131, I132).
