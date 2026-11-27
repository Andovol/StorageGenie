# SG-342 — Second opinion Phase A (blind): the phased plan for Wardrobe (stage E)

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice is READ-ONLY by construction** (the dispatch command carries `agent=plan`): it cannot write, commit or push. If any step seems to require a write, that is a STOP (`PB-2`).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one. This lane's snapshot has no `.git`: state `unknown` once and carry on.
**DATABASE: none.**
**Restart: none.**

## Why this exists

The owner asked, 2026-11-27: *"First lets created a phased plan, and you present me each phase and decisions we need to make. Use 2nd opinion to review your plan before you show me."* The product is turning toward clothing (a Wardrobe module), using `tandpfun/wardrobe` as the reference. This is **Phase A — blind by construction** (the Architect's picks are not in the repository). You pick independently from the context pack.

## G1 — Blind read

Read, in this order:

1. the repository root file `AGENTS.md`, its top section;
2. the context pack `docs/reviews/2026-11-27-wardrobe-plan-context.md`;
3. the files its "Where it lives" table names, as far as each question needs.

**Do not read `STATE.md`, `docs/decisions/`, or `docs/reviews/*` other than the pack.** The pack quotes what you need from them; you have no network, so `tandpfun/wardrobe` is known to you only from the pack. They carry the Architect's view. Search with file-targeted reads, never repository-wide greps. **LIST every file you read beyond steps 1–3.**

## G2 — Per question, a pick

For **Q1** to **Q8**, as framed in the pack:

- (a) a **PICK**, one of the listed options, or name the right answer outside the list;
- (b) **WHY**, with evidence: a quote or a `file:line`; a claim you cannot evidence is labelled `opinion`;
- (c) **one option the list misses**, or say you find none, with one sentence on what you checked;
- (d) the **riskiest unverified premise**, and the read-only observation that would settle it.


## G3 — Whole-approach check

Answer the pack's closing section. Evidence, or labelled `opinion`.

## G4 — Report

Your final message **is** the report (read back with `SG-342 --status`; the Architect copies it unedited to `docs/worklogs/SG-342_report.md`). **Keep the whole report under 150 lines: the engine keeps only 200 lines of a read-only run's report.** Picks first. Shape: `SG-342` as the first token; the contract-version line (`PB-4`); the extra-files list; Q1–Q8 with (a)–(d); G3; one closing line of what you read and deliberately did not use.

## Constraints

- Read-only: no write of any kind, no commit, no push; a denial anywhere is a STOP (`PB-2`).
- Reads confined to the repository at BASE; no host commands, Docker, credentials, browser, external network or database.
- Hang bound: file reads 120 s each; no interactive prompt.
- Decisions the pack lists as binding are not reopened; an objection is labelled as such and reported under G3.

## Acceptance criteria

- A pick for each question with (a)–(d); each "why" carries evidence or is labelled `opinion`.
- The extra-files list is complete. The report is under 150 lines.
- `PB-3` vacuity: a pick that merely restates an option label does not satisfy G2; "missed option: none" without the sentence on what you checked does not satisfy G2(c).

## Report

Destination: final message (engine-published). Identity line and stop path are `PB-4`/`PB-6`. State that you wrote nothing.
