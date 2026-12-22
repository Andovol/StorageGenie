ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=86 exit=0 commit=047f20bc3c527a068aa4c52462960eae8879615c excluded=3012 inlined=17 inline_bytes=149866 inline_dropped=6 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=4 denied=0
Extra files read (all inlined): `frontend/src/theme/tokens.css`, `AGENTS.md`, `frontend/src/routes/CapturePage.tsx`, `backend/app/api/v1/wardrobe.py`, `CLAUDE.md`, `.review-include`, `backend/app/config.py`, `backend/app/schemas/user.py`, `frontend/src/test-setup.ts`.

1. **Strongest case against the pick:**
   - **Misses N9:** The packet concedes ~1.2 screens at 390×844 because the top bar, *Name*, and photo buttons remain (`SG-436-look4-add-page.md`, N9).
   - **Breaks colour usability & touch size (`G6`, `D-h`):** `ChoiceGroup` today renders 16 labelled buttons ≥44 px tall (`WardrobeAddPage.tsx`, `ChoiceGroup.tsx`). Eight 36 px `swatchOnly` columns with 6 px gaps yield cells `≤41.6×36 px` at 375 px (below 44 px, `D-h`) and hide names until selected.
   - **Editor divergence:** Optional props (`framed`, `extra`, `columns`, `swatchOnly`) leave `WardrobeEditPage` in the old look until the next slice.
   - **Settling observation:** Live browser render at 375×667 and 390×844 measuring scroll height, swatch tap accuracy, and 172×230 crop-handle overlap. `opinion`: 4-column labelled swatches (`≥44 px`) would preserve accessibility with little height cost.

2. **Builder walk — STOPs:**
   - **Unlisted failing assertions (`sg411` T5):** `sg411-wardrobe-add-fields.sg411.test.tsx` (`"SG-411 T5 double submit"`) runs `findByText("Saving…")` and `getByRole("button", { name: "Save" })`. Under `G9`, the button text becomes `"Saving…"` while the hidden `role="status"` `"Saving…"` remains, so `findByText("Saving…")` throws on two matches and `getByRole("button", { name: "Save garment" })` fails (button name is `"Saving…"`).
   - **Missing CSS override (`ChoiceGroup.tsx` `minWidth: 44, minHeight: 44` vs `G6`):** `G6` omits overriding `minWidth: 44`/`minHeight: 44`; keeping `minWidth: 44` overflows 375 px (`8×44 + 7×6 = 394 px`).
   - **State with no rule (`G2`):** `WardrobeAddPage.tsx` wraps the `<label className="file-pick">` in `<fieldset disabled={savePending}>` and disables `<input>` while `uploading`, which does not specify or apply a disabled style on `<label>`.
   - **Part of X9 cannot fail (`A3`):** `WardrobeAddPage.tsx` already renders `"Choose a photo, a part and a main colour to save."` when empty (`X9`'s "nothing" case, `X4`'s "no crop, none", and `X6`'s `ArrowRight` pass at BASE).
   - **Listed change not needed:** `sg411` T2 only asserts `"Choose a photo, a part and a main colour to save."` when empty, which `G9` preserves—only `"Save"`→`"Save garment"` changes there.
   - **Unverified:** `sg426-save-lock`, `sg414-wardrobe-gallery`, and `WardrobeEditPage` are not inlined; other failing tests or ceiling violations cannot be ruled out.

3. **`CropBox` (172×230 px portrait, 44 px touch handles):**
   Handles (`tokens.css` `.sg409-crop-handle`) sit centred on corners (`CropBox.tsx` `HANDLE_TRANSFORM`), reaching **22 px inside** and **22 px outside**:
   - **Move:** Default `0.8×0.8` crop (`137.6×184 px`) leaves `93.6×184 px` / `137.6×140 px` bands clear. Any crop `≤44×44 px` (`w≤0.256, h≤0.191`, down to `MIN=0.05` = `8.6×11.5 px`) leaves **0 px** uncovered inside.
   - **Draw new:** Default 10% margins (`17.2 px` sides, `23 px` top/bottom) leave **0 px** clear beside the crop (`17.2 < 22`) and `93.6×1 px` strips at top/bottom.
   - **Shade layer (`D-a`):** Never swallows presses because `pointer-events: none` is on the shade container (unless a child sets `pointer-events: auto`).

4. **Worse than today:**
   - **Keyboard / screen reader:** Sighted keyboard and voice-control users lose visible names on unchosen swatches (`G6`); `G9` announces `"Saving…"` twice.
   - **Colour-blind:** Unlabelled swatches (`G6`) require tapping one-by-one to read the chosen name (`title` fails on touch).
   - **375 px phone:** Swatches shrink to `≤41.6×36 px` (`6 px` gaps); 172×230 portrait photos lose side margins under handles; 2-column *Whose* (`G8`) narrows `<select>` to `≤181.5 px`.
