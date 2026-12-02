result=done id=SG-361 inactive started_at=2026-12-02T14:36:05Z ended_at=2026-12-02T14:37:47Z
debug-report-begin
SG-361 | Picks: Q1 **O3 with one server-side effective-kind rule**; Q2 **no live backfill**; Q3 **one canonical, module-qualified kind per item, separate from expiry policy**.
Contract version: `0.70.0` (recorded in `AGENTS.md:4`).
Base ref: `origin/automation`
Resolved commit: `unknown` (snapshot has no `.git`)
Database: none. Restart: none.

**Extra files read**
- `frontend/src/hooks/useAssets.ts`, `frontend/src/types/product.ts`, `frontend/src/routes/ReviewPage.tsx`.
- A file-targeted search also returned snippets from the following files under `frontend/src/routes/`; counted here as extra reads:
- `sg312-screens.sg312.test.tsx`, `PantryPage.sg308.test.tsx`, `theme-adoption.test.tsx`, `CatalogPage.sg272.test.tsx`, `AssetDetailPage.sg272.test.tsx`, `ReviewPage.sg271.test.tsx`.
- `AssetDetailPage.sg351.test.tsx`, `sg318-plain-words.sg318.test.tsx`, `query-error-alerts.test.tsx`, `PantryPage.sg273.test.tsx`, `sg307r1-fixes.sg307r1.test.tsx`, `AssetDetailPage.sg271.test.tsx`.
- `AssetDetailPage.sg352.test.tsx`, `AssetDetailPage.test.tsx`, `ReviewPage.sg322.test.tsx`, `PantryPage.sg303.test.tsx`, `PantryPage.sg300.test.tsx`.

**Q1: Stage C**
- (a) **PICK: O3, with a shared server-side effective-kind rule.** Use the current valid accepted Pantry category where present, otherwise the legacy `asset_type`. Use that same rule for pills and counts, filtering before pagination, List, and item heading and Details. On classified items, route the visible kind edit to classification rather than silently saving a value the display ignores.
- (b) **WHY:** Add sends `unknown` before it classifies, and the item survives a failed classification (`AssetForm.tsx:208–239`). Classification writes the accepted assertion, not `asset_type` (`expiry_tracker.py:586–652`). O2 can therefore show a chosen kind even when classification failed; O1's `unknown` guard stops syncing after the first classification. The inspector independently writes raw type (`ItemInspectorDrawer.tsx:247–258`), and item Details currently just hide a matching duplicate label (`AssetDetailPage.tsx:439–455`).
- (b) **Important limit:** Existing `category=` finds accepted assertion matches only; it cannot return fallback-only items in the same kind bucket (`assets.py:348–407`). Use a distinct effective-kind filter, not a silent change to `category=` or `asset_type=`. Preserve existing saved searches' raw-type meaning: `CatalogPage.tsx:305–323` saves and restores `asset_type`. Also match the live/Gone scope between kind counts and results: the current list excludes archived by default, while the facet hook sends just household and search (`assets.py:418–421`; `useAssets.ts:42–49`).
- (c) **Missed option:** Show *Pantry category* and *legacy item type* as explicitly separate filters and fields, rather than combining them. I checked the separate API predicates and inspector writer; this preserves both meanings but, in my opinion, leaves too much ambiguity for someone just trying to find an item.
- (d) **Riskiest unverified premise:** A differing non-`unknown` raw value is not a newer, deliberate kind correction. Read the core PATCH/provenance path and tracked conflict fixtures for both edit orders; compare what each records. If owner intent is not distinguishable in code, get an explicit precedence decision rather than inferring it from timestamps or labels.

**Q2: Existing rows**
- (a) **PICK: No live backfill; write nothing to existing rows.**
- (b) **WHY:** List and detail already expose the raw type, and detail loads assertion state and value (`assets.py:164–180,196–210,459–477,526–533`). O3 can use stored accepted assertions without copying them. An import with neither a usable raw type nor an accepted category remains honestly Uncategorized: candidate creation defaults to `unknown`, and confirming a proposed category is a separate action (`candidates.py:884–895`; `ReviewPage.tsx:63–76`). Do not promote proposals to fill the gap.
- (c) **Missed option:** Let the owner correct genuinely missing kinds one item at a time through the ordinary kind edit flow, not a bulk repair. I checked that both the add flow and import review can leave a created item without an accepted category.
- (d) **Riskiest unverified premise:** Every supported classification writer leaves a single, deterministically readable current accepted category. `_write_assertion` supersedes only the row selected by `_active_assertion`, which orders by timestamp (`expiry_tracker.py:348–385`). Trace all writers and inspect checked-in fixtures for reclassification, tied timestamps, and duplicate accepted rows; define a consistent winner or flag ambiguity before shipping. Static review cannot establish the live prevalence of those cases.

**Q3: P2 authority**
- (a) **PICK: Outside the list.** Make `(module, kind_id)` the single editable catalog fact per item. Pantry classification should use that kind to derive defaults and own only expiry-specific policy, overrides, and history; Clothing writes its garment part without any expiry assertion. O3 is a bridge, not the permanent authority model.
- (b) **WHY:** Today's list category filter validates against Pantry `CATEGORIES` (`assets.py:348–360`), while P2 explicitly wants Clothing parts and no expiry (`docs/plans/2026-11-27-wardrobe-phased-plan.md:11`). Pantry classification already bundles the category with a tier-dependent profile and applies date behavior (`expiry_tracker.py:586–605`). **Opinion:** Separate the catalog identity from that behavior; changing a notification tier should not move an item to another catalog bucket.
- (c) **Missed option:** Keep each module's kind in its own authoritative store and expose a shared module-qualified read contract, with no central persisted kind. I compared the Pantry assertion writer with P2's proposed part field; that also gives one authority per item, but in my opinion makes cross-module filtering harder to keep consistent.
- (d) **Riskiest unverified premise:** Catalog kind and expiry policy can be separated without changing date or review behavior. Read all classification consumers and existing reclassification fixtures, especially the non-perishable transition that writes an accepted null and resolves tasks (`expiry_tracker.py:598–646`); identify which behavior derives from kind and which requires explicit policy or user intent.

**G3: Whole approach**
The defect is not simply two stored fields. It is two independently editable answers presented as the same fact, with readers choosing different answers (`AssetDetailPage.tsx:331–340,439–455`; `ItemInspectorDrawer.tsx:247–258`; `expiry_tracker.py:586–591`). O1 and O2 copy values without removing the competing writer; O4 defers the defect. O3 can fix the user-visible inconsistency if it unifies the read and edit paths, but fallback does not remove the underlying ambiguity. **Opinion:** Use O3 for Stage C and settle the permanent authority at P2; don't turn an interim display rule into a schema commitment. No objection to the binding decisions.

Read the AGENTS top section, the context pack, relevant named sources and the extras above; deliberately did not use `STATE.md`, `docs/decisions/`, later SG-362–369 packets, other reviews, or live data; wrote nothing.
debug-report-end
