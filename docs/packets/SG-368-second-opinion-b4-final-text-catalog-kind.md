# SG-368 — Second opinion Phase B, final check: the D50 text after SG-363 (where an item's kind lives, I43)

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice is READ-ONLY by construction** (the dispatch command carries `agent=plan`): it cannot write, commit or push. If any step seems to require a write, that is a STOP (`PB-2`).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one. This lane's snapshot has no `.git`: state `unknown` once and carry on.
**DATABASE: none.**
**Restart: none.**

## Why this exists

SG-367 (`docs/worklogs/SG-367_report.md`) kept O3 and asked for three clauses (new saved searches, items with both kinds, date checks opening). The Architect changed exactly those clauses in the text below. **The rules require the final text to be reviewed** (`SECOND_OPINION.md`): this run checks the revision only.

## The revised decision item — verbatim

> **D50 · 🟡 · Choose: where the catalog reads an item's kind (finding I43)**
>
> Items you add by hand show as *Uncategorized* in the catalog's filter, counts and List, and the item page says *Kind of item: Uncategorized* beside *Shelf life: Food & beverages*. The kind you pick on the add page is saved as the **Pantry kind** (it sets shelf life); the catalog reads an **older kind field** that the add page leaves at *unknown*. Found in the 2026-11-29 screenshots of the version live since 2026-11-27. It matters now because your first real use is next, and Wardrobe will add clothes, which have no shelf life. Slice counts below are my estimate, not measured; each app-changing build is deployed on its own, as the project rule says.
>
> - **Read the Pantry kind (O3).** The catalog's kind tabs, counts and List and the item page use the Pantry kind where one was saved, else the older field, else *Uncategorized*. **The Pantry kind wins a conflict** (possible where the older field was set on import or typed into the item page's side panel). ***Kind of item* becomes a choice from the Pantry kinds**; choosing one can change shelf life and can open or close a date check; wherever it would clear a date, the app asks first. An older free-typed kind shows only where no Pantry kind is saved, and can be replaced only by a Pantry kind. **Searches you already saved keep their old filter** and return the same items as before; a search saved from now on keeps the filter it was saved with. *Gives:* items with a saved Pantry kind show it, old ones included; items with neither stay *Uncategorized* to be fixed one by one; no bulk rewrite of stored data. *Costs:* 2 builds + their 2 deploys + 1 test-alignment slice before stage C closes (my estimate; it includes making the counts match what each view lists and refreshing them after a kind change); kind edits made after it ships are real edits, not undone by switching the display back; a bridge — Wardrobe (P2) still settles the permanent home of *kind*.
> - **Copy the kind into the older field when it is still *unknown* (O1).** *Gives:* a small server change; also covers imports classified later. *Costs:* 1 build + 1 deploy; fixing older items too needs a one-off rewrite of matching live items (a production write, your separate approval, updating the recorded kind as well as the field); a later kind change does not follow, because the copy only fills *unknown* — two answers again.
> - **The add page also sends the kind into the older field (O2).** *Gives:* one line on the add page. *Costs:* 1 build + 1 deploy, and the same optional live rewrite to fix older items; an item can show a kind even when saving its Pantry kind failed; does not fix imports without an older kind; drifts after a kind change like O1.
> - **Leave it until Wardrobe (O4).** *Gives:* no new stage C work. *Costs:* items you add by hand show as *Uncategorized* and the item page contradicts itself until a P2 kind fix ships.
>
> Recommended: **Read the Pantry kind (O3), no bulk rewrite.** *It fixes what you will see without rewriting stored data, gives kind one answer on screen, keeps old searches as they were, and leaves the permanent design to Wardrobe, where clothes need it anyway.*

## G1 — Re-critique

Read `AGENTS.md` top section, `docs/reviews/2026-12-02-catalog-kind-context.md`, `docs/worklogs/SG-361_report.md`, `docs/worklogs/SG-362_report.md`, and code as needed. **Do not read `STATE.md` or `docs/decisions/`.** List every file read beyond those.

- (a) For **each of SG-367's three (b) defects**: addressed / not, one line each with why.
- (b) **Any new defect** the revision introduced — a claim now false, a cost or consequence still missing — with evidence or labelled `opinion`.
- (c) Can a plain reader choose in one pass now? One line.

## G2 — Report

Your final message **is** the report (read back with `SG-368 --status`; copied unedited to `docs/worklogs/SG-368_report.md`). **Under 25 lines.** `SG-368` first; the contract-version line (`PB-4`); the extra-files list; (a)–(c); one closing line of what you read.

## Constraints

- **Scope ceiling:** zero files written; the final message is the only output.
- Read-only: no write, commit or push; a denial anywhere is a STOP (`PB-2`).
- Reads confined to the repository at BASE; no host commands, Docker, credentials, browser, external network or database.
- Hang bound: file reads 120 s each; no interactive prompt.

## Acceptance criteria

- Every SG-362 finding has a verdict line; every new-defect claim carries evidence or `opinion`. Pass: *"(b) conflict line — also possible via import, `candidates.py:892`"*. Stop: a verdict with no reason.
- The extra-files list is complete; under 25 lines.
- `PB-3` vacuity: "no new defect" without naming what was checked does not satisfy (b).

## Report

Destination: final message (engine-published). Identity line and stop path are `PB-4`/`PB-6`. State that you wrote nothing.
