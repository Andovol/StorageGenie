# SG-376 report — P1 restore drill 3/3: seed, stop, back up, restore, boot, read back

SG-376 | model opencode-go/muse-spark-1.3-contributor effort xhigh (from DISPATCH_MODEL/DISPATCH_EFFORT) | working directory /home/andrei/StorageGenie | remote git@github.com:Andovol/StorageGenie.git | BASE ref origin/automation resolved to e4b0d196f254800f791ffbdc5b2cc64f8f6fa998 | WORK_HEAD e4b0d196f254800f791ffbdc5b2cc64f8f6fa998 (HEAD == BASE before report commit; report commit hash in publish output below).

Elapsed 527 s (first stamp 1796484442 to scratch removal 1796484969; no budget stop — under the 1100 s stop rule). Phases: G0 preflight 1796484442–1796484446 (health 200 start); reads 1796484457–1796484530; G1 alembic 1796484554, server A healthy 200 on 8013 by 1796484695; G2 seed 1796484703 (exit 0), R0 1796484715; G3 SIGTERM 1796484727–1796484728; G4 drill 1796484744–1796484751; G5 boot 1796484770 (200 in ~10 s), R1 1796484870, stop 1796484874; G6 1796484899; G8 run1 1796484912 (15 passed, 8.09 s), run2 1796484923 (15 passed, 8.14 s), ruff 1796484935; end health 1796484938 (200); logs written; scratch removed 1796484969.

## Changes

- No tracked file changed. New: `docs/worklogs/SG-376_G1.log`, `SG-376_G2.log`, `SG-376_G3.log`, `SG-376_G4.log`, `SG-376_G5.log`, `SG-376_G6.log`, `SG-376_gate.log`, `SG-376_report.md` (this file).
- Scratch-only (under `output/SG-376-scratch/`, deleted at G9): `sg376_shim.py` (server starter: stock `app.main:app` + `reader.provider_registry = {"fake": ScriptedProvider(...)}` with the SG-375 payload — the only delta; why is a premise below), `sg376_readback.py` (R0/R1 via httpx, household id redacted to `#HOUSEHOLD` before hashing), `sg376_seen_to_fail.py` (loads the drill via importlib, stdlib only), `seed-A.json`, `R0.json`, `R1.json`, `A/` (db+storage), `B/` (restored copy), `work/`, `A.pid`/`B.pid`, `logs/`. `refusal-probe/` was never created (the probe STOPs before any mkdir).

## Premises (PB-1) — confirmed or falsified, each from code

- CONFIRMED — `POST /v1/households` exists (drill_seed.py G2 seed starts from it and got 201 on the scratch server).
- CONFIRMED — evidence upload `POST /v1/evidence` multipart with `household_id` query (`backend/app/api/v1/evidence.py:44`); 6 uploads, pairwise-distinct bytes.
- CONFIRMED — `POST /v1/assets` with `evidence_ids`; two assets share the first upload's id; join is many-to-many (`backend/app/models/evidence.py:8-14`); G2 manifest shows `asset_evidence=8` for 7 assets / 7 evidence with one evidence linked twice.
- CONFIRMED — classification `POST /v1/plugins/expiry-tracker/assets/{id}/classification` (`backend/app/api/v1/plugins.py:130`) and `PATCH /v1/assets/{id}` → second assertion; G4 manifest `assertions=43` with ≥2 `source_type`/`review_state` values (drill counts; T1 in `test_drill_seed.py` asserts the same shape).
- CONFIRMED — photo-read fact is the import/candidate flow (`POST /v1/imports`, `…/run`, `GET /v1/jobs/{id}/candidates`, `POST /v1/candidates/{id}/decision`); consent gates AI (`reader.py:104-110`); `FakeProvider`/`ScriptedProvider` make no network call (no httpx/`_post`; T1 asserts `OpenCodeGoProvider._post` never fires).
- REFINED (carried from SG-375, load-bearing for this slice) — the stock server's `provider_registry()` hardcodes `FakeProvider(mode="valid")` (`reader.py:94`) whose payload is schema-INVALID by design (`extra="forbid"` + missing `confidence`/`unknowns`, `schemas.py:34,68`; `test_provider_conformance.py`), so `run_ai_extraction` fails twice and the job ends FAILED, and `drill_seed.py` raises instead of faking the fact. Therefore the scratch servers were started through the scratch shim serving the identical `app.main:app` with the SG-375 `ScriptedProvider` payload under id `"fake"` — in-process, zero network, `SG_PROVIDER_ID=fake`, `SG_CONSENT=true`, every key blank, `SG_MODEL_ID=` blank. Without it G2 cannot complete; with it the seed is the SG-375 seed (7 assets, 6 evidence, import leg `AWAITING_REVIEW` → accepted). No app code changed: the shim is a scratch file hitting the same named test seam (`provider_registry`, the single injection point per `reader.py:14`), deleted at G9.

## Gate (G8; ran at G7, before clean-up)

- `(cd backend && python -m pytest -q tests/test_backup_drill.py tests/test_drill_seed.py)` with the scratch environment set, twice: **15 passed, 0 failed** both runs (8.09 s / 8.14 s). Log `docs/worklogs/SG-376_gate.log` holds the failure list (none) and the summary lines only.
- No tracked file changed in this slice, so the full backend suite was not required and did not run (packet G8 condition). The two packet-known failures live in the full suite and were not observed; the two gate files pass fully (12 drill + 3 seed tests).
- `ruff check` on `scripts/backup_restore_drill.py scripts/drill_seed.py tests/test_backup_drill.py tests/test_drill_seed.py`: `All checks passed!` (no changed files to check; run to state it).

## Changed files

- In git: only `docs/worklogs/SG-376_*` (7 logs + this report). No app code, no migration, no test change.

## Contract, UNCLEAR, REMAINING

- Contract version line as received: I received none.
- UNCLEAR: none.
- REMAINING: none — G1–G9 done in order with stamps; no optional goal taken; no STOP triggered.

## Evidence (no household id printed anywhere; names below are the synthetic seed)

- R0 digest `cce1ed0c1ce53b9e9ed2df720015343f923a4a9bd22f030b48a99fd043d379b3` (24144 canonical bytes; listed 6, details 7, FTS 1, files 6). R1 digest identical, byte-equal by `cmp R0.json R1.json` and equal `sha256sum` lines — the comparison proving R1 == R0 is digest equality over the full canonical read-back (list + all details + FTS + all photo bytes), not counts alone.
- A-vs-B manifest (drill S1/S3): `assets=7 assertions=43 asset_evidence=8 evidence=7 storage_files=19`, comparison empty (0 diffs) — proves BEFORE == AFTER on every section.
- Stop/WAL: A `SIGTERM` 4063370 → exit ~2 s, no `SIGKILL`; `/proc/*/fd` scan (not fuser) holders 0; `-wal` 1095952 + `-shm` 32768 remain. B `SIGTERM` 4076502 → exit ~2 s; holders 0. Ports 8013/8014 refused after.
- Refusal: `STOP: source-db /data/db/storagegenie.db resolves to denied path /data/db (/data/db/storagegenie.db)`, exit 1 — proves the guard fires on the deny-list before any open.
- Seen-to-fail: pre 0 diffs; flip byte 10 of one restored photo → 3 diffs, all naming that one file (two `(e)` lines on its evidence row: `actual_sha256`, `status` ok→mismatch; one `(e2)` line on its storage path), no other section; byte restored, post 0 diffs.

## Criteria, one line each

- A1 — Preflight ran exactly (health 200 at 1796484446 and 200 at 1796484938, the only port-8003 touches); phase seconds above.
- A2 — G1–G9 done in order with stamps; only ports 8013/8014 for scratch apps; SIGTERM exits ~2 s each, `/proc` holder scans 0, WAL sizes quoted.
- A3 — Manifest comparison empty with section counts 7/43/8/7/19; R0 = R1 by equal sha256 over byte-equal canonical files (counts 6/7/1/6 quoted); photo flip names only that file in `(e)`+`(e2)`; `/data/db` refusal `STOP`s with exit 1 before any open.
- A4 — Gate counts exact: 15 passed twice, 0 failed; ruff clean; no code change so no full suite; no new failure.
- A5 — No live database/photo path opened, listed, hashed or copied (every command path under `$PWD/output/SG-376-scratch`; the live path appeared only as a drill `--source-db` string in the refusal probe, never `ls`/`open`d); port 8003 touched only by the two health probes; `SG_PROVIDER_ID=fake`, keys blank, no `.env`; no `/tmp` (`TMPDIR` + `--basetemp` under scratch); no container/image touched; scratch removed by exact path (`rm -rf output/SG-376-scratch`, removal shown 1796484969); tree clean except pre-existing `output/` entries.
- A6 — PB-3 vacuity checked: backup ran only after the server stopped (G3 stamps precede G4; holders 0) — a hot backup would have shown a live PID holding A; B proven absent before restore; the comparison covers all 9 manifest keys (counts quoted, not a skipped section); R1 read from :8014/B (distinct port/process), not A; FTS result is 1, not an empty result counted as equal; the refusal `STOP` precedes any open (exit 1, probe dir never created, no `ls` on the live path by me).
- A7 — Verdict line below checks every criterion above: all hold.

Verification: PASS
