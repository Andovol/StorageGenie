# SG-362 — Second opinion Phase B (critique): the Architect's pick for where an item's kind lives (I43)

`PB-1`–`PB-6` bind (`CODER.md` §14).

**This slice is READ-ONLY by construction** (the dispatch command carries `agent=plan`): it cannot write, commit or push. If any step seems to require a write, that is a STOP (`PB-2`).

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one. This lane's snapshot has no `.git`: state `unknown` once and carry on.
**DATABASE: none.**
**Restart: none.**

## Why this exists

Phase A (SG-361, blind, `docs/worklogs/SG-361_report.md`) picked O3. The Architect now adopts a pick and will bring it to the owner as a Choose. This is **Phase B — critique of that pick, on its final text** (`SECOND_OPINION.md`). You may read everything Phase A could, plus the Phase A report.

## The decision item under review — verbatim

> **D50 · 🟡 · Choose: where the catalog reads an item's kind (finding I43)**
>
> Items you add by hand show as *Uncategorized* in the catalog's filter, counts and List, and the item page says *Kind of item: Uncategorized* beside *Shelf life: Food & beverages*. The kind you pick is saved as the Pantry kind (it drives shelf life), but the catalog reads a second, older field that the add form leaves empty. Live since 2026-11-27. It matters now because your first real use is next and Wardrobe will add clothes, which have no shelf life.
>
> - **Read the Pantry kind (O3).** The catalog and item page show the Pantry kind where one was accepted, else the older field; changing the kind on an item changes the Pantry kind. *Gives:* every hand-added item shows its real kind at once, old items included; nothing stored is rewritten, so it is fully reversible. *Costs:* two build slices (server: one shared rule for kind, its filter and counts; screens: switch the filter, List and item page to it) plus a test-alignment slice and a deploy, before stage C closes; it is a bridge — Wardrobe (P2) still decides the permanent home of *kind* for clothes.
> - **Copy the kind into the older field when it is set (O1).** *Gives:* the smallest change (one server rule). *Costs:* existing items need a one-off rewrite of the live database (your separate approval); a later kind change does not follow, because the copy only fills an empty field — two answers again.
> - **The add form sends the kind into the older field too (O2).** *Gives:* one line on the add form. *Costs:* the same live rewrite; an item can show a kind even when saving its Pantry kind failed; imports stay *Uncategorized*.
> - **Leave it until Wardrobe (O4).** *Gives:* no new stage C work; P2 designs kind once for both modules. *Costs:* your first real items show as *Uncategorized* and the item page contradicts itself until then.
>
> Recommended: **Read the Pantry kind (O3), no live rewrite.** *It fixes what you will see without touching stored data, and leaves the permanent design to Wardrobe, where clothes need it anyway.*

Architect's notes behind the pick (load-bearing, verified read-only by the Architect at BASE): classify never writes `asset_type` (`backend/app/plugins/expiry_tracker.py:586-591`); the inspector writes raw `asset_type` on save (`frontend/src/components/shell/ItemInspectorDrawer.tsx:247-258`); the facets request sends only household and `q` (`frontend/src/hooks/useAssets.ts:42-49`); `_active_assertion` picks the newest non-superseded, non-rejected row by `created_at` (`expiry_tracker.py:~348-360`). Effective kind = the active accepted classification's category if present and valid, else `asset_type`. Existing `category=` and `asset_type=` filters keep their meaning; a new effective-kind filter and facet are added. Saved searches keep their raw `asset_type` meaning.

## G1 — Critique

Read `AGENTS.md` top section, `docs/reviews/2026-12-02-catalog-kind-context.md`, `docs/worklogs/SG-361_report.md`, and the code they name. **Do not read `STATE.md` or `docs/decisions/`.** List every file read beyond those.

For D50:

- (a) **the strongest case against the pick**, with evidence (`file:line`, a quote, a measurement); an objection without evidence is labelled `opinion`;
- (b) **a premise of the Architect's that is unverified**, and **every load-bearing fact in the item you could not check in the named files, challenged** — including the cost line (two builds + one alignment + one deploy) and *"old items included"*;
- (c) **the observation that would settle** any disagreement;
- (d) whether the item is **fair to each option** (any option mis-stated, any cost missing), and whether a plain reader could answer it in one pass.

## G2 — Report

Your final message **is** the report (read back with `SG-362 --status`; the Architect copies it unedited to `docs/worklogs/SG-362_report.md`). **Under 70 lines.** Shape: `SG-362` first; the contract-version line (`PB-4`); the extra-files list; (a)–(d); one closing line naming what you read and did not use.

## Constraints

- **Scope ceiling:** zero files written; the final message is the only output.
- Read-only: no write of any kind, no commit, no push; a denial anywhere is a STOP (`PB-2`).
- Reads confined to the repository at BASE; no host commands, Docker, credentials, browser, external network or database.
- Hang bound: file reads 120 s each; no interactive prompt.

## Acceptance criteria

- (a)–(d) answered; each objection carries evidence or the `opinion` label. Pass: *"(a) — reclassification leaves two accepted rows, `expiry_tracker.py:372`"*. Stop: an objection with no quote, `file:line` or `opinion` label.
- The extra-files list is complete. The report is under 70 lines.
- `PB-3` vacuity: "no objection" without naming what was checked does not satisfy (a).

## Report

Destination: final message (engine-published). Identity line and stop path are `PB-4`/`PB-6`. State that you wrote nothing.
