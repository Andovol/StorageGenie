result=done id=SG-362 inactive started_at=2026-12-02T14:39:06Z ended_at=2026-12-02T14:40:41Z
debug-report-begin
SG-362
Contract version: `0.70.0` (recorded in `AGENTS.md:4`).
Base ref: `origin/automation`
Resolved commit: `unknown` (snapshot has no `.git`)
Database: none. Restart: none.

**Extra files read** (including search excerpts)
- `backend/app/api/v1/assets.py`, `backend/app/api/v1/plugins.py`, `backend/app/plugins/expiry_tracker.py`
- `backend/app/services/asset_service.py`, `backend/app/services/candidates.py`
- `frontend/src/components/AssetForm.tsx`, `frontend/src/components/shell/ItemInspectorDrawer.tsx`
- `frontend/src/routes/CatalogPage.tsx`, `frontend/src/routes/AssetDetailPage.tsx`, `frontend/src/routes/ReviewPage.tsx`
- `frontend/src/routes/CatalogPage.sg272.test.tsx`, `frontend/src/routes/AssetDetailPage.sg352.test.tsx`
- `frontend/src/hooks/useAssets.ts`, `frontend/src/types/product.ts`, `frontend/src/lib/labels.ts`
- `docs/plans/2026-11-27-wardrobe-phased-plan.md`
- `docs/worklogs/SG-358_audit.md`, `docs/worklogs/SG-359_audit.md`, `docs/worklogs/SG-349_report.md`, `docs/worklogs/SG-349_served.txt`
- `docs/packets/SG-349-deploy-rider-polish-a.md`

**(a) Strongest case against O3**
- O3 could hide a deliberate correction without deleting it. If someone classifies an item as Food, then changes *Kind of item* in the inspector, that save updates the older field and records it as an assertion and audit payload (`ItemInspectorDrawer.tsx:247–258,411–423`; `asset_service.py:109–133`). O3 would show Food again. The same inspector sends the older field even on a name-only save, so a newer raw write is not reliable proof of a newer kind choice.
- The edit promise is not a read-only change. The inspector currently accepts free text; Pantry rejects unknown or inactive kinds. Reclassification can change notification defaults, clear the active date, or resolve review tasks (`expiry_tracker.py:110–127,242–254,586–646`). The item page already warns before clearing an active date in one edit path (`AssetDetailPage.tsx:1257–1266`). Rolling back the display rule would not undo edits made while it was live. Keep “no bulk rewrite”; drop “fully reversible” as an unqualified promise.

**(b) Premises and claims not established**
- **Authority and validity.** No evidence establishes that Pantry should win every conflict or what “valid” means for a retired kind. `_active_assertion` takes the newest row not rejected or superseded, not the newest *accepted* row; it has no tie-break beyond `created_at`, and the writer supersedes only that one row (`expiry_tracker.py:348–385`). Specify whether a newer proposal masks an older acceptance, how ties are resolved, and whether retired kinds still display. The existing `category=` matches any accepted row with that category and cannot include fallback-only rows (`assets.py:348–407`); the Architect's separate filter is warranted.
- **“Every hand-added item … old items included.”** The form sends `unknown`, not an empty field; it can save with no kind selected or survive a failed classification (`AssetForm.tsx:164–169,208–239`). Import can also have neither usable value (`candidates.py:884–895`; `ReviewPage.tsx:63–76`). No backfill is needed to read a usable stored kind; that is not proof every old item has one, that it matches the owner's intent, or that it appears immediately after an edit. Current page/import classification callbacks invalidate the item, not the catalog list and counts (`AssetDetailPage.tsx:1036–1044`; `ReviewPage.tsx:75–81`). Live coverage and conflict prevalence were not measured (context pack:38).
- **“Two builds + one alignment + one deploy before C closes.”** Two builds are a proposed split, not a measured cost; raw-type fixtures show tests need attention, not that alignment needs exactly one separate slice (`CatalogPage.sg272.test.tsx:22,39`; `AssetDetailPage.sg352.test.tsx:65`). `AGENTS.md:25` says deploy after each rated app-changing slice; the Wardrobe plan line 3 says the same. Price two riders for two app-changing builds under that rule, or name the authority to bundle. SG-349 followed two rated slices (`SG-349-deploy-rider-polish-a.md:14`), but that is precedent, not authorization here. Stage C capacity and the owner's first-use date are not established by the code or plan.
- **Scope missing from that estimate.** Counts and results must agree for Live and Gone: facets ask for household and `q` only, while list scope changes with Gone and excludes archived by default (`useAssets.ts:42–49`; `CatalogPage.tsx:213–219`; `assets.py:298–304,418–436`). Saving and reopening a search currently use the same state as the kind tabs (`CatalogPage.tsx:305–323`). Preserving old raw searches while making new tabs use effective kind requires an explicit save/reopen policy and UI; the notes only establish the intended backward compatibility.
- **Timing and Wardrobe.** `SG-349_report.md:31–40` supports shipment on Nov 27; the audits document I43 later (`SG-358_audit.md:16`; `SG-359_audit.md:13`). They do not prove continuous live exposure or the affected count. Wardrobe's plan specifies a Clothing module with no expiry and garment parts, not a settled cross-module home for kind or evidence it will ship before the owner's first use (Wardrobe plan:9–11,43–49).

**(c) What would settle it**
- Ask the owner which kind should show after “classify as Food, then deliberately correct Kind in the inspector,” and whether changing Kind may change shelf life. Show the reverse edit order and a name-only save too; the existing two writers cannot infer intent reliably (`asset_service.py:109–133`; `ItemInspectorDrawer.tsx:247–258`).
- In a later authorized synthetic acceptance check, use old and new fixtures: accepted Pantry + `unknown`, conflicting raw/accepted, raw-only, neither, failed classification, tied rows, and a newer proposal. Verify the same winner in pill counts and all filtered pages, List, item page and inspector, in Live/Gone; check old and newly saved searches and read back reclassification effects after reload. These cases distinguish the current predicates and write paths (`assets.py:266–267,298–304,348–436`; `expiry_tracker.py:348–385,586–646`). Synthetic fixtures settle behavior, not live prevalence; drop the universal promise rather than require a live census.
- Settle the price with a rated-slice breakdown covering edit handling, compatibility, tests and riders, plus confirmation it fits before close (`AGENTS.md:25`; Wardrobe plan:3,9).

**(d) Fairness and one-pass readability**
- **O3:** Best fit if Pantry wins by explicit choice, but overstated coverage and reversibility and understated edit/compatibility work, as above. Say “shows the saved Pantry kind where usable, including on older items; otherwise keeps the old kind or Uncategorized.”
- **O1:** Small forward server change, not necessarily smallest end to end. “Empty” means the `unknown` guard in the proposed design (context pack:50; `AssetForm.tsx:208–210`). A rewrite is needed only for bulk repair of eligible older rows; specify the safe guard and what happens to the recorded Kind assertion as well as the column (`asset_service.py:57–67,117–121`). O1 also covers imports subsequently classified; O2 does not (`ReviewPage.tsx:67–76`).
- **O2:** Fair about the split save and small forward diff (`AssetForm.tsx:221–239`), but “imports stay Uncategorized” should say “does not fix imports without an older kind” (`candidates.py:884–895`). Like O1 it can drift after reclassification (`expiry_tracker.py:586–591`); the rewrite buys old-row coverage, not the forward fix.
- **O4:** Fair about no added Stage C work and leaving I43 in place; qualify “first real items” as items added through the affected path and “until then” as until a P2 kind fix actually ships (`AssetForm.tsx:208–239`; Wardrobe plan:11).
- **Opinion:** A plain reader can grasp the symptom and preferred direction in one pass, but cannot make an informed choice on this wording. Put the conflict choice and date consequence beside O3, qualify old-item coverage, and quote the same basis for cost and deploys across the options. Keep O3 as the recommendation once those points are explicit.

Read `AGENTS.md` top section, the catalog-kind context pack, the SG-361 report and the repository sources listed above; did not use `STATE.md`, `docs/decisions/`, shared contract files, live data, host commands, Docker, credentials, browser or network. Wrote nothing.
debug-report-end
