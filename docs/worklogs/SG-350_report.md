SG-350 | Phase A blind review | `agent=plan`
Contract version: `0.69.0` (`AGENTS.md:4`).
Base ref requested: `origin/automation`. Resolved commit: `unknown` (snapshot has no `.git`). Database: none. Restart: none.
Extra files read beyond G1 steps 1–3: `frontend/src/api/client.ts`, `frontend/src/lib/labels.ts`.

**Q1. Pack Editor**
- (a) **Pick (a) + (i):** Use two quiet inline rows and one main Save for date and amount. When shelf life is unset, put that choice in the pack editor and enable date entry only after an applicable choice is saved. Amount editing should not depend on shelf life. Preserve date type, explicit clearing, and the counted-pack shortcuts without giving them equal visual weight.
- (b) **Why:** SG-340 shot 07 shows two separate editing blocks and two Saves. `AssetDetailPage.tsx:542–550` currently exposes date entry on an unclassified pack, but `expiry_tracker.py:862–870` rejects it. `ExpiryPage.tsx:16,268` uses the shared date-type labels, not the form UI, so leave that export and the Expiry page alone.
- (c) **Missed option:** Keep separate commits but make each quiet row independently editable and save only the active row. I checked the distinct date and amount writes in `ExpiryEntryForm.tsx:71–85` and `AssetDetailPage.tsx:592–599`.
- (d) **Riskiest premise:** One Save can coordinate two writes without losing a draft or implying both succeeded. Read a mock run’s request trace and failed-save capture: if date saves and amount fails, the saved date should remain visible, the amount draft should survive, and retry should send only the amount with a fresh version.

**Q2. Gone Reasons**
- (a) **Pick (b):** Keep one-tap *Used up* on each pack and add a labelled secondary control for *Thrown away* and *Given away*. Remove the duplicate live actions from More, but retain durable *Put back* for the opened archived item.
- (b) **Why:** The row action targets `packId` and hard-codes `used_up`; More offers all three reasons but targets the opened `asset.id` (`AssetDetailPage.tsx:870–886,957–978,1498–1528`). Keeping the reason beside the pack makes the target explicit and preserves *Given away* for Wardrobe.
- (c) **Missed option:** Put the two alternate reasons inside the existing pack editor instead of adding a third control to every row. I checked that Edit already opens against the selected pack (`AssetDetailPage.tsx:1231–1260`).
- (d) **Riskiest premise:** Archiving the opened pack will not strand the user or leave stale More controls while siblings remain. Read a mock two-pack trace and captures showing removal of the opened pack, Undo, and *Put back* after reload; the sibling must remain unchanged.

**Q3. Evidence And Details**
- (a) **Pick Attach (b), Details (a):** Use a styled *Choose files* control, show the selected names with a way to remove them, then require *Attach*. Render Details as short field/value statements with meaningful provenance beneath each; omit empty metadata rather than dropping real confidence or evidence counts.
- (b) **Why:** SG-345 shot 09 shows the raw picker and six columns, two populated by dashes in that fixture. `AssetDetailPage.tsx:927–945,1606–1657` already separates selection from upload and has data for a stacked presentation.
- (c) **Missed option:** Route the photo-area shortcut and More to the same explicit attachment flow. I checked both entry points: the photo shortcut currently uploads on selection, while More waits for confirmation; both target the opened item (`AssetDetailPage.tsx:927–945,1031–1048,1169–1178`).
- (d) **Riskiest premise:** Users can tell which record receives files when the hero photo comes from a sibling pack (`AssetDetailPage.tsx:1117–1123`). Read a mock capture of that state alongside the attach request and refreshed gallery; the UI label and request target must agree.

**Q4. Paid Enrich**
- (a) **Pick (b):** Remove the callable Enrich action from the item page for this stage. Leave the backend and any other entry points out of scope.
- (b) **Why:** The pack prohibits provider spend, yet the page passes `lastSpendUsd={null}`, the button substitutes zero for its check, and a press POSTs to `/v1/enrich/${id}` (`AssetDetailPage.tsx:109–116,947–955,1591–1596`). A quieter button still permits a paid click.
- (c) **Missed option:** Keep a non-interactive “Paid lookup unavailable” note if users need to know where the action went. I checked the existing cost copy and confirmed it sits beside a callable control (`AssetDetailPage.tsx:118–130`).
- (d) **Riskiest premise:** Removing Enrich does not hide previously saved alternates users rely on. Read the alternates data path and a mock capture for an already-enriched item; the current page supplies alternates only from the press response (`AssetDetailPage.tsx:947–951,1593–1595`).

**Q5. Date Display**
- (a) **Pick (a):** Keep the native picker and show the current draft in app wording immediately beside or beneath it. Use the same ISO date-only formatter as the pack row; do not promise to change the picker’s internal order.
- (b) **Why:** SG-345 shot 05 shows `12/02/2026` alongside `Use by 2 Dec 2026`. `labels.ts:189–199` formats ISO date-only values without a timezone conversion; `AssetDetailPage.tsx:485–493` already uses it.
- (c) **Missed option:** Show the owner-word date as the read state and reveal the native field only when changing it. I checked that the pack row already separates the formatted date from the editor (`AssetDetailPage.tsx:1219–1260`).
- (d) **Riskiest premise:** The companion text resolves ambiguity while the picker is in use, not just afterward. Read 390 px captures or a recording from iOS Safari and Android Chrome with an ambiguous date, including after selection and before Save.

**Q6. Phone Usability**
- (a) **Pick:** Make Undo a visibly styled button and use 44 × 44 px targets for item-page controls at 390 px, including the folds and attachment controls. Give “did not save” a warning/error treatment with explicit text, not just a color change.
- (b) **Why:** Pack T10 measures Undo at 16 px; `AssetDetailPage.tsx:1289–1297` gives it zero padding, and `:1187–1189` renders the carried failure in success green. The existing pack Edit and Used up buttons already use 44 px minimum height (`:1231–1248`).
- (c) **Missed option:** Distinguish unknown quantity from zero. I checked `AssetDetailPage.tsx:1069–1071,1466–1487`: an unset count can show both “No count yet” and “None left,” nudging someone to mark a pack gone without a count.
- (d) **Riskiest premise:** Larger controls fit without overlap or horizontal scrolling in real states. Read a 390 px bounding-box and focus-order capture with a long item name, Edit and More open, and a failure visible; verify Undo is reachable by keyboard and touch.

**G3. Whole Approach**
- **Cut (opinion):** One frontend build slice is the right size if it includes tests for changed behavior. Use a separate old-test alignment slice only for independently demonstrated pre-existing failures or mechanical cleanup, not tests invalidated by this build. The integration risk is pack identity and partial saves, not the number of CSS changes (`AssetDetailPage.tsx:592–612,957–978`; `ExpiryEntryForm.tsx:71–109`).
- **On-screen proof:** At 390 px in light and dark, plus one desktop check, show Midnight styling and intact pack rows and folds. Use mock fixtures to show an unclassified pack gaining shelf life and a date; a sibling staying unchanged through save, removal and Undo; a non-perishable item without date entry; a partial failure that keeps the unsaved draft; and evidence selection, attachment and readable Details. Include target measurements, visible keyboard focus, no horizontal scrolling, and a request trace showing no provider calls.

Read the `AGENTS.md` top section, the context pack, the named implementation sources and SG-340 shots 07/08/09 and SG-345 shots 05/06/09; deliberately did not use `STATE.md`, decisions, SG-351 packets, other reviews, or the underlying worklog prose. Wrote nothing.
