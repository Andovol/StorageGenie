# SG-389a — Two hand-made `test_sg369` fixtures refresh `asset_kind`, and a green full gate

`PB-1`–`PB-6` bind (`CODER.md` §14).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs on scratch files.
**Restart: none.**
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.74.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line; if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D58, D62 (*"D62 - ok. You are in L3 mode. Proceed"*), D64; plan `docs/plans/2026-12-06-w-a2-slicing.md`. This slice repairs SG-389's gate before its deploy rider (SG-390). **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

SG-389 moved the catalog's kind reads to the `asset_kind` table. Its full gate ended **2 failed, 855 passed, 2 deselected** (`docs/worklogs/SG-389_report.md` § G4): `backend/tests/test_sg369_effective_kind.py::test_g_tie_breaker_higher_id` (`'unknown' == 'medicine_pharma'`) and `::test_h_retired_slug_still_counts` (`'unknown' == 'pantry_legacy'`). Both insert classification `Assertion` rows directly (the app's routes cannot make those shapes) and never run the writer that keeps `asset_kind` equal to the rule, so the table still says `unknown`. **SG-389's packet should have named these two as expected updates; it did not** (my packet's gap, not yours). The two tests' purpose stays: the writer's rule — ties on equal `created_at` go to the higher `id`; a slug no longer in `CATEGORIES` still counts — must reach every catalog read. They now reach it through the table, as `backend/tests/test_sg389_catalog_reads_table.py:214-219` already does.

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-389a-scratch/pytest output/SG-389a-scratch/db
export TMPDIR="$PWD/output/SG-389a-scratch"
export PATH="$PWD/backend/venv/bin:$PATH"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-389a-scratch/pytest"
export DATABASE_URL="sqlite:///$PWD/output/SG-389a-scratch/db/gate.db"
export STORAGE_ROOT="$PWD/output/SG-389a-scratch/storage"
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-389a-scratch/`; never `/tmp`, for anything.** **Run every command from the repository root.** `output/` itself and `output/dispatch` are never touched.

## G1 — Before

Run `backend/tests/test_sg369_effective_kind.py` and log `docs/worklogs/SG-389a_before.log`. Expected (`UNVERIFIED — SG-389's gate`): exactly `test_g` and `test_h` fail, each on the assertion quoted above. **A different failure set is a STOP**, named with its tests.

## G2 — The fixture repair, nothing else in that file

In `test_g_tie_breaker_higher_id` and `test_h_retired_slug_still_counts` only: after the existing `session.commit()` that stores the hand-made rows and **before** `_assert_agree`, load the asset and run the writer, then commit — exactly the shape of `test_sg389_catalog_reads_table.py:214-219`:

```
from app.models.asset import Asset
from app.services.asset_kind import refresh_asset_kind

refresh_asset_kind(session, session.query(Asset).filter_by(id=aid).one())
session.commit()
```

Add one comment line in each test saying why (`SG-389: the catalog reads asset_kind; hand-made rows bypass the writer, so the test runs it`). **Keep every existing row, timestamp, id and the expected kind** (`medicine_pharma`, `pantry_legacy`) **unchanged** — the tests must still prove the tie goes to the higher id and the retired slug counts. Do not change `_assert_agree`, any other test, or any product file. **If either test still fails after the refresh, that is a STOP** (the writer's rule disagrees with the old catalog rule — a product finding, not yours to fix), named with its assertion.

After: the file passes, logged `docs/worklogs/SG-389a_after.log`. **Can-fail (`PG-EV-01`):** with the repair in place, temporarily change `test_g`'s higher-id row's category to `food_beverages` **without** changing the expected kind, show `test_g` FAILs on the kind assertion, restore, show PASS; log `docs/worklogs/SG-389a_canfail.log`. The temporary edit never reaches a commit. Commit: `SG-389a G2: sg369 hand-made fixtures run refresh_asset_kind`, staging exactly the one test file.

## G3 — The full gate

`cd backend && python -m pytest -q -m "not requires_native_libs"` (the whole suite; **not** `make backend-test`), then the changed file **twice**. Log `docs/worklogs/SG-389a_gate.log`, **failure list and summary lines only**. Expected: **857 passed, 0 failed, 2 deselected** (`UNVERIFIED — derived` from SG-389's 855 + the 2 repaired). Any failure: report it with its assertion, fix nothing outside G2. `ruff check backend/tests/test_sg369_effective_kind.py`.

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; phase seconds from the stamps.
- **A2** — Before log: exactly `test_g` and `test_h` fail, on the quoted assertions.
- **A3** — Only the two named tests changed (`git diff --stat` and the diff quoted): the refresh lines and one comment each; no row, timestamp, id or expected kind changed.
- **A4** — After, can-fail logs; the repaired `test_g` shown able to fail.
- **A5** — Gate exact counts, 0 failed; the file passes twice; lint clean.
- **A6** — No product, config, migration, dependency or other test byte; no live database or stored file touched; no key or `.env`; scratch removed by exact path (`rm -rf output/SG-389a-scratch`), the removal shown.
- **A7** — `PB-3` vacuity: a failure would look like a different before set, a changed expectation, a fix that cannot fail, a red gate. Say which you checked.
- **A8** — `HEAD` equals `origin/automation` after your push, both hashes quoted. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** `backend/tests/test_sg369_effective_kind.py`, only as G2 names; `docs/worklogs/SG-389a*`; `output/SG-389a-scratch/`.
- **Nothing else:** no product, config, schema, migration, dependency or other test byte. No live database, stored file, container, image or host change. No deploy (SG-390 serves it).
- **Stage only by exact paths**, never `git add -A` or `git add .`; `git status --short` clean at the end.
- **Authorised runtimes:** the preflight, `date`, `rg`, pytest, `ruff`, `rm -rf output/SG-389a-scratch` (exactly that path), `git add`/`git commit` by exact path, and the git commands in § Report. No install, no server, no Docker, no browser.

## Hang bounds

Preflight **120 s**; backend suite **900 s**; one test file **300 s**; ordinary commands **120 s**. No interactive command.

## Budget

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish.** **No optional goal.** Expected ≈350 s (`UNVERIFIED — my estimate`: SG-387 364 s for two test fixes and a gate; SG-389's gate 116 s). Runtime against budget in the report (`PG-PR-06`).

## Report

Destination: `docs/worklogs/SG-389a_report.md`, evidence beside it. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`), working directory, remote, BASE ref and resolved commit, and WORK_HEAD; then engine elapsed against ≈350 s and every phase's seconds.

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-389a`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-389a | Report: docs/worklogs/SG-389a_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
