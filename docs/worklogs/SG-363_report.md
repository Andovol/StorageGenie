result=done id=SG-363 inactive started_at=2026-12-02T14:41:47Z ended_at=2026-12-02T14:42:35Z
debug-report-begin
SG-363
Contract version: `0.70.0` (recorded in `AGENTS.md:4`).
Base ref: `origin/automation`
Resolved commit: `unknown` (snapshot has no `.git`)
Database: none. Restart: none.

**Extra files read**
- `backend/app/api/v1/assets.py`, `backend/app/plugins/expiry_tracker.py`, `backend/app/services/asset_service.py`, `backend/app/services/candidates.py`
- `frontend/src/components/AssetForm.tsx`, `frontend/src/components/shell/ItemInspectorDrawer.tsx`, `frontend/src/hooks/useAssets.ts`
- `frontend/src/routes/AssetDetailPage.tsx`, `frontend/src/routes/CatalogPage.tsx`, `frontend/src/routes/ReviewPage.tsx`

**(a) SG-362 verdicts**
- **(a) Addressed:** O3 explicitly lets Pantry override a deliberate older-field correction, warns that a kind edit can change shelf life or clear a date, and says switching the display back will not undo those edits.
- **(b) Partly:** Old-item coverage is conditional, Pantry precedence is explicit, and the estimated builds have matching deploys. “Saved” still leaves proposals, ties and retired kinds unresolved; saved-search behavior, Live/Gone count parity and refresh after edits are still unspecified, and the estimate does not establish that the work fits before close.
- **(d) Partly:** O2 now limits the import claim correctly and O4 names the affected path and shipping milestone. O1/O2 still price the live rewrite as mandatory rather than optional for bulk repair of older items; O1 names the `unknown` guard but not how repair keeps the recorded kind assertion consistent with the older field (`asset_service.py:57–67`).

**(b) Defects in the revised wording**
- **Conflict is not confined to side-panel edits.** Import can populate the older field at creation, then separately confirm a different Pantry kind (`candidates.py:884–892`; `ReviewPage.tsx:67–76`). O1 only helps later-classified imports whose older field is still `unknown`.
- **The existing date warning is narrower than the new promise.** The page prompts only for Non-perishable when it sees an active expiry date. The backend can also clear a committed import date and resolve date-review tasks; reusing the existing prompt alone does not cover that path (`AssetDetailPage.tsx:989,1257–1266`; `expiry_tracker.py:598–617`).
- **The edit promise omits a loss of flexibility.** Today the side panel accepts free text; Pantry rejects unknown or inactive kinds. Say whether legacy-only items can keep or edit those values without setting a Pantry classification (`ItemInspectorDrawer.tsx:247–258`; `expiry_tracker.py:242–254`).
- **“Everywhere” and “saved searches keep working as before” need an explicit exception or a changed-results warning.** Saved searches restore the same raw-kind state the tabs use today. Moving that state to Pantry-first matching can change which items an old search returns even though it still opens (`CatalogPage.tsx:305–323`; `assets.py:394–415`).
- **The estimate still leaves out work needed for counts and results to agree.** The facet request has no Live/Gone scope, and classification callbacks refresh the item but not the catalog list or counts (`useAssets.ts:42–49`; `assets.py:418–421`; `AssetDetailPage.tsx:1036–1044`; `ReviewPage.tsx:75–81`).

**(c) Opinion:** Not quite. O3 remains the best bridge, but a reader should not have to guess whether an old search returns the same items or which kind edits can change shelf life.

Read the AGENTS top section, the catalog-kind context pack, the SG-361 and SG-362 reports, and the sources listed above; did not read `STATE.md` or `docs/decisions/`; wrote nothing.
debug-report-end
