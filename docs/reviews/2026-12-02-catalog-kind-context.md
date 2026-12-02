# Context pack — where an item's kind lives (finding I43), 2026-12-02

For second-opinion Phase A (SG-361, blind). No recommendation is in this file.

## The problem in plain words

An item has a *kind* (Food & beverages, Medicine/pharma, …). The app keeps it in **two places**:

1. the core column `asset.asset_type` (a free string, default `unknown`), and
2. the Pantry module's accepted **classification** (an assertion written by the expiry-tracker plugin), which drives shelf life and the Expiry page.

The catalog (filter pills, counts, List view) and the item page's *Kind of item* read **(1)**. The add form, since SG-347, sends `asset_type: "unknown"` and stores the chosen kind only as **(2)**. So every hand-added item — and every import whose extracted `asset_type` stays empty — shows as *Uncategorized* in the catalog filter and List, and the item page shows *Kind of item: Uncategorized* beside *Shelf life: Food & beverages*. This has been live since release `release-sg349` (2026-11-27). Seeded data does not show it, because seeding fills (1) with the same ids as (2).

It matters now because stage C (the first real Pantry) closes next, the owner's own first real use is still to come, and the next phase (P2, a Wardrobe/Clothing catalog) adds a second module whose items have **no** expiry classification.

## Evidence, verbatim

From `docs/worklogs/SG-358_audit.md` (screenshots audit, 2026-11-29), finding row:

> | I43 | **Hand-added and imported items file as *Uncategorized* in the catalog's filter and List**: the catalog's kind reads core `asset_type` (`CatalogPage.tsx:163`, facets `backend/app/api/v1/assets.py:281`), which seeded data fills with expiry ids (`labels.ts:100-114`) but the add form sends `unknown` (SG-347, by the SG-346 Q3 pick) and the review card now hides. Live since `release-sg349` | NEEDS DECISION — app-database write semantics and Wardrobe kinds; second opinion first |

From `docs/worklogs/SG-359_audit.md`:

> | I43 | *Details* shows *Kind of item: Uncategorized* beside *Shelf life: Food & beverages* (09) — the same split as the catalog | NEEDS DECISION (SG-358 audit) |

Code, as of `origin/automation` at this pack's commit (read the lines yourself; these are pointers, not quotes to trust):

- add form sends `asset_type: "unknown"`, then classifies: `frontend/src/components/AssetForm.tsx:50-52`, `:208-210`, `:227-235`.
- catalog pills and counts from the `asset_type` facet: `frontend/src/routes/CatalogPage.tsx:163`, `:169-180`, filter `:310`.
- facets built over `Asset.asset_type`: `backend/app/api/v1/assets.py:284-310`; list filter `:266-267`.
- the list endpoint **already** accepts a classification filter `category=` (SG-273): `backend/app/api/v1/assets.py:348-410`.
- classification write: `backend/app/api/v1/plugins.py:130-162` → `backend/app/plugins/expiry_tracker.py:586-640` (`classify_asset`, writes the accepted classification assertion; does not touch `asset.asset_type`).
- import accept builds the asset from the candidate's `asset_type` field, default `unknown`: `backend/app/services/candidates.py:884-895`; `asset_type` is a human-confirmed field, never auto-accepted: `:82-87`.
- item page *Kind of item* label mapping: `frontend/src/routes/AssetDetailPage.tsx:340`, `:375`, `:396`, `:442-455`; the inspector writes `asset_type` on edit: `frontend/src/components/shell/ItemInspectorDrawer.tsx:115-125`, `:253`.
- display words shared by both stores: `frontend/src/lib/labels.ts:100-119` (`ASSET_TYPE_LABELS` reuses the expiry category ids).
- the Wardrobe plan (P2): `docs/plans/2026-11-27-wardrobe-phased-plan.md` line 11 (*"list support for it (today the list only knows Pantry categories, `backend/app/api/v1/assets.py:348-402`)"*).

**Not measured:** how many live items are affected. The live database is a declared sensitive area; no read of it was made for this pack.

## What binds it (not reopened)

- **The app database is a declared sensitive area** (`AGENTS.md` project rules): any write to live rows (a backfill) is a separate step the owner approves alone, at every autonomy level; it is also a production write under `G-K2`.
- Stage C allows no provider or image spend.
- The upload cap and the classification taxonomy (`backend/app/plugins/expiry_tracker.py` `CATEGORIES`) are not in question.
- P2 Wardrobe is approved (D49) and adds a Clothing module with no expiry; its items need a kind too.
- `G-A7`: prefer the smaller mechanism. `G-A9`: schema semantics are hard to change later; UI is easy.

## The options as the Architect sees them (no pick)

- **O1 — write-through on classify.** When a classification is accepted and `asset_type` is `unknown`, set `asset_type` to the category id in the same transaction (backend only, no migration). Existing live items need a one-off backfill (owner's production write, its own rider).
- **O2 — the add form sends the kind.** `AssetForm` sends the chosen category id as `asset_type` at create (frontend, one line). Imports unchanged. Existing live items need the same backfill.
- **O3 — read the classification.** Leave stored data alone; add an accepted-classification facet beside `asset_type`, and switch the catalog pills, filter (existing `category=`), List and item-page *Kind of item* to the classification, falling back to `asset_type` where none exists. No live write, no backfill.
- **O4 — leave it for P2.** Accept *Uncategorized* until the Wardrobe phase redesigns kinds for two modules.

## Questions

- **Q1** Which option (or another), and why?
- **Q2** Is a backfill of live rows needed under your pick; if so, what exactly may it write, and what proves it safe?
- **Q3** Which pick keeps one honest source of truth for *kind* once a Clothing module (no expiry classification) arrives in P2?

Closing section — **whole-approach check:** is "two stores for one fact" the real defect, and does any option above fix that rather than paper over it?
