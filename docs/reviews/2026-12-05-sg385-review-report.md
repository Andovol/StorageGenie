ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=108 exit=0 commit=4b3d230576561b2bcc35a4f0051a25404412faef excluded=2682 inlined=10 inline_bytes=149695 inline_dropped=12 excerpts=0 excerpt_bytes=0 denied=0
Extra files read: `docs/reviews/2026-12-05-sg385-review-prompt.md`, remainder of `AGENTS.md`, `CLAUDE.md`, `.review-include`, `.review-exclude`. Not provided: `backend/scripts/backfill_asset_lifecycle.py`, `backend/alembic/versions/20261023_sg233_reminder.py`, `backend/tests/test_asset_facets.py`, and other packet-named files.

(1) **Builder walk & STOPs:**
- **Goal vs. ceiling:** `G2` requires `source_assertion_id` while reusing `effective_kind.py` with no rule copy, yet Scope ceiling freezes `effective_kind.py` (see #2). Any edit outside ceiling files stops that item (`PG-EV-03`).
- **Permissions:** Contract-folder denial is exempted; any other denied privileged command or refused `git push` is a STOP. `/tmp` and touching `output/dispatch` are forbidden (`AGENTS.md`).
- **Proofs & scratch:** Scratch stays under `output/SG-385-scratch/` and is deleted before the report; `docs/worklogs/SG-385*` proofs must be committed so the tree is clean except `output/` (`A6`).
- **Receipt:** `AGENTS.md` requires reading the server note back; Publish pushes `refs/notes/storagegenie-coder-reports` without fetching/verifying the note back (`opinion`: minor gap unless enforced).

(2) **Contradictions:**
`G2`/`A2`/`A7` require reusing `effective_kind.py` (`effective_kind_expression` or `kind_from_assertions`) with no second copy of the rule, plus setting `source_assertion_id`. `effective_kind.py:33-105` returns only the kind `str` (`best` at `:95` discards `id`), while Scope ceiling forbids editing `effective_kind.py`.

(3) **Falsified premises:**
- `candidates.py` acceptance cannot write a classification assertion: `ALLOWED_CANDIDATE_FIELDS` (`candidates.py:97-122`) omits `plugin:expiry-tracker/classification`.
- Minor line offsets: `Asset(` is `asset_service.py:47-55` (`:46` calls `resolve_display_name`); `upsert_assertion` is `assertion_service.py:9-46`, not `:12-51`.

(4) **Kind writers missed by G3:**
- `upsert_assertion` (`assertion_service.py:9-36`) takes `field_path` dynamically, missed by `CLASSIFICATION_FIELD` greps without tracing callers.
- G3 misses deleting an accepted classification `Assertion` or updating its `value_json`, `field_path`, or `created_at` (`effective_kind.py:37-45`) without an insert or `review_state` change (none seen in the 5 inlined backend files; uninlined files `opinion`).

(5) **1100 s stop rule:**
`opinion`: likely over 1100 s. Packet evidence shows SG-371 (10 files + schema) took 1143 s; SG-385 has comparable file/schema scope plus test-first FAIL, per-goal commits, and the full backend suite.
