ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=78 exit=0 commit=c68ab44bd3646c1b923c25ff3f6862d9a0113dec excluded=2928 inlined=18 inline_bytes=148122 inline_dropped=2 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=1 denied=0
**Additional files read:** `frontend/src/theme/tokens.css`, `AGENTS.md`, `docs/plans/2026-12-05-p2-wardrobe-design.md`, `frontend/src/routes/CapturePage.tsx`, `CLAUDE.md`, `.review-include`, `backend/app/config.py`, `backend/app/models/assertion.py`, `backend/app/services/effective_kind.py`.

### Critique of the Pick
Strongest case against shooting twelve pages first: N1–N8 differences are already deterministic in code—e.g. `"Add clothing"` (`WardrobeAddPage.tsx`), `"Save"` with `minHeight: 44` (`WardrobeAddPage.tsx`), `FORM_MAX_WIDTH = 520` and `padding: 24` stranding the form at 1440 px (`PageContainer.tsx:9,18`), `.sg-paper-control` 1 px border (`tokens.css`), and stacked `width: "100%"` inputs (`WardrobeAddPage.tsx`). Spending ~600–1300 s on twelve Chrome shots delays fixes for already-known mismatches.

Unchecked premises: the private mockup, `SG-424_report.md`, `SG-422_report.md`, `CODER.md`, `lang/frontend.md`, `parts.ts`, `palette.ts`, `cropView.ts`, `api/client.ts`, `asset_kind.py`, and `asset_service.py` are not inlined. Unverified here: 6-part count, `cropView` math, SG-424's runtime/seeding flow, `Instrument Sans Variable` font availability, contrast ratios, and whether the editor (absent from the mockup) should share add-sheet expectations.

Settling observation (`opinion`): inspect the private mockup and `SG-424_report.md`, plus one 375 px measurement for N9 total height.

### Builder Walk — STOPs
- **Seed value refused:** `validate_new_garment` (`backend/app/services/wardrobe.py`) requires `wearer_id` to be an existing `User.id` (`422 "unknown wearer"` if `"Ana"` is passed); `_validate_new_photo` refuses `crop` without an uploaded image `evidence_id` (`422 "crop without a photo"` / `"unknown evidence"`).
- **Steps the page disallows:**
  - *Filled add page:* G2 toggles theme via `localStorage["sg-theme"]` + reload, wiping unsaved `WardrobeAddPage` state between shots 02–05; `onChange` also resets `e.target.value = ""` (`WardrobeAddPage.tsx`).
  - *Edit crop before photo loads:* `GarmentEditForm` renders *Edit crop* before `loaded` becomes `true` (`WardrobeEditPage.tsx`); clicking mounts `<CropBox>` with `loaded=false` (`CropBox.tsx`), hiding the crop box (`{value && loaded ? ...}`) until `<img>` loads.
  - *Conflict twice on one garment:* Shot 11's `PATCH` updates `display_name`; if Shot 12 enters that same name after fresh load, `garmentChanges` (`garmentChanges.ts:19-21`) returns `{}` and `canSave` disables *Save* (`WardrobeEditPage.tsx`).
- **Unprovable from DOM:** `WardrobeAddPage.tsx:25` shows no crop numbers; Shots 06–09 render no crop overlay box (`WardrobeEditPage.tsx`); chosen `ChoiceGroup` options have no text readout (`ChoiceGroup.tsx:66-98`); `<input type="file">` value is cleared.
- **Unauthorised commands:** `Scope ceiling` omits `git log` (header), `git diff` (A6), `git add`/`git commit` (Report), `mkdir`, `setsid`/`nohup`, and standalone `python` for the second Pillow photo.
- **Contradictions:** Budget orders `"commit, write the report, publish"` while Report puts `WORK_HEAD` before the report commit and publishes `"after your report commit"`; the mockup is `390 × 844` while G2 shoots `375 × 812` for N9 (`844 px`); header requires `git log` in G0 while G0's literal commands omit it.
- **Broken references:** `CODER.md §14`, `lang/frontend.md`, `SG-422_report.md`, `SG-424_report.md` are absent/unreadable; N7 says *Whose* while code renders `Wearer` (`WardrobeAddPage.tsx`, `WardrobeEditPage.tsx`).

### N1–N9 "Expected in the build"
- **N1:** Holds (`WardrobeAddPage.tsx`; `WardrobeEditPage.tsx`).
- **N2:** Holds in `CropBox.tsx`; differs on Editor initial open (clipped preview in `WardrobeEditPage.tsx`).
- **N3:** Holds (no sentence in code).
- **N4:** Holds (`ChoiceGroup.tsx:66-98`); 6-button count unchecked (`parts.ts` absent).
- **N5:** Holds (`backend/app/services/wardrobe.py:30-35`; `ChoiceGroup.tsx:100-111`).
- **N6:** Holds (`WardrobeAddPage.tsx`, 17 buttons).
- **N7:** Layout holds, but label is `Wearer`, not *Whose* (`WardrobeAddPage.tsx`).
- **N8:** Holds (`WardrobeAddPage.tsx`; `tokens.css`).
- **N9:** Holds (`opinion`: stacked 44 px controls exceed 844 px; unmeasured).
