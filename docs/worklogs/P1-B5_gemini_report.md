ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=33 exit=0 commit=bfc56f24aff6e0fefb629297cc8180491cfc82d8 excluded=2564 inlined=24 inline_bytes=149453 inline_dropped=39 denied=0
### (a) Two defects from P1-B4 §(b)
- **Consent in tests:** **Addressed** — all three preambles now prescribe `monkeypatch.setattr(settings, …)` for `sg_consent`, `sg_provider_id`, and the API keys (or a subprocess with env vars), avoiding cross-test leakage into `reader.py`'s `ai_status()` during full-suite runs.
- **Transcript rule in SG-375 G2:** **Addressed** — SG-375 G2 now aligns with SG-374 G2(e), checking byte-hash equality for photos and existence-only in (e) for `transcript` rows (`_ARTIFACT_DIGEST_SOURCE_KINDS` in `evidence.py`), leaving stored file bytes to (e2).

### (b) New defects and remaining STOPs
- **SG-374 T1 deny-list test seam:** G1 specifies an explicit `allowed_parent` Python argument for `tmp_path` tests, while T1 also requires testing simulated `tmp_path` stand-ins for every deny-list path; the guard function will likewise need a non-CLI `deny_roots` parameter.
- **`SessionLocal` bypass if routes/jobs skip `Depends(get_db)`:** `db.py` binds `engine` and `SessionLocal` at import time; `app.dependency_overrides[get_db]` only overrides FastAPI `Depends(get_db)`, so any helper or background task calling `SessionLocal()` directly would still hit defaults if `app.db` was imported earlier in pytest (`jobs.py`/`candidates.py` uninlined; preamble marks this a STOP).
- **Uninlined routes & host/budget STOPs:** `assets.py`, `plugins.py`, `candidates.py`, `jobs.py`, `local_store.py`, and `fake.py` remain uninlined until `PB-1` (shared-photo API link, zero-network `FakeProvider`, dynamic `settings.storage_root`); an unmounted `/run/dispatch-storagegenie-*` socket in G0 or hitting SG-376 G8's `900 s` full-suite fallback inside the `1100 s` stop rule would still STOP (`opinion`).

### (c) Host safety
Yes — safe to run against this host without touching live data (`docker-compose.yml` `./data/db` and `storage_data`), provided `cwd=backend` with scratch `DATABASE_URL`/`STORAGE_ROOT` and `SG_PROVIDER_ID=fake` with blank keys is set before any `import app` (and tests override `get_db` plus `settings`), and port `8003` is touched only by G0's `/v1/health` probe.
