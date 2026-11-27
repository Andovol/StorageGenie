SG-346 Phase A blind | `coder=opencode model=openai/gpt-6.2-sol effort=medium agent=plan`
Contract version (PB-4): `0.67.1` (recorded in `AGENTS.md:4`).
Base ref requested: `origin/automation`
Resolved base commit: `unknown`
Extra files read beyond G1 steps 1–3: none.

**Q1 — Header Add Item**
- (a) PICK: Pack option (a). Both header variants should open `/capture` directly. Keep **Import from photos** as a visible secondary action on that page; remove the redundant **Capture** nav label, not the route.
- (b) WHY: Both **Add item** links already point to `/capture` but cancel navigation to open import (`AppHeader.tsx:81–87`, `App.tsx:153–160`). The manual form accepts a name without a photo (`AssetForm.tsx:90–95`); import cannot process an empty queue (`AssetImportModal.tsx:345–349`).
- (c) MISSED: Two separately labelled header actions, with manual add primary and photo import secondary. That saves an importer a tap, but adds another action to a header that already wraps (`AppHeader.tsx:44–50`).
- (d) RISK: Moving import to the add page could bury it on phones. Read-only check: inspect the proposed markup and breakpoint styles to confirm the import action remains in the first action group, outside collapsed navigation or optional details.

**Q2 — Saving the Date**
- (a) PICK: Pack option (a), with explicit recovery. Use the served category list; require a date-capable category only if a date is entered. Validate before creating, then create → classify if selected → save the date if entered. If a follow-up fails, show “Item added; category/date not saved” as appropriate and retry only the unfinished step against the same item.
- (b) WHY: The client already exposes both follow-up calls (`api/client.ts:278–289,305–323`), the taxonomy is served (`hooks/useAssets.ts:75–85`), and the server rejects dates on unclassified and non-perishable items (`expiry_tracker.py:862–870`). Classification alone can open a manual-entry task (`:567–571,586–597`); a successful date write resolves it (`:871–885`). Don’t silently treat a blank date as an explicit clear.
- (c) MISSED: Leave create unchanged and fix date editing on an existing item: prompt for category in the date editor, then classify and save. That also helps items already affected by T6, but doesn’t let someone enter a labelled date as they add the item.
- (d) RISK: The first date write after classification may need a fresh concurrency token. Read-only check: trace the two route handlers and existing endpoint tests for omitted and stale `If-Match`; the client’s optional parameter alone doesn’t establish what the server accepts.

**Q3 — Old Kind List**
- (a) PICK: Pack option (a). Replace the old selector with one user-facing **Category** field; keep sending the existing `asset_type: "unknown"` value for manual adds rather than changing the schema or guessing a mapping.
- (b) WHY: The form already defaults to `unknown` and sends it as `asset_type` (`AssetForm.tsx:42–47,132–134`). The old list has `product` and `consumable` but no **Food & beverages** (`:173–183`); the latter is a separate plugin category (`expiry_tracker.py:160–193`). Core type is still a supported asset query filter (`hooks/useAssets.ts:14–31`).
- (c) MISSED: Offer core type only in post-save advanced editing if a real consumer needs humans to set it. I checked the create payload and query filter; they show the field exists, not that it belongs in the add flow.
- (d) RISK: A downstream workflow may depend on people explicitly setting core type during creation. Read-only check: inspect targeted type-filter and saved-search fixtures and consumers for manually created assets expected to appear under a non-`unknown` type.

**Q4 — Phone Flow**
- (a) PICK: Make the same-name warning a clear decision at the Save button. Move focus to it when it appears, preserve the draft, and label the options **Add another item**, **Open existing item**, and **Keep editing**.
- (b) WHY: Same-name matches stop submission before create (`AssetForm.tsx:100–118`), but the warning is a status block below the photo section and **Add to catalog** remains available underneath (`:268–307`). Opinion: on a phone, that can look like Save did nothing; tapping it again repeats the lookup rather than confirming the choice.
- (c) MISSED: Use a focused confirmation dialog instead of an inline decision. The inline version is my preference because it keeps the entered name, category, and date in context (opinion).
- (d) RISK: The proposed focus move may conflict with existing form focus handling. Read-only check: inspect the proposed focus effect and keyboard-test source for focus on warning, return to Save on **Keep editing**, and no second lookup while the choice is open.

**G3 — Whole Approach**
The supplied pack ends at Q4; there is no separate closing section. My whole-flow recommendation: make manual add the default, keep photo import explicit, and use the shared form shell for Wardrobe without making expiry taxonomy or date entry universal (pack:16–17). Manual add must not invoke the import run path (`AssetForm.tsx:127–151`, `AssetImportModal.tsx:139–160`).
The release blocker is duplicate creation after a partial save: today each create attempt generates a new idempotency key (`AssetForm.tsx:145–151`). Keep one key per logical create, retain the returned ID for follow-up retries, and provide an **Open item** exit if completion fails. Verify that a name-only save works, a dated save keeps its date on detail, and retry after either follow-up fails still leaves exactly one item. If the build cannot make that recovery clear, prefer the post-create editor over presenting three writes as one atomic save (opinion). No objection to the pack’s binding decisions.

Read the `AGENTS.md` top section, the context pack, and its eight table-listed source files; deliberately did not use `STATE.md`, `docs/decisions/`, `docs/packets/SG-347*`, or other reviews. Database and restarts: none. I wrote nothing, committed nothing, and pushed nothing.
