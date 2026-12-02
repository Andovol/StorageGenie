ask_model model=gemini/gemini-4-hydrogen-high requested=gemini/gemini-4-hydrogen-high variant=default elapsed=30 exit=0 commit=841d89a534a2642e0dcc91c29befcf8c67ecddc9 excluded=2564 inlined=26 inline_bytes=149936 inline_dropped=36 denied=0
### (a) Four defects from P1-B2 §(b)
- **SG-374 G2 (e)+(e2) vs T4/SG-376 G6:** **addressed** — SG-374 T4 and SG-376 G6 now allow both `(e)` and `(e2)` differences naming that one changed file.
- **SG-374 G2 (e) transcript digest rule:** **addressed** — SG-374 G2(e) exempts `_ARTIFACT_DIGEST_SOURCE_KINDS` (`transcript`) with an existence-only check, matching `backend/app/api/v1/evidence.py` (`get_evidence_file`), while `(e2)` checks bytes.
- **SG-376 G8 cwd & G4 refusal friction:** **partly** — G4 now uses fresh `--restore-dir output/SG-376-scratch/refusal-probe` with deny-list-first (SG-374 G1), and G0 runs `pytest` via `(cd backend && …)`, but G8 still names `backend/tests/...` paths.
- **SG-375 Tests omit SG_CONSENT=true:** **addressed** — SG-375 Tests now specifies `SG_CONSENT=true` with `SG_PROVIDER_ID=fake` and blank keys.

### (b) New defects and remaining STOPs
- **SG-376 G8 pytest paths vs G0 `cwd=backend`:** G0 requires running `pytest` inside `(cd backend && …)`, while G8 still specifies `backend/tests/test_backup_drill.py` and `backend/tests/test_drill_seed.py` ("cwd and env as above"), which fail from `cwd=backend` unless given as `tests/...`.
- **Import-time binding trap in all 3 preambles:** `backend/app/config.py` (`settings = Settings()`) and `backend/app/db.py` (`engine = create_engine(...)`) bind at first `import app`; a pytest `conftest` *fixture* runs too late, and in a full-suite run (`SG-375` G3) an earlier test already imported `app.db`, so `test_drill_seed.py` cannot rebind `engine` to `tmp_path` via `os.environ` alone without a `get_db` override or subprocess (`opinion`).
- **Unverified routes & host preflight STOPs:** `assets.py`/`plugins.py`/`candidates.py`/`jobs.py`/`fake.py` remain unverified until builder `PB-1` checks; an unmounted `/run/dispatch-storagegenie-*` socket in G0 or a full-suite run breaching the 1100 s budget (`900 s` suite hang bound) would also STOP.

### (c) Host safety
Yes — safe to run without touching live data (`docker-compose.yml` `./data/db` and `storage_data`), provided only synthetic mode runs, `cwd=backend` plus scratch `DATABASE_URL`/`STORAGE_ROOT` are exported before invoking `pytest`/any `import app`, and port `8003` is touched only by G0's `/v1/health` probe.
