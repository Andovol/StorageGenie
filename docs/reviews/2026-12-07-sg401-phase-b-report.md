ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=55 exit=0 commit=1bd5643e499008d2c150b1d2ecc859a18b175e8f excluded=2781 inlined=17 inline_bytes=141222 inline_dropped=1 excerpts=0 excerpt_bytes=0 denied=0
**Extra files inlined:** `docs/reviews/2026-12-07-sg401-phase-b-prompt.md`, full `AGENTS.md`, `CLAUDE.md`, `.review-include`, `.review-exclude`, `backend/app/config.py`, `docs/reviews/2026-12-07-sg401-phase-a-prompt.md`, `frontend/src/modules/temporaryCategoryModuleMap.ts`, `backend/app/services/opened_countdown.py`, `backend/app/plugins/expiry_tracker.py`.

**(1) Case against the pick:**
- `compute_stats` keeps `assets.active` unfiltered while dropping `clothing` from `_aggregate_assets`, breaking `assets.active == sum(category.*) + category.uncategorized` and `assets.active == sum(expiry.*)` once garments exist.
- `compute_stats` keeps unchanged `source` strings (`"ACTIVE asset..."`) in `stats` for `run_insights`, misstating filtered semantics; a clothing-only household passes `assets["total"] == 0` and feeds all-zero category/expiry stats to the LLM.
- Adding a second SQL query via `exclude_module(..., lifecycle.active_clause())` can drift from Python `lifecycle.is_active(asset)` (`opinion`: `lifecycle.py` not inlined).

**(2) Unverified premises:**
- Whether `analytics-insights-v1.md` or any reader assumes `assets.active == sum(category.*) + uncategorized` (`opinion`: prompt and UI/other readers not inlined).
- Whether `PlanningSuggestion`/`ReviewTask` leak clothing or the `907 passed` gate baseline holds (`opinion`: models not inlined).

**(3) Builder walk & STOPs:**
- **Scope ceiling:** fits `compute_stats`, both test files, G1-shaped old-test edits, `docs/worklogs/SG-401*`, `output/SG-401-scratch/`.
- **N1–N3 & (b):** N1's no-row item must stay unclassified (unlike `test_sg397_module_filter.py`'s `norow`) to count in `uncategorized`. N2 (`analytics.py` uses UTC `as_of`) diverges from local `date.today()` fixtures. **N3 cannot FAIL before G3** if written like `test_m4_module_null_reappears` (asserting `g1` in `uncategorized` post-update), because pre-G3 `compute_stats` already counts `g1`—hitting G2's FAIL gate unless N3 checks `g1` absent first. **(b)** holds: `cosmetics_personal_care` has `opened_date_tracking=True`, no `MODULE_FOR_KIND` entry (`c1` gets `module=None`), and `compute_opened_countdown` returns rows without `opened_date`.
- **Working directory & scratch:** `pytest` runs from `backend/`, whereas `rg`/`ruff`/`git`/`rm -rf output/SG-401-scratch` must run from repo root; touching `output/` or `output/dispatch` is a STOP.
- **Receipt:** `git fetch` fails if `refs/notes/storagegenie-coder-reports` does not exist remotely yet; `git notes add` fails on retry if a note exists on `HEAD`; refused `git push` is a verbatim STOP.

**(4) Settling observation:**
Read `analytics-insights-v1.md` and run G1's `rg` across `backend/app` and `frontend/src` to check for sum-equality assumptions; run G2(a)–(b) pre-G3 to verify N3 fails and `c1` appears.
