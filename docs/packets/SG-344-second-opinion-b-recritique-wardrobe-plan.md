# SG-344 — Second opinion Phase B re-run (critique): the REVISED phased plan for Wardrobe (stage E)

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice is READ-ONLY by construction** (the dispatch command carries `agent=plan`): it cannot write, commit or push. If any step seems to require a write, that is a STOP (`PB-2`).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one. This lane's snapshot has no `.git`: state `unknown` once and carry on.
**DATABASE: none.**
**Restart: none.**

## Why this exists

Phase A (`docs/worklogs/SG-342_report.md`) and a first critique (`docs/worklogs/SG-343_report.md`) are done, both committed unedited. The Architect accepted the first critique's objections and rewrote the plan, including the final text of D48 and D49. A material change after a critique re-runs it (`SECOND_OPINION.md`, D646). **Attack the revised `docs/plans/2026-11-27-wardrobe-phased-plan.md`**, and say for each SG-343 objection whether the revision answers it.

## G1 — Read

`AGENTS.md`'s top section, `docs/reviews/2026-11-27-wardrobe-plan-context.md`, `docs/worklogs/SG-342_report.md`, `docs/worklogs/SG-343_report.md`, `docs/plans/2026-11-27-wardrobe-phased-plan.md`, `docs/ROADMAP.md`, and the source files the plan or Phase A cites. **Do not read `STATE.md` or `docs/decisions/`; file-targeted reads only.** List every file read beyond those.

## G2 — Per part of the pick

For each of: the phase table (P0–P5), the "take / do better" table, D48, D49:

- the strongest case against it, with evidence (`file:line`, a quote, a measurement);
- a premise of it that is unverified;
- the observation that would settle any disagreement.

An objection without evidence is labelled `opinion`. Check especially: whether D48's three options and their *Gives / Costs* are fair to "keep all of D" (is it true that D needs the owner's image-provider choice and paid image work — `docs/ROADMAP.md` line 18 and §D); whether P1's restore proof is scoped tightly enough to be done in 3 slices and avoids the live database; whether P2 and P3 each fit 5 slices given Muse's measured stop breaches (pack: *"a page rebuild plus its old-test alignment is two slices"*); whether outfits need a new record or fit `backend/app/models/relation.py`; and whether D48 and D49 each read as self-contained to an owner who sees nothing else.

## G3 — Report

Your final message **is** the report (read back with `SG-344 --status`; the Architect copies it unedited to `docs/worklogs/SG-344_report.md`). **Keep the whole report under 80 lines; start with a table of SG-343's objections and whether each is answered.** The most serious objection first. Shape: `SG-344` as the first token; the contract-version line (`PB-4`); the extra-files list; the four parts; one closing line stating you wrote nothing.

## Constraints

Read-only; reads confined to the repository at BASE; no host commands, Docker, credentials, browser, network or database. Hang bound: file reads 120 s each. A denial is a STOP (`PB-2`).

## Scope ceiling

No write of any kind. Reads only as in G1.

## Acceptance criteria

Each part of the pick answered; each objection evidenced or labelled `opinion`; extra-files list complete; report under 100 lines. `PB-3` vacuity: "no objection" needs one sentence on what was checked.

## Report

Destination: final message (engine-published). Identity line and stop path are `PB-4`/`PB-6`. State that you wrote nothing.
