ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=106 exit=0 commit=f2c64ccf9151d885e8d4d815feeb2f3885d83ac1 excluded=2679 inlined=19 inline_bytes=148902 inline_dropped=4 excerpts=0 excerpt_bytes=0 denied=0
**Files read beyond prompt set:** `AGENTS.md` (after first section), `CLAUDE.md`, `.review-include`, `.review-exclude`, `docs/reviews/2026-12-05-sg384-review-prompt.md`, `backend/app/config.py`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `backend/app/models/assertion.py`, `frontend/src/theme/tokens.css`, `docs/reviews/2026-12-05-kind-home-context.md`, `docs/reviews/2026-12-05-d56-phase-a-prompt.md`, `backend/app/models/relation.py`.

**(1) Builder walk & STOPs**
- **Goal vs. scope ceiling:** Scope ceiling allows writing only `docs/worklogs/SG-384*` ("Any other file is a STOP"), blocking the `output/SG-384-scratch/` script required by G0/G2. Authorised runtimes omit `date`, `rm`, and `git commit/push/fetch/notes/rev-parse`.
- **Permissions:** Contract-folder denial is "not a STOP", yet Scope ceiling makes any denied privileged operation a STOP. A refused `git push` is a STOP (`opinion`: `AGENTS.md` dispatch key is dispatch-only).
- **Proofs & scratch:** G0 sets `TMPDIR` inside `output/SG-384-scratch`, then A5 deletes scratch before the report commit—risking git failures or `/tmp` fallback. A5 requires a clean tree before the report commit without specifying an inventory-only commit.
- **Receipt:** `AGENTS.md` `{{RECEIPT_CMD}}` requires reading the note back from the server; Publish pushes `refs/notes/storagegenie-coder-reports` and fetches `automation`, never reading back the note.

**(2) Internal contradictions**
- `DATABASE: none` forbids connecting to port `8003` outside G0, while G0 and **A1** require health `200` at start **and end**.
- Scope ceiling forbids writing outside `docs/worklogs/SG-384*`, while G0/G2/A5/Scope-ceiling require writing a script in `output/SG-384-scratch/`.
- Authorised runtimes exclude `date`, `rm`, and `git` write/publish commands required by G0/A5/Publish.

**(3) "Why this exists" premises falsified**
- None falsified in the named inlined files. `effective_kind.py:45` (`created_at DESC, id DESC`) vs `expiry_tracker.py:~354` (`_active_assertion` omits `id DESC`) is confirmed. `assets.py:~252-330`/`:276` corresponds to `assets.py:~241-334`/`:270`. Other listed `Assertion` importers are not inlined.

**(4) Readers missed by G1 (a)–(e)**
- `backend/app/plugins/expiry_tracker.py:~680,~702,~739,~813`: `store_opened_date`, `clear_opened_date`, `clear_expiry_date`, `store_manual_expiry` read category via `_accepted_classification_category` (`~632`) or `get_classification` (`~621`), matching none of (a)–(e).
- `backend/app/api/v1/assets.py:~380-515`: unfiltered `list_assets`/`asset_facets` read/count across modules when filter params are absent (missed by (d)); `create_saved_search` (`~552-586`) stores `query_json` kind/category filters; `get_taxonomy` (`:46-78`) reads plugin taxonomies.
- `backend/app/config.py:46` (`sg_prompt_category`).
- `opinion`: uninlined callers of `get_classification`/`_accepted_classification_category` and `frontend/src` readers of `asset.kind` are also missed.
