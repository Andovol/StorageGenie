result=done id=SG-368 inactive started_at=2026-12-02T14:45:03Z ended_at=2026-12-02T14:45:42Z
debug-report-begin
SG-368
Contract version: `0.70.0` (recorded in `AGENTS.md:4`).
Base ref: `origin/automation`
Resolved commit: `unknown` (snapshot has no `.git`).
Database: none. Restart: none.
Extra files read: `docs/worklogs/SG-367_report.md`, `frontend/src/routes/CatalogPage.tsx`, `frontend/src/routes/ReviewPage.tsx`, `backend/app/services/candidates.py`, `backend/app/plugins/expiry_tracker.py`.

**(a) SG-367’s three defects**
- **New saved searches: addressed.** Old searches retain the older-field filter; new saves retain the filter actually used, rather than reopening a Pantry-first search as an older-field search (`CatalogPage.tsx:305–323`).
- **Items with both kinds: addressed.** Pantry wins as soon as the display changes, even for an existing import with both values; no new edit is required. Older free text can now explicitly be replaced only by a Pantry kind (`candidates.py:884–892`; `ReviewPage.tsx:67–76`).
- **Date checks opening: addressed.** The text says a kind change can open or close a check and requires confirmation for date clearing, not for merely opening a check (`expiry_tracker.py:543–571,586–617`).

**(b) Revision check**
- No new factual defect found in the filter-retention, two-kind fallback, or date-check wording. **Remaining ambiguity (opinion):** “return the same items as before” sounds like frozen membership. The promise is the same older-field filter on unchanged data; a matching item can now display a different kind.
- **SG-362: authority and coverage.** Precedence and conditional old-item coverage are addressed; proposal exclusion, retired kinds, deterministic ties, and one filter before pagination remain build checks.
- **SG-362: edit effects and rollback.** Shelf life, date checks, and persistent edits are addressed. Notification defaults remain unstated: classification derives a profile from the category and tier (`expiry_tracker.py:586–591`).
- **SG-362: cost and scope.** Two builds now carry two deploys and an explicit estimate; count parity, refresh, and saved-search behavior are priced in. Live/Gone parity and the rated breakdown and fit before close remain unverified.
- **SG-362: timing and Wardrobe.** Dated screenshots support the finding, not continuous exposure or live prevalence; P2 is correctly left to settle the permanent home.
- **SG-362: alternatives and acceptance.** O1/O2 disclose the separately approved rewrite, recorded-kind update, and drift; O2 limits its import claim, and O4 waits for an actual P2 fix. Owner-facing tradeoffs are explicit; synthetic acceptance checks remain build work.

**(c) Yes (opinion).** A plain reader can choose in one pass: O3 says which kind wins, what an edit can do, what searches retain, and what the bridge costs.

Read the `AGENTS.md` top section, catalog-kind context pack, SG-361 and SG-362 reports, and the extras above; did not read `STATE.md` or `docs/decisions/`; wrote nothing.
debug-report-end
