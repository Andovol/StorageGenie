result=done id=SG-367 inactive started_at=2026-12-02T14:43:28Z ended_at=2026-12-02T14:44:25Z
debug-report-begin
SG-367
Contract version: `0.70.0` (recorded in `AGENTS.md:4`).
Base ref: `origin/automation`
Resolved commit: `unknown` (snapshot has no `.git`)
Database: none. Restart: none.

**Extra files read**
- `docs/worklogs/SG-363_report.md`
- `backend/app/api/v1/assets.py`, `backend/app/plugins/expiry_tracker.py`, `backend/app/services/asset_service.py`, `backend/app/services/candidates.py`
- `frontend/src/components/AssetForm.tsx`, `frontend/src/components/shell/ItemInspectorDrawer.tsx`, `frontend/src/routes/CatalogPage.tsx`, `frontend/src/routes/ReviewPage.tsx`

**(a) SG-363 findings**
- SG-363(a), SG-362(a), deliberate correction: **addressed**. Pantry explicitly wins even over a kind deliberately entered in the side panel.
- SG-363(a), SG-362(a), edit effects and rollback: **addressed**. Kind edits can change shelf life, and rolling back the display won't undo them.
- SG-363(a), SG-362(b), authority and validity: **build-scope**. Pantry precedence is explicit; proposal exclusion, tie-breaking, retired kinds and a shared filter before pagination belong in the build packet.
- SG-363(a), SG-362(b), older-item coverage: **addressed**. Coverage is conditional on stored values; items with neither stay Uncategorized and can be fixed individually.
- SG-363(a), SG-362(b), price and timing: **partly**. Two builds now have two deploys and all counts are labelled estimates; fit before Stage C closes is still unconfirmed.
- SG-363(a), SG-362(b), timing and Wardrobe: **partly**. The text anchors the finding to dated screenshots and leaves permanent ownership to P2, but the screenshots don't establish uninterrupted exposure since release.
- SG-363(a), SG-362(d), O1/O2 rewrite: **addressed**. The rewrite is optional for older items, separately approved, and must update the recorded kind as well as the field.
- SG-363(a), SG-362(d), O2/O4 fairness: **addressed**. O2 limits the import claim and discloses drift; O4 names the affected add path and ends the wait only when a P2 fix ships.
- SG-363(b), conflict sources: **addressed**. Import and side-panel edits are both named; O1's heading limits later-classified imports to the `unknown` guard (`candidates.py:884–892`; `ReviewPage.tsx:67–76`).
- SG-363(b), date warning: **addressed**. The promise covers both date clearing and closing checks, including import paths; implementing it beyond the existing prompt is build-scope (`expiry_tracker.py:598–646`).
- SG-363(b), free-text loss: **partly**. The Pantry-only picker implies no new free text and the fallback preserves the display, but it doesn't plainly say whether you can correct an older custom kind without replacing it with a Pantry kind.
- SG-363(b), saved-search exception: **partly**. Same results is now explicit for existing searches, but “everywhere” conflicts with that exception and newly saved searches are unspecified.
- SG-363(b), count parity and refresh: **addressed**. Both are in the estimate; Live/Gone parity and refresh across edit paths are build acceptance checks.
- SG-362(c), what would settle it: **partly**. The text puts precedence and edit effects to the owner; synthetic checks belong in the build packet, and the rated breakdown and close capacity remain unconfirmed.
- SG-362(d), one-pass comparison: **partly**. The options now use comparable build/deploy units and explain conflict and date effects, but the remaining search ambiguity affects the choice.

**(b) New or remaining defects**
- **New saved searches:** Tabs and saved searches currently share state (`CatalogPage.tsx:305–323`). If you save a Pantry-first tab and it reopens using the older field, it can return a different set immediately. Say that existing searches keep their old filter and new searches save the filter actually used; qualify “everywhere” accordingly.
- **Legacy display promise:** “Until you pick” misses items that already have both values and will switch on deployment without a new edit (`candidates.py:884–892`; `ReviewPage.tsx:67–76`). Say the old value shows only when there is no saved Pantry kind.
- **Date checks can open too:** Selecting a dated kind on a dateless item can open a manual date check, not just close one (`expiry_tracker.py:543–571,586–597`). Mention that consequence alongside shelf life; it need not require the same confirmation.

**(c) Opinion:** Not quite. O3 is still the best bridge, but say plainly what happens when you save a new kind search or try to correct a custom kind.

Read the AGENTS top section, catalog-kind context pack, SG-361 and SG-362 reports, and the extras above; did not read `STATE.md` or `docs/decisions/`; wrote nothing.
debug-report-end
