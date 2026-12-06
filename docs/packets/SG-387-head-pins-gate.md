# SG-387 — Two head-pinned tests follow the scripts, and a green full gate (I81)

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs on scratch files.
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** owner, 2026-12-06: *"first update the two head-pin tests (I81) and get a green full gate"*; P2 approved (D49), L3. This slice runs before SG-386, the live migration rider, which needs its green gate.

## Why this exists

SG-385 (rated 93) added the migration `backend/alembic/versions/20261205_sg385_asset_kind.py`. Its full gate ended **847 passed / 2 failed, 2 deselected** (`docs/worklogs/SG-385_report.md`, § G6): two old tests assert the previous head literal `20261102_sg279_candidate_state`, true only while that revision was the newest (`PG-SC-11`). The deploy needs a green gate.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-387-scratch/pytest output/SG-387-scratch/db
export TMPDIR="$PWD/output/SG-387-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-387-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-387-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-387-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-387-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched. Any command or test that imports the app sets `DATABASE_URL` to a SQLite file under `output/SG-387-scratch/db/` and `STORAGE_ROOT` under `output/SG-387-scratch/` first.

## G1 — Find every pin (`PG-SC-11`)

Run and quote, every hit listed:

```
rg -n '20261102_sg279_candidate_state|20261205_sg385_asset_kind|"head"|'"'"'head'"'"'|\[-1\]|latest' backend --glob '!backend/alembic/versions/**'
```

Classify each hit, one line each, as **pin** (true only while its subject is the newest revision) or **not a pin** (for example an upgrade to whatever head is — correct by construction). Expected, my reading, labelled: exactly the two pins in G2. **Any other pin is a STOP**, named, not fixed. Log `docs/worklogs/SG-387_pins.md`.

## G2 — Fix the two pins, nothing else in those files

Before the fix, run the two files and log the failures: `docs/worklogs/SG-387_before.log` (expected: 2 failed, each an assertion on the revision).

1. **`backend/tests/test_sg279_rehearsal.py`** — the test is about the SG-279 migration, but calls `command.upgrade(config, "head")` (about lines 116 and 235) and then asserts the revision equals `NEW_HEAD` (line 21). **Change those two calls to upgrade to `NEW_HEAD`**, so the test keeps proving its own migration whatever is appended later. Keep `OLD_HEAD`, `NEW_HEAD` and every assertion as they are.
2. **`backend/tests/test_backup_drill.py:433`** — asserts the restored manifest's `alembic_version` equals the literal old head. **Compare it with the head computed from the scripts in `BACKEND_DIR`** — in-process `alembic.script.ScriptDirectory`, or `alembic heads` run the way `_sg374_run_alembic_head` (`test_backup_drill.py:189`) runs alembic — **never a new literal**. Assert the computed head is exactly one revision.

After: the two files pass, logged `docs/worklogs/SG-387_after.log`. Prove each fix can fail (`PG-EV-01`): with the fix in place, temporarily change the computed head the drill test compares against to a wrong value (and, separately, the sg279 test's `NEW_HEAD`), show each test FAILs, restore, show PASS; log `docs/worklogs/SG-387_canfail.log`. The temporary edits never reach a commit. Commit: `SG-387 G2: head pins follow the scripts (I81)`, staging exactly the two test files.

## G3 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`, whose image step builds a Docker image — not authorised), then the two changed files **twice**. Log `docs/worklogs/SG-387_gate.log`, **failure list and summary lines only**. Expected: **849 passed, 0 failed, 2 deselected** (`UNVERIFIED — derived` from SG-385's 847 + the 2 fixed). Any failure: report it with its assertion, do not fix anything outside G2. Lint if configured (say which ran).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — G1's grep quoted with every hit classified; no unnamed pin.
- **A3** — Only the named lines changed in the two files (`git diff --stat` and the diff quoted); `test_backup_drill.py` holds no new revision literal.
- **A4** — Before (2 failed), after (pass), can-fail logs; each fix shown able to fail.
- **A5** — Gate exact counts, 0 failed; the two files pass twice.
- **A6** — No product, config, migration, dependency or other test byte; no live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-387-scratch`), the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like an unclassified pin, a new literal, a fix that cannot fail, a red gate. Say which you checked.
- **A8** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or the honest stop or failure reason.

## Scope ceiling

- **Written:** `backend/tests/test_sg279_rehearsal.py` and `backend/tests/test_backup_drill.py`, only as G2 names; `docs/worklogs/SG-387*`; `output/SG-387-scratch/`.
- **Nothing else:** no product, config, schema, migration, dependency or other test byte. No live database, stored file, container, image or host change. No deploy.
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, lint, `alembic` against scratch files only, `rm -rf output/SG-387-scratch` (exactly that path), and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈400 s (`UNVERIFIED — my estimate`: SG-385's suite ≈105 s). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-387_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈400 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-387`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-387 | Report: docs/worklogs/SG-387_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
