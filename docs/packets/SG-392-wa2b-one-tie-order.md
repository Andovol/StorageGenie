# SG-392 — W-a2b: one tie order on every newest-assertion picker

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test and command runs on scratch files.
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D58, D62 (*"D62 - ok. You are in L3 mode. Proceed"*), D64 (*"D64 - ok"*); plan `docs/plans/2026-12-06-w-a2-slicing.md` (P3). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The catalog's kind rule breaks a tie on equal `created_at` by the higher `id` (`backend/app/services/effective_kind.py`, `_assertion_sort_key` and `kind_and_winner`: `created_at DESC, id DESC`). Every other "newest assertion wins" picker orders by `created_at DESC` alone, so two rows sharing a `created_at` resolve in an unspecified order, and analytics, chat, planning, the expiry tracker and the expiry engine can disagree with the catalog on the same item. This slice gives every such picker the same total order. The goal is **agreement with the catalog**, not "true recency": with random UUIDs, `id DESC` is an arbitrary but fixed tiebreak, and the same one everywhere. **Nothing else changes:** each picker keeps its filters (proposed rows still count where they count today; P2 of the plan).

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-392-scratch/pytest output/SG-392-scratch/db
export TMPDIR="$PWD/output/SG-392-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-392-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-392-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-392-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-392-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched. Tests use the `get_db` override pattern (`backend/tests/test_sg385_asset_kind.py:83-94`). **Run every pytest command with your tool's timeout set to this packet's hang bound, never the tool's default** (SG-390 lost 240 s to two killed gate runs).

## G1 — Enumerate the pickers (no product change)

**The set is yours to enumerate; my list is an expectation.** Criterion: every `order_by` over an `Assertion` model (any alias, e.g. `_Assertion`) in `backend/app` whose first key is `created_at` descending and that has **no** `id` descending second key. Run and quote:

```
rg -n -U 'order_by\(\s*_?Assertion\.created_at\.desc\(\)\s*\)' backend/app --glob '!**/__pycache__/**'
rg -n 'created_at\.desc\(\)' backend/app --glob '!**/__pycache__/**'
rg -n 'desc\([^)]*created_at|sorted\(|max\(|min\(|relationship\([^)]*order_by' backend/app --glob '!**/__pycache__/**'
```

The third search catches other spellings (a `desc(...)` call, a Python `sorted`/`max`/`min` over assertion rows, a relationship's `order_by`); classify only its hits that pick among `Assertion` rows by time, and say how many hits you set aside as unrelated. Classify every hit of the second search in `docs/worklogs/SG-392_pickers.md`, one line each: **picker** (the first row, or the first row per group, is taken as "the newest") → changes in G3; or **not a picker** (with the reason, e.g. already has `id.desc()`, not an `Assertion`). Expected (`UNVERIFIED — my grep on 0c3f0743`, 16 pickers in 8 files): `plugins/expiry_tracker.py:358,501,678`; `services/expiry_engine.py:91,114,127,225`; `services/analytics/service.py:110,197`; `services/chat/service.py:113,208`; `services/planning/service.py:99,131`; `services/opened_countdown.py:57`; `services/asset_service.py:221`; `api/v1/assets.py:367`. Report the difference either way. **A picker whose rule is not "newest wins" (for example it takes the oldest) is a STOP before G3**, named with its file:line.

**Tests that may now move (name them, do not guess):** run `rg -n 'created_at=' backend/tests` and list each test that gives two `Assertion` rows of the same `asset_id` and `field_path` the **same** `created_at` and then reads through a G1 picker. An old test of that shape that fails after G3 is `expected` **only if** its expectation was the lower-`id` row; you then change only that expectation, with one comment line (`SG-392: ties go to the higher id`), and report it. Any other old-test failure is a defect of this slice: fix the product change, never the test.

## G2 — Tests first (FAIL)

Add `backend/tests/test_sg392_tie_order.py`. For **each file** holding a picker, at least one test that hand-makes two rows of the same item and field with **equal `created_at`** and different ids (`00000000-…-0001` lower, `ffffffff-…-ffff` higher, as `test_sg369_effective_kind.py:183-214` does; reason named inline: the routes cannot make equal timestamps) and reads the value **through that file's public or module-level function or route**, asserting the **higher id's** value wins. **Run each case in both insertion orders** (parametrise: higher id first, then lower id first); the higher id must win in both. The **lower-id-first** order is the one expected to FAIL before the change (`UNVERIFIED`: SQLite tends to return tied rows in insertion order, so the old code picks the first-inserted, lower id); the higher-id-first case may pass before the change by insertion order alone, which is why both orders run. Where one function serves several pickers, one test may cover them — say which lines each test reaches.

Run before the change; log `docs/worklogs/SG-392_fail.log`. Each test FAILs on an assertion (an import error is not a FAIL). **A test that passes before the change** — SQLite happened to return the higher id first — is reported by name with a one-line reason, not hidden; strengthen it (e.g. insert order) until it fails, or say why it cannot.

## G3 — The change

At every G1 picker, add `<same Assertion alias>.id.desc()` as the second key: `.order_by(Assertion.created_at.desc(), Assertion.id.desc())`. Nothing else in those lines or functions. **Do not change:** any filter (`review_state`, `field_path`), `effective_kind.py`, `asset_kind.py`, any API response shape, the frontend, any migration. One commit per goal: `SG-392 G2: …`, `SG-392 G3: …`; G1's and G4's logs go in the report commit. Then G2's tests PASS, twice; log `docs/worklogs/SG-392_pass.log`.

## G4 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`), log `docs/worklogs/SG-392_gate.log` — **failure list and summary lines only**. Expected **857 passed + the new tests, 0 failed, 2 deselected** (`UNVERIFIED — SG-390's gate`). `ruff check` on every changed product file and the new test (the full-tree 18 pre-existing errors are known).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1's two searches quoted, every hit classified; difference from my 16 named; the old-test shape search quoted with its list (or *none*).
- **A3** — FAIL log: every new test's lower-id-first case fails on an assertion before the change (the higher-id-first case may pass); any pre-change pass of a lower-id-first case named with its reason.
- **A4** — `git diff` of `backend/app` shows only `id.desc()` added at the G1 pickers — one per picker, nothing else (`git diff --stat` and `git diff -U0 backend/app` quoted).
- **A5** — PASS twice; gate exact counts, 0 failed; lint clean.
- **A6** — No live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-392-scratch`), the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like an unclassified hit, a tie test passing on insertion order, a changed filter, a red gate, an old test's expectation changed outside the named shape. Say which you checked.
- **A8** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** the G1 picker lines in the files G1 lists under `backend/app` (one `id.desc()` each); `backend/tests/test_sg392_tie_order.py`; an old test's expectation **only** in the G1 shape; `docs/worklogs/SG-392*`; `output/SG-392-scratch/`.
- **Nothing else:** no other product, config, schema, migration, dependency or frontend byte. No live database, stored file, container, image or host change. No deploy (SG-393 serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-392-scratch` (exactly that path), `git add`/`git commit` by exact path, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈750 s (`UNVERIFIED — my estimate`: SG-389 506 s for two files and eight tests; this is 16 one-line edits in 8 files and about eight tests; gate ≈120 s). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-392_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈750 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-392`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-392 | Report: docs/worklogs/SG-392_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
