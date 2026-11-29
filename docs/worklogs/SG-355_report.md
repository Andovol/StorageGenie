SG-355 Phase A (blind) | `agent=plan` | `openai/gpt-6.2-sol` | effort `medium`
Contract version: `0.69.0` (recorded in `AGENTS.md:4`).
Base ref requested: `origin/automation`
Resolved commit: `unknown`
Database: none. Restart: none. Wrote nothing.

**Picks:** Q1 remove kind from catalog cards; Q2 count what the active view renders; Q3 wrap names to two lines; Q4 keep kind editable, hide system status, drop per-field provenance, use one heading; Q5 fix the 13 px text and 44 px touch-target misses.

**Extra files read:** `frontend/src/components/catalog/groupPacks.ts`, `frontend/src/components/shell/CatalogToolbar.tsx`, `frontend/src/api/types.ts` (targeted matches only). No `CODER.md` found in the snapshot.

**Q1 · Kind under every card**
(a) **Pick (a):** Drop the kind line on catalog grid cards. Keep kinds in the filters and table; don't hardwire the removal into the shared card for Wardrobe.
(b) **Why:** SG-340 shots 01 and 03 show “Food & beverages” both in the filters and beneath every card. `ProductCard.tsx:238–240` renders it unconditionally, `tokens.css:225–237` already hides it on phones, and `ProductGrid.tsx:191–196` keeps it in the table. The pack records the same repetition with “Uncategorized” after manual adds.
(c) **Missed option:** State the selected kind once above results, not per card. I checked the existing filter labels and active-filter state (`CatalogPage.tsx:180–205,288–295`); the toolbar already supplies that context, so I wouldn't add another label now.
(d) **Riskiest premise:** Kind isn't needed to distinguish cards while browsing mixed results. Inspect an existing mixed-kind fixture or archived capture, especially look-alike items with similar names; check whether the photo and name alone distinguish them.

**Q2 · Title count**
(a) **Pick (a):** Count the loaded cards in Photo grid and the loaded rows in List or Gone. Use “things” for grouped cards; call the List count “entries” so switching views doesn't imply the household gained items. Keep `N packs` on cards.
(b) **Why:** SG-340 shot 01 shows “13 things” above 10 cards. `CatalogPage.tsx:344` passes `displayed.length`, but `:443–449` sends grouped items to the grid and ungrouped items to List; Gone maps `displayed` directly (`:394–395`). Derive each count from the same array that view renders, not the Gone facet count or the expiry count.
(c) **Missed option:** Omit the number in the heading area and put “10 cards shown” beside results. I checked `AppShell.tsx:72–79`; the count is already a separate line beneath the heading, so moving it adds layout work without solving any extra mismatch.
(d) **Riskiest premise:** Loading another page can add packs to an existing card without adding a card, and that won't read as a broken button. Read an existing paginated fixture or capture with a same-name pack across the page boundary; verify the card count stays put while its `N packs` increases.

**Q3 · Names cut at 390**
(a) **Pick (a):** Wrap grid names to two lines before ellipsis, at the current type sizes. Keep the 3/4-across setting and let the table name cell wrap independently without widening the table.
(b) **Why:** SG-345 shot 04 shows “Chopped Tomat…” at three across. The grid's single-line rule is explicit (`tokens.css:204–211`), and the table repeats it (`ProductGrid.tsx:177–188`). The phone size is already 13 px (`tokens.css:232–234`), so smaller type would break the floor.
(c) **Missed option:** Offer two across as an optional reading density rather than imposing it at 390. I checked the persisted 3/4 setting (`CatalogPage.tsx:99–116`); wrapping is the smaller first fix.
(d) **Riskiest premise:** Two lines are enough at four across without making dates and pack counts hard to scan. Inspect a 390 px capture of the built grid at both densities with the tomato name, a long unbroken name, and neighboring date and pack lines.

**Q4 · Review card**
(a) **Pick:** Raw values: (a) for kind, with a labelled choice such as “Not chosen yet”; (b) for status if it is system-owned. Provenance: (a), drop it under fields. Headings: (a), use one page-level “Check this item” for a pending review and “In your catalog” once committed.
(b) **Why:** SG-326 shots 05/06 show the duplicate headings and raw values. `CandidateCard.tsx:103–107,149–156` treats every field as editable text and prints confidence/source separately, even though some sources default to `deterministic` (`:14–24`). `AssetForm.tsx:275–284` already separates visible kind labels from submitted IDs. Keep raw values in decision payloads; don't substitute display text or discard hidden values.
(c) **Missed option:** If a candidate can legitimately propose a status the owner needs to know, show a read-only plain-language sentence instead of hiding it or offering a text box. I checked the generic `Candidate.fields` type and the card's decision handlers; neither establishes who owns status.
(d) **Riskiest premise:** Hiding status and changing the kind control won't alter what Accept, Save edits, or duplicate choices submit. Read the existing action fixtures and request expectations, including the keyboard Accept path (`ReviewPage.tsx:88–98`), and compare what they submit with the displayed labels and edited values.

**Q5 · Other phone friction**
(a) **Pick:** Raise the Capture formats note and review photo fallback to ≥13 px. Apply the ≥44 px target floor at 390 to the touched controls, starting with review inputs/duplicate actions and catalog List, Gone, and Load more actions.
(b) **Why:** `AssetForm.tsx:366–367` and `CandidateCard.tsx:164` explicitly use 11 px. The duplicate buttons in SG-326 shot 06 look short; `CandidateCard.tsx:132–140` uses `CONTROL_STYLE`, whose `4px 10px` padding sets no minimum (`CatalogToolbar.tsx:99–106`). The table action and Load more also lack explicit minimums in their inline styles (`ProductGrid.tsx:211–235`, `CatalogPage.tsx:454–463`).
(c) **Missed option:** For blocked reviews, replace “Acceptance is blocked until the open review task(s) are resolved” with a direct next step such as “Open Inbox to finish checking this item.” I checked the blocked and date-only branches (`CandidateCard.tsx:227–235`); they already distinguish when the owner needs to act.
(d) **Riskiest premise:** Bigger targets won't clip, overlap, or create page-wide horizontal scrolling at 390. Inspect a built 390 px capture and measured bounds for the wrapped duplicate choices, date input, and catalog actions; distinguish the List's intentional scroll region from page overflow.

**G3 · Whole approach**
**Opinion:** One frontend build slice is the right cut: each route has its own acceptance checks, but both fixes are bounded presentation work. Keep new behavior checks in the build. A separate slice can align demonstrably stale expectations, but not defer a failing count, decision-payload regression, or other evidence the build needs to pass. No objection to the binding decisions.
**Catalog proof on screen:** Show the same 13-pack fixture as 10 grouped cards and 13 List entries, retaining `N packs`, dates, and category navigation without repeated kind labels. Show search/filter, empty, Gone, and Load more counts following the rendered results. At 390, show the tomato name readable at three across and check four across for layout regressions.
**Review/Capture proof on screen:** At 390 and desktop, show one heading, a human-readable kind choice, no raw status or confidence/source rows, and intact normal, duplicate, blocked, and committed states. Show the Capture note and missing-photo fallback at ≥13 px, measure touched controls at ≥44 px at 390, and check Midnight light/dark and square corners using existing fixtures and images only.

Read the `AGENTS.md` top section, the context pack, its named UI sources and relevant archived shots, and the extras listed above; deliberately did not use `STATE.md`, `docs/decisions/`, `docs/packets/SG-356*`, other review files, or live/browser evidence.
