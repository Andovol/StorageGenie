ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=57 exit=0 commit=e241a6cb5808b9deb87380ca017f952aa0c8aaa3 excluded=2901 inlined=19 inline_bytes=144103 inline_dropped=1 excerpts=3 excerpt_bytes=17741 excerpts_clamped=0 bare_resolved=2 denied=0
Extra files read: `docs/reviews/2026-12-18-sg422-phase-a-prompt.md`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `backend/app/api/v1/users.py`, `backend/app/models/assertion.py`, `backend/app/services/asset_kind.py`, `backend/app/services/effective_kind.py`, `frontend/src/components/wardrobe/CropBox.sg409.test.tsx`, `frontend/src/components/wardrobe/palette.ts`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/test-setup.ts`, `frontend/src/theme/tokens.css`.

1. **Changed & clearing rules:** `update_garment` (`backend/app/services/wardrobe.py:435-494`) keeps absent keys, clears `colour2`/`size`/`wearer_id`/`crop` on `null` (`:311-366`), rejects `null` for `part`/`colour` (`:295-310`), and 422s `"a garment keeps its photo"` on `evidence_id: null` (`:344-353`).
- *Name/size:* `WardrobeAddPage.tsx` trims both; `WardrobeViewerPage.tsx` renders whitespace-only `display_name` as `"Not set"`, while `wardrobe.py:469-470` passes `display_name` verbatim (`size` 422s >12 chars, `:320-327`). *Opinion:* trim, compare to `(initial ?? "").trim()`, send `null` when `""`.
- *Wearer/colour2:* `null` clears (`:311-317`, `:330-341`); `""` / `"None"` sends `null` if changed.
- *Crop:* `CropBox.tsx` yields 4-decimal numbers or `null`. *Opinion:* compare `null` vs object and field diffs `< 1e-9`; clearing sends `null` (`:356-366`).
- *New photo:* Backend `:388-402` clears prior crop if `evidence_id` changes without `crop`, or applies/clears `crop` if sent. *Opinion:* send `evidence_id` plus `crop` only when set.

2. **Unusual data:**
- *No photo:* Viewer shows placeholder; backend `:458-464` 422s `crop` without photo. *Opinion:* allow saving metadata without a photo.
- *No/unknown colour:* `colour` is nullable (`client.ts:176-345`); `ChoiceGroup` leaves unknown slugs unselected. *Opinion:* allow saving other fields without overwriting untouched/unknown `colour`.
- *Missing wearer / failed people fetch:* Viewer shows fallback text; a bare `<select>` coerces missing IDs to `""` (*Unassigned*). *Opinion:* keep a fallback `<option>` for `initial.wearer_id`, and on fetch failure preserve it with wearer disabled.
- *Broken photo:* *Opinion:* allow metadata edits on existing load failure; block Save only if a new upload fails.

3. **Save states:**
- *Nothing changed:* Backend 422s `"No fields to update"` (`wardrobe.py:125-126`). Disable Save until dirty (*opinion*).
- *Save/upload in flight:* Disable Save (*opinion*).
- *409 (`wardrobe.py:119-123`):* Show prompt's message + *Reload*; *Reload* re-fetches garment and resets form values and baseline to latest, discarding typed edits (*opinion*).
- *404:* Per `WardrobeViewerPage.tsx`, `"Not Found"` -> `PlainNotFound`; `"Garment not found"` -> item-not-found + `/wardrobe` link.
- *Lost connection post-save:* Generic error; stale `version` causes 409 on retry (*opinion*).

4. **Viewer, Back, unsaved changes:** `WardrobeViewerPage.tsx` re-fetches on mount. *Opinion:* navigate with `{ replace: true }` so Back goes to `/wardrobe`; omit leave-blockers (`App.tsx` lacks a data router).

5. **Form reuse:** *Opinion:* build `WardrobeEditPage.tsx` standalone reusing `ChoiceGroup`, `CropBox`, `PARTS`, `paletteLabel`, and `saveSentence`. Full-form sharing risks `WardrobeAddPage` test regressions.

6. **Slicing & cuts:** *Opinion:* **one slice** if standalone, `CropBox` mounts only on *Edit crop*/*Change photo*, and leave-guard is cut; **two slices** if refactoring the add form.

7. **Riskiest premise:** Assuming 835 s–1100 s fits when upload+crop took 1507 s and W-d4 adds a missing `client.ts` `PATCH` helper, diffing, 409 reload, and edit-crop state; also `wardrobe.py:114` skips locking if `If-Match` is omitted (`version?: number`, `client.ts:176-345`).
