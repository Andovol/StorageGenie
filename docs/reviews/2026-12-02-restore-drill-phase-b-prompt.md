# Second opinion Phase B (critique) — the P1 restore-drill packets SG-374, SG-375, SG-376

You are an independent reviewer. You cannot run anything; every file you may use is inlined below. Phase A (yours, blind) is `docs/worklogs/P1-A_gemini_report.md`.

**The Architect's picks, verbatim:** Q1 **S1** — extend the existing drill with a synthetic mode, the seeder in its own module (Phase A's missed option). Q2 **W1** — stop the scratch app (SIGTERM, wait, prove no holder) and then **boot the app on the restored copy and read it back** (Phase A's missed option). Q3 **R3** — allow-list (everything under one scratch root inside `output/`) plus deny-list (`/data/db`, `/data/storage`, `<repo>/data`, `<repo>/backend/data`, `/var/lib/docker/volumes`, device/inode equality). Q4 — the full manifest (assets, assertions, links, evidence rows, disk bytes = `evidence.sha256`, `alembic_version`, tables **and** views, one FTS probe), WAL/mtime/DB-file hash excluded as noise; plus API read-back parity on the restored app. Q5 **M1** — seed through the API (`TestClient` in tests, HTTP in the run). **Three builder slices**, the packets below. Builder: Muse 1.3 at xhigh (synthetic data only; no secret, `.env` or live data is read — so not a sensitive slice under the project's model policy).

Read `AGENTS.md` (top section and the model-policy row), then the three packets `docs/packets/SG-374-p1-drill-guard-manifest.md`, `docs/packets/SG-375-p1-drill-seeder.md`, `docs/packets/SG-376-p1-drill-end-to-end.md`, then the code they name as far as you need: `backend/scripts/backup_restore_drill.py`, `backend/tests/test_backup_drill.py`, `backend/app/models/evidence.py`, `backend/app/models/assertion.py`, `backend/app/models/asset.py`, `backend/app/config.py`, `backend/app/api/v1/evidence.py`, `docs/packets/SG-345-mock-shelf-trial.md`.

Answer, per packet where it applies:

- (a) **The strongest case against the picks**, with evidence (`file:line` or a quote); without evidence, label it `opinion`.
- (b) **Every load-bearing premise you could not check in the provided files**, challenged.
- (c) **Walk each packet as the builder would and name every STOP it would hit** — goal against scope ceiling, a goal needing a file the ceiling forbids, where proofs and scratch live, the 1100 s stop rule against the work asked, the receipt.
- (d) **Anything that could touch live data** despite the constraints — a default path, an environment variable not blanked, a port.
- (e) The observation that would settle any disagreement.

Under 90 lines, findings first, each with a packet ID. List any file you wanted but was not provided.
