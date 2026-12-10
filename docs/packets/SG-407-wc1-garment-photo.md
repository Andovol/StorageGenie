# SG-407 — W-c1: a garment carries its photo and crop (API), and the edit code loses its bare asserts

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.75.1` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Fields: *"Photo — original + crop rectangle — existing evidence storage; crop as numbers, never a new file over the original"*), D72; plan `docs/plans/2026-12-10-w-c-slicing.md` (W-c1); SG-405 audit (I102). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The add screen (W-c2/W-c3) uploads a photo with the existing `POST /v1/evidence` (stores the file only — no job, no provider) and then saves the garment. The garment API must accept that photo and a crop, and give them back. Everything stays behind `sg_wardrobe_enabled` (off).

**Two facts that shape the change (measured 2026-12-10):**
- **Do not pass the photo through `create_asset`'s `evidence_ids`.** With no name, `resolve_display_name` (`backend/app/services/asset_service.py:18-37`) then names the item after the photo's file name (`"deterministic"`). A garment with no name must stay unnamed (the gallery shows part + colour). Instead, the Wardrobe service inserts the link row itself — `asset_evidence.insert()` (`backend/app/models/evidence.py`, as `asset_service.py:80-84` does) — in the **same** transaction, before the one commit.
- **Which photo is the garment's** is a fact, like the colours: accepted assertion `plugin:wardrobe/photo` = the evidence id. The crop is `plugin:wardrobe/crop` = `{"x": …, "y": …, "w": …, "h": …}`, fractions of the original image: each a number, `0 ≤ x`, `0 ≤ y`, `0 < w`, `0 < h`, `x + w ≤ 1`, `y + h ≤ 1` (judgement, easy to change). Both read in the existing **one batched** assertion read (`_batched_wardrobe_values`): add the two paths to `WARDROBE_FIELDS`.

**I102 (SG-405 audit):** `_write_patch_facts` in `backend/app/services/wardrobe.py` uses three bare `assert` statements for type narrowing; Python drops them under `-O`. Replace each with an `if` that keeps the same behaviour.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-407-scratch/pytest output/SG-407-scratch/db
export TMPDIR="$PWD/output/SG-407-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-407-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-407-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-407-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-407-scratch/`; never `/tmp`, for anything.** **Working directory:** git, `rg` and `ruff` from the repository root; **every pytest command from `backend/`** (`cd backend && python -m pytest …`) — the one exception to "from the root" — with the scratch variables above exported as absolute paths. `output/` itself and `output/dispatch` are never touched. Tests reuse the `get_db` override and flag helper of `backend/tests/test_sg405_wardrobe_patch.py`; photos are made through `POST /v1/evidence?household_id=<h>` with a few bytes of a small PNG (multipart, see how existing evidence tests do it: `rg -n "/v1/evidence\"" backend/tests | head`). **Run every pytest command with your tool's timeout set to this packet's hang bound.**

## G1 — Read (no product change)

Write `docs/worklogs/SG-407_notes.md`, short: (1) the `asset_evidence` table's columns and whether a duplicate `(asset_id, evidence_id)` row is refused; (2) the `Evidence` model's `household_id` (`backend/app/models/evidence.py`); (3) how an existing test uploads evidence (file and line); (4) any SG-403/SG-405 test that asserts an exact response key set or an exact `WARDROBE_FIELDS` value (**expected: none**, `UNVERIFIED`) — each one found is an expected update that only adds `photo`, named in notes and report.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg407_garment_photo.py`, `get_db` override, switch on unless the test says off. Two households.

- **C1** `POST /v1/wardrobe/garments` with `evidence_id` (this household's) and `crop {"x":0.1,"y":0.2,"w":0.5,"h":0.6}`, no `display_name` → 201; response `photo == {"evidence_id": <id>, "crop": {…same…}}`; `sources` has `photo` and `crop` = `user`; **`display_name` is null** (not the file name); one `asset_evidence` row links them; the stored file and its `evidence` row unchanged (size and hash equal before and after).
- **C2** create with `evidence_id` and no crop → `photo == {"evidence_id": <id>, "crop": null}`; create with neither → `photo` null (W-b behaviour kept).
- **C3** validation → 422, **nothing written** (asset, assertion and `asset_evidence` counts unchanged): the other household's evidence id; an unknown evidence id; an evidence row whose `media_type` does not start with `image/` (upload a minimal PDF — bytes starting `%PDF-`, content type `application/pdf`; the upload refuses plain text, `_detect_media_type` in `backend/app/services/evidence_service.py`, SG407-B); **I104 boundary:** household B uploads the exact bytes household A uploaded first — `POST /v1/evidence` hands B household A's row today (`backend/app/api/v1/evidence.py:76-78`, global `sha256` reuse; a known pre-existing bug, **not yours to fix**) — and B's garment create with that id → 422; `crop` without `evidence_id`; crop `x=-0.1`; `w=0`; `x=0.6,w=0.5`; `y=0.5,h=0.6`; a missing key; a string value; an extra key.
- **C4** `PATCH`: a new `evidence_id` → `photo.evidence_id` changes, a second link row exists, the old link row is kept, the crop is **cleared** unless the same body sends one; `{"crop": {...}}` alone on a garment with a photo → crop changes, photo kept; `{"crop": null}` → crop cleared; `{"crop": {...}}` on a garment with no photo → 422; `{"evidence_id": null}` → 422 (a garment keeps a photo once it has one); each successful edit moves `version` by exactly one.
- **C5** `GET /v1/wardrobe/garments?household_id=<h>` returns `photo` for every garment (with, without, cropped) and `GET /…/{id}` the same; **the list makes one assertion query for all garments** — prove it with an SQLAlchemy `before_cursor_execute` counter on the test engine: assertion `SELECT`s for a list of 3 garments = for a list of 1.
- **C6** I102: `rg -n '^\s*assert ' backend/app/services/wardrobe.py` prints nothing (a test may run it as a file read: no line of the module, stripped, starts with `assert `); P2–P4 of SG-405 still pass.
- **C7** switch off: create with a photo → 404, nothing written.

Run before the change; log `docs/worklogs/SG-407_fail.log` (failure list and summary only). C1–C6 FAIL on an assertion (C2's second half and C7 may pass before — say which); an import error is not a FAIL.

## G3 — The change

- `backend/app/services/wardrobe.py`: `FIELD_PHOTO = "plugin:wardrobe/photo"`, `FIELD_CROP = "plugin:wardrobe/crop"`, both in `WARDROBE_FIELDS`; crop validation (the rules in § Why; `bool` is not a number); evidence check (exists, same household, `media_type` starts with `image/`) — all **before any write**; create and patch write the link row with `asset_evidence.insert()` (skip if that pair already exists) and the facts through `upsert_assertion` / the existing clear helper, inside the one transaction; `_garment_to_dict` adds `photo` (`null` with no photo fact) and the two `sources` keys; the three `assert`s become `if` narrowing.
- `backend/app/api/v1/wardrobe.py`: `evidence_id` and `crop` on the create and patch models (crop a small model or a dict — your call, say which; a validation error must still be 422 with nothing written).
- **Do not change:** `asset_service.py`, `resolve_display_name`, the evidence routes, `evidence.py` models, `asset_kind.py`, `upsert_assertion`, `assets.py`, any migration, the frontend, `config.py`.

Commits `SG-407 G2: …`, `SG-407 G3: …`. G2 tests PASS twice; log `docs/worklogs/SG-407_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"`, log `docs/worklogs/SG-407_gate.log` — **the failure list and the final summary line only**. Expected **930 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-405's gate, 930`). `ruff check` on every changed product file and the new test. **A gate failure outside the tests named in G1 (4) is not fixed** (its file is outside the ceiling): `Verification: STOPPED — gate = <test id>`, with its failure quoted.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1 notes, four answers, any expected update named by file and test.
- **A3** — FAIL log: C1–C6 fail before G3, each failure's kind named; the before-state of C2's second half and C7 named.
- **A4** — `git diff -U0 backend/app` quoted: only `services/wardrobe.py` and `api/v1/wardrobe.py`.
- **A5** — PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — No live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-407-scratch`) after the gate, the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a garment named after its photo file, another household's photo accepted, a crop outside the image accepted, a crop without a photo, a partial write on a 422, the original file changed, the old link row deleted, a crop surviving a photo change, a per-garment query, a bare `assert` left, a route answering with the switch off. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A8** — The G0 `git rev-parse HEAD origin/automation` pair quoted in the report (a report cannot hold its own commit's hash; the receipt note carries the Work-HEAD). The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/app/services/wardrobe.py`, `backend/app/api/v1/wardrobe.py`; `backend/tests/test_sg407_garment_photo.py`; the test files named in G1 (4), for the new key only; `docs/worklogs/SG-407*`; `output/SG-407-scratch/`.
- **Nothing else:** no other product, prompt, schema migration, dependency or frontend byte; no `.env` or compose change (the switch stays off everywhere but tests). No live database, stored file, container, image or host change. No deploy (a rider serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-407-scratch` (exactly that path), `git add`/`git commit` by exact path, `git diff`, `git status`, `git log`, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈600 s engine (`UNVERIFIED — my estimate`: SG-405 took 565 s for four files and 11 tests; this is two files and ~7 tests with evidence uploads).

## Report

Destination: `docs/worklogs/SG-407_report.md`, evidence beside it, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈600 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-407`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-407 | Report: docs/worklogs/SG-407_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
