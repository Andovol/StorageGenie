ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=60 exit=0 commit=45bbb0077cde2b4eb27629b6f1d6382ffe7d713b excluded=2564 inlined=19 inline_bytes=149968 inline_dropped=42 denied=0
### (a) Critique (a)–(d) status
- **(a) Blank-DB household bootstrap (SG-375):** **addressed** — SG-375 G1 starts with `POST /v1/households` (`create_household` in `backend/app/api/v1/households.py`).
- **(a) Shared photo & `fake` extraction (SG-375):** **partly / build-scope** — `SG_CONSENT=true` with `SG_PROVIDER_ID=fake` and blank keys is authorized (`reader.py` `ai_status`/`provider_registry`); shared-photo API path and `fake.py` zero-network proof stay builder-verified (`PB-1`).
- **(a) Place B `--restore-dir` mismatch (SG-374/376):** **addressed** — SG-374 G1 adds `--restore-dir <dir>` (must not pre-exist) and SG-376 G4 passes it.
- **(a) Test-root seam & S1 coupling (SG-374):** **addressed / build-scope** — SG-374 G1 exposes `allowed_parent` only on the Python function (not the CLI); keeping synthetic mode in `backup_restore_drill.py` is accepted build-scope.
- **(a) Thumbnails, `transcript`, FTS5 views (SG-374):** **addressed** — SG-374 G2 adds `(e2)` for all storage files, exempts `_ARTIFACT_DIGEST_SOURCE_KINDS` (`transcript`) in `(e)`, keeps views in `(g)`, and forbids FTS rebuild in `(h)`.
- **(a) 1100 s budget vs full suite (SG-376):** **addressed** — SG-376 G8 runs only `test_backup_drill.py` and `test_drill_seed.py` twice unless code changed.
- **(b) Unverified premises (SG-374/375/376):** **build-scope** — `evidence_service.py` and `local_store.py` confirm thumbnail layout; FTS5 `.backup()` query survival (`fts.py`), `FakeProvider` offline guarantee, and split/patch routes stay `PB-1` builder checks.
- **(c) G7/G8 scratch-delete order (SG-376):** **addressed** — G7 now runs gate G8 before G9 deletes `output/SG-376-scratch`.
- **(c) G0 repo-root vs `cwd=backend` (all 3):** **partly** — the preamble mandates `cwd=backend` plus scratch `DATABASE_URL`/`STORAGE_ROOT` before importing `app`, while G0 still requires running every command from the repository root.
- **(c) `/run/dispatch-storagegenie-*` socket (all 3):** **build-scope** — unchanged host preflight check; builder stops if unmounted.
- **(d) Import-time live defaults & `.env` (all 3):** **addressed** — all packets forbid importing `app` (`config.py`, `db.py`) without `cwd=backend` and scratch `DATABASE_URL`/`STORAGE_ROOT` set first.
- **(d) Non-synthetic `--prod-db` & custom volumes (SG-374):** **not (accepted)** — `--prod-db` is untouched; synthetic mode adds an `output/` allow-list plus literal and `st_dev`/`st_ino` deny-lists.
- **(d) `SG_CONSENT` & port `8003` / host checks (SG-375/376):** **addressed** — SG-375 G1 blocks port `8003` on any host and any non-`127.0.0.1`/`localhost` host; `SG_CONSENT=true` is restricted to `SG_PROVIDER_ID=fake` with blank keys.

### (b) New defects and remaining STOPs
- **SG-374 G2 `(e)` + `(e2)` breaks T4 and SG-376 G6 ("exactly one named difference"):** flipping one byte of an evidence photo in B alters both `(e)` (file sha256 vs `evidence.sha256`) and `(e2)` (every file under storage root), yielding two differences unless the builder checks `(e)` inside manifest generation or merges `(e)`/`(e2)` (`opinion`).
- **SG-374 G2 `(e)` `transcript` digest rule:** `store_text_evidence` (`evidence_service.py`) hashes `household_id\x00source_evidence_id\x00item_index\x00text`, and neither `source_evidence_id` nor `item_index` exists on `Evidence`; if `FakeProvider` emits a `transcript`, the manifest must follow `evidence.py`'s `get_evidence_file` rule (existence only in `(e)`, byte equality via `(e2)`).
- **SG-376 G8 `cwd` & G4 refusal check friction:** G8 runs `backend/tests/...` with `"cwd and env as above"`, conflicting with G0 (repo root) vs `cwd=backend` (preamble/G1/G5); in G4, reusing `--restore-dir output/SG-376-scratch/B` for the `--source-db /data/db/storagegenie.db` refusal test would hit the non-existent `--restore-dir` check before the deny-list unless a fresh path is passed or deny-list runs first (`opinion`).
- **SG-375 Tests omit `SG_CONSENT=true`:** SG-375's *Why* authorizes `SG_CONSENT=true` with `SG_PROVIDER_ID=fake`, but its *Tests* paragraph omits it; `reader.py` `ai_status()` skips extraction when `sg_consent` is `False` (`opinion`: builder can set it in `test_drill_seed.py` per *Why*).

### (c) Host safety
- Yes, safe to run without touching live data (`docker-compose.yml` `./data/db` and `storage_data`), provided the builder sets scratch `DATABASE_URL`/`STORAGE_ROOT` and `cwd=backend` before any `import app` (`config.py`/`db.py`), runs only synthetic mode, and limits port `8003` to G0's `/v1/health` probe.
