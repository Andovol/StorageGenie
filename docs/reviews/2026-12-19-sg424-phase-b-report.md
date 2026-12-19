ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=64 exit=0 commit=799a3cbc711b42d72c4781eb5e44b148f11fd04b excluded=2914 inlined=21 inline_bytes=149951 inline_dropped=11 excerpts=0 excerpt_bytes=0 excerpts_clamped=0 bare_resolved=2 denied=0
**Extra files read:** `docs/reviews/2026-12-19-sg424-phase-b-prompt.md`, `frontend/src/theme/tokens.css`, `AGENTS.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `backend/app/models/assertion.py`, `backend/app/services/effective_kind.py`, `CLAUDE.md`.

### Case against the pick
Splitting W-e contradicts `docs/plans/2026-12-05-p2-wardrobe-design.md:43` (`"W-e | shots | 375 and 1440, light and dark"`) and duplicates preflight, migration, Vite build (`300 s` bound), server/Chrome startup, seeding, and publish overhead across two slices (`RUN_BUDGET_S` 2100 s, stop 1300 s). `"Expected ≈700 s"` (`SG-424`) is `"UNVERIFIED — my estimate"` from SG-383 (`1068 s`, 7 shots). `opinion`: one 14-shot run avoids doubled setup.

**Unchecked premises:** private mockup (D57), `SG-422_report.md`, `lang/frontend.md`, `asset_kind.py`, `client.ts`, `palette.ts`, `ChoiceGroup.tsx`, `cropFrame.ts`, `UserCreate`, and household creation are not inlined, leaving M1–M9 fidelity, `paletteLabel` output, button elements, and user/household creation unverified.
**Settling observation:** SG-424's actual elapsed seconds (well below 1300 s means splitting added pure overhead).

### Builder walk
- **Seed calls:** All 11 part slugs, 16 palette slugs (`backend/app/services/wardrobe.py:29-33`), size `<= 12` (`MAX_SIZE_CHARS = 12`, `wardrobe.py:45`), omitted `evidence_id` (`wardrobe.py:98-102`), and valid fractional crops (`wardrobe.py:53-67`) pass validators. However, no endpoint is named to create the household before `POST /v1/households/{id}/users` (`users.py:21`), and `UserCreate` is not inlined (`opinion`: seed script must create/reuse a household).
- **Unauthorised commands:** Scope ceiling omits `date`, `test -e`, `grep`, `wc`, `tail`, `ls`, `git log`, and file-writing tools for `docs/worklogs/SG-424*`.
- **Broken `cwd=backend` / `cwd=frontend` paths:** `G1` redirects/writes `output/SG-424-scratch/logs/<name>.log` and `<name>.pid` while starting backend from `backend/` and `vite preview` from `frontend/`. Relative `output/SG-424-scratch/...` resolves inside `backend/` and `frontend/`, failing or leaving artifacts missed by `rm -rf output/SG-424-scratch`.
- **Forbidden-word check:** None of the forbidden strings appear in `WardrobeGalleryPage.tsx` or `WardrobeViewerPage.tsx` (`parts.ts:10` has `"One-piece"`, capitalized). Unverified for `palette.ts` and the un-inlined global nav (where `"evidence"` could appear if linked).
- **Filter (`Shoes` + `Green`):** Matches 0 garments (`wardrobe.py:390-409`; sneakers/boots lack `green`, dress is `one-piece`). No STOP.
- **Contradictions:** `G0` states `"Commands run from the repository root, with one exception: alembic and the backend server run with working directory backend/"`, contradicting `G1` running `vite preview` from `frontend/`. Also `G2` says `"Navigate first, then act, then shoot"` after clearing `localStorage["sg.wardrobe.wearer"]`, whereas `WardrobeGalleryPage.tsx:120-130` caches `localStorage` into `initialRef` on mount.
- **Broken reference:** `docs/plans/2026-12-05-p2-wardrobe-design.md:25` cites `backend/app/models/assertion.py:13-28`, which ends at line 26 (and uses `value_json`).

### M1–M9 "Expected in the build"
- **M1–M4, M6, M9:** Hold (`WardrobeGalleryPage.tsx:325-329,354-370,403-415`; `PageContainer.tsx:9,16`; `WardrobeViewerPage.tsx:375-397,430-439`).
- **M5:** Holds for 6 parts + `"All parts"` without counts; 17 colour buttons inferred (`"All colours"` + 16 in `wardrobe.py:29-33`; `ChoiceGroup.tsx` not inlined).
- **M7:** Holds (`tokens.css:402-412`, `WardrobeGalleryPage.tsx:50-98`; 472 px content width yields 2 columns at 1440 px).
- **M8:** Holds (`WardrobeViewerPage.tsx:287-300,324,398-429`), noting `<h1>` uses `garmentCaption` (`Part · Colour` when unnamed).
