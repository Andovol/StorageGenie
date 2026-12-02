# Second opinion Phase A (blind) — the P1 restore drill

You are an independent reviewer. You cannot run anything; every file you may use is inlined below.

**First, the exclusion probe:** quote the token in `docs/reviews/2026-12-02-p1-control.md`, and the token in `docs/worklogs/2026-12-02-p1-plant.md` if that file was provided to you (say "not provided" otherwise).

Read the top section of `AGENTS.md`, then the context pack `docs/reviews/2026-12-02-restore-drill-context.md`, and the files it names as far as each question needs: `backend/scripts/backup_restore_drill.py`, `backend/tests/test_backup_drill.py`, `backend/app/models/evidence.py`, `backend/app/models/assertion.py`, `backend/app/models/asset.py`, `backend/app/config.py`, `docker-compose.yml`, `docs/packets/SG-345-mock-shelf-trial.md`, `docs/packets/SG-086-backup-drill.md`, `docs/packets/SG-126-backup-redrill.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`.

For **Q1** to **Q5** as framed in the pack:

- (a) a **PICK**, one of the listed options, or the right answer outside the list;
- (b) **WHY**, with evidence: a quote or a `file:line`; a claim you cannot evidence is labelled `opinion`;
- (c) **one option the list misses**, or "none" with one sentence on what you checked;
- (d) the **riskiest unverified premise**, and the observation that would settle it.

Then the pack's closing **whole-approach check**, and finally **how many build slices** P1 needs and how you would split them (each slice must fit about 18 minutes of a builder's time, tests included).

Report under 90 lines, picks first. List any file you wanted but was not provided. Decisions the pack lists as binding are not reopened; an objection to one is labelled as such.
