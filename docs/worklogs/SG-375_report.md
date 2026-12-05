# SG-375 report — P1 restore drill 2/3: synthetic seeder through the app's own API

SG-375 | model opencode-go/muse-spark-1.3-contributor effort xhigh (from DISPATCH_MODEL/DISPATCH_EFFORT) | working directory /home/andrei/StorageGenie | remote git@github.com:Andovol/StorageGenie.git | BASE ref origin/automation resolved to 6b73ecd8e65058fd4093670f3886b067a4c43916b | WORK_HEAD 6b73ecd8e65058fd4093670f3886b067a4c43916b (HEAD == BASE before report commit; report commit hash in publish output below).

Elapsed 777 s (1796483540 first stamp to 1796484317 scratch removed; no budget stop — under the 1100 s stop rule). Phases: G0 preflight 1796483540-1796483541 (health 200 start); investigation 1796483652-1796483797 (routes, fake provider, dedup, classification); T-FAIL 1796483766 (3 failed, FileNotFoundError drill_seed.py); seeder implement; T-pass iterations 1796483816 (2 pass, T2 TestClient-override bug), 1796483829 (2 pass, T2 positional-normalisation ordering flaw), structural-normaliser refactor, 1796483875 (3 pass), flaky-ordering analysis 1796483956-1796483986; PASS twice 1796484168-1796484181 (run 1: 3 passed 5.44 s; run 2: 3 passed 5.78 s); gate-1 1796484005-1796484108 (102.82 s, 838 passed); ruff 1796484121 (1 C901, fixed by splitting helpers); ruff clean + tests 1796484148-1796484162; gate-2 1796484184-1796484288 (99.46 s, 838 passed); gate/ruff logs 1796484308; end health 1796484308 (200); live-untouched + imports check 1796484313; scratch removed 1796484317.

## Changes

- New `backend/scripts/drill_seed.py` (G1): `seed(target, seed=375)` (`:326`) seeds through HTTP only — `TestClient` used directly, a base-URL string validated by `validate_base_url` (`:75`) then served by `_connect` (`:100`, the one real-connection seam). `_seed_with` (`:132`): `POST /v1/households` (own household first); 6 deterministic PNGs via `png_bytes` (`:105`, Pillow, `rng(seed)` base colour + contrasting block + index marker — structurally distinct for dhash) uploaded via `POST /v1/evidence`; `POST /v1/assets` × 6 with `evidence_ids` (two assets share the first upload's id); `POST /v1/plugins/expiry-tracker/assets/{id}/classification` (`food_beverages`, user/accepted); `PATCH /v1/assets/{id}` condition `new`→`worn` (second assertion); `POST /v1/imports` + `POST /v1/imports/{id}/run` + `GET /v1/jobs/{id}/candidates` + `GET /v1/candidates/{id}` (dedup_matches must be empty, else loud `RuntimeError`) + `POST /v1/candidates/{id}/decision` accept (extraction fact + transcript evidence); `POST /v1/assets/{id}/gone` (`used_up`). A run that does not reach `AWAITING_REVIEW` raises naming state+errors (`:~220`) instead of faking the fact. Uploads asserted pairwise-distinct (`:~150`). `main` (`:342`) offers `--base-url/--seed` CLI.
- New `backend/tests/test_drill_seed.py`: T1 (`:148`) seeds via `TestClient` on an alembic-head scratch pair and asserts every G2 count on SG-374's `build_semantic_manifest`; T2 (`:416`) seeds two fresh pairs with the same seed and asserts `_normalise_manifest` (`:309`) equality plus raw inequality; T3 (`:484`) asserts six refused targets raise `ValueError: refused` with `_connect` patched to a must-not-connect stub and zero connections. Fixture `drill_pair` (`:93`) follows `test_asset_facets.py:~37-54` (scratch engine + `dependency_overrides[get_db]` + `monkeypatch.setattr(settings, …)` for storage_root, sg_consent, sg_provider_id, blank keys, prompt category); alembic via subprocess with scratch `DATABASE_URL`/`STORAGE_ROOT` (`:71`).

## Premises (PB-1): confirmed or falsified, with the comparison

- CONFIRMED — evidence upload `POST /v1/evidence`, multipart, `household_id` query: `backend/app/api/v1/evidence.py:44`.
- CONFIRMED — asset create `POST /v1/assets` with `evidence_ids`: `backend/app/api/v1/assets.py:81`; links written by bulk insert with no per-evidence uniqueness: `backend/app/services/asset_service.py:78-83`.
- CONFIRMED — one evidence may link to two assets through the API: `asset_evidence` is many-to-many (`backend/app/models/evidence.py:8-14`), and `POST /v1/assets/{id}/evidence` attaches an existing evidence to another asset (`backend/app/api/v1/assets.py:778`). The shared photo arises by creating two assets with the same `evidence_ids` entry — one `Evidence` row, two `asset_evidence` links (T1 asserts exactly this shape).
- CONFIRMED — classification `POST /v1/assets/{id}/classification`: `backend/app/api/v1/plugins.py:130`; payload `{"category": "food_beverages"}`; writes user/accepted assertion.
- CONFIRMED — an edit records a second assertion: `PATCH /v1/assets/{id}` → `update_asset` → `upsert_assertion` (`backend/app/services/asset_service.py:109-135`).
- CONFIRMED — photo-read route is the import/candidate flow: `POST /v1/imports`, `POST /v1/imports/{id}/run`, `GET /v1/jobs/{id}/candidates`, `POST /v1/candidates/{id}/decision` (`backend/app/api/v1/jobs.py`, `backend/app/api/v1/candidates.py`); AI gated by consent (`backend/app/services/providers/reader.py:104-110`).
- CONFIRMED — the fake provider makes no network call: `FakeProvider._behave` and `ScriptedProvider.extract_items` return static `ProviderResult` in-process (`backend/app/services/providers/fake.py:35-58,102-116`) — no httpx, no `_post`, no SDK. Test proof: `OpenCodeGoProvider._post` patched to raise + `network == []` asserted (T1).
- REFINED (falsified as stated) — the default `FakeProvider(mode="valid")` payload is schema-INVALID by design (see `test_provider_conformance.py`), so a zero-network extraction fact needs the schema-valid `ScriptedProvider` served under provider id `"fake"` through the named `provider_registry` seam — same double family, same id, still no network. `SG_CONSENT=true` held only with `SG_PROVIDER_ID=fake` and blank keys/model. Against a server whose registry holds the default fake, the run ends `FAILED` and the seeder raises naming the state.

## Gate (G3)

- `cd backend && python -m pytest -q -m "not requires_native_libs"`: **838 passed, 2 deselected, 0 failed** (99.46 s, final run on final files; first run 102.82 s identical). Log `docs/worklogs/SG-375_gate.log` holds the failure list (none) and the summary.
- Packet-known failures: absent — `test_facets_empty_household_is_empty_maps_not_error` and `test_sg136_assertion_batch_is_byte_identical` both PASS (SG-372 has landed). No new failure.
- `ruff check` on both changed files: clean (`docs/worklogs/SG-375_ruff.log`); one C901 on the first normaliser draft fixed by splitting into `_generated_sets`/`_ev_slot`/`_norm_path`/`_norm_digest`/`_asset_slots`/`_norm_evs_refs`/`_norm_assertions`.
- T-FAIL (`docs/worklogs/SG-375_fail.log`): 3 failed with `FileNotFoundError: drill_seed.py` — genuine FAIL before implementation. T-PASS (`docs/worklogs/SG-375_pass.log`): two consecutive `3 passed` runs (5.44 s, 5.78 s).

## Changed files

- New: `backend/scripts/drill_seed.py`, `backend/tests/test_drill_seed.py`.
- Logs: `docs/worklogs/SG-375_fail.log`, `SG-375_pass.log`, `SG-375_gate.log`, `SG-375_ruff.log`, `SG-375_report.md`.
- No app code changed; no migration; no live database/photo opened (only `output/SG-375-scratch/` guard paths + pytest `tmp_path`; `/data` never referenced — verified by construction and by `find /data -newer` showing nothing); no provider (keys blank, `sg_model_id` blank, `SG_PROVIDER_ID=fake`); no `/tmp` (`TMPDIR`+`--basetemp` under scratch); tree clean except `output/` (`SG-324-scratch`, `dispatch` pre-exist, untouched); scratch removed before this report (1796484317).

## Contract, UNCLEAR, REMAINING

- Contract version line as received: I received none.
- UNCLEAR: none.
- REMAINING: none — no stop triggered; no optional goal taken.

## Criteria, one line each

- A1 — Preflight ran exactly (health 200 at 1796483541 and 200 at 1796484308, the only port-8003 touches); phase seconds from stamps above.
- A2 — G1–G2 done (`backend/scripts/drill_seed.py:75-356`); every route named in Changes; shared-photo mechanism named in Premises.
- A3 — T1–T3 FAIL (3 failed, `SG-375_fail.log`) then PASS twice (`3 passed` + `3 passed`, `SG-375_pass.log`).
- A4 — Gate counts exact: 838 passed, 2 deselected, 0 failed; no new failure (packet-known two pass post-SG-372).
- A5 — Only the two new source files plus `docs/worklogs/SG-375*`; no live database/photo, no provider, no `/tmp`; tree clean except pre-existing `output/` entries; scratch removed before the report.
- A6 — PB-3 vacuity checked: seeder imports only stdlib+httpx+PIL (no `app`/SQL — `grep ^import/^from` shows no `app.db`/session path); shared photo is one upload id in two asset creates with uploads asserted distinct (not a same-bytes re-upload); T1 asserts every manifest section non-empty (≥6 assets, ≥2 source_types/review_states, shared link, all file checks `ok` incl. transcript); T3 proves a port-8003-accepting seeder would fail (refusal + zero connections).
- A7 — Verdict line below checks every criterion above: all hold.

Verification: PASS
