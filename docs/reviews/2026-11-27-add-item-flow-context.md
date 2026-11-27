# Second-opinion context pack — how adding an item should work (stage C polish A)

**Prepared by:** the Architect, 2026-11-27. **Trigger:** `SECOND_OPINION.md` T3 (a packet with a design choice no earlier review covered). **Blind by construction:** the Architect's packet is not in the repository. Do not open `STATE.md`, `docs/decisions/` or `docs/packets/SG-347*`.

## The problem in plain words

A walk-through on mock products (`docs/worklogs/SG-345_report.md`, audit `SG-345_audit.md`) found that adding an item by hand fails or confuses. The next build slice fixes it. The question is the shape of the fix.

## The evidence, verbatim (from `docs/worklogs/SG-345_report.md`, "Findings")

- **T6:** *"After `Save date` (2027-01-27) the page kept `No date` and showed `Asset must be classified before manual expiry entry`; the date never saved."*
- **T7:** *"Header `Add item` opens `Import assets` (photo-required, `Process 0 Items` disabled empty) — a photo-less `Honey` cannot be made there; the working path is the separate `Capture / Add an item` form."*
- **T8:** *"`AssetForm` `Kind of item` offers only `not chosen yet/equipment/product/component/consumable/container/document/collection` — no `Food & beverages`. Honey/Oats stay `Uncategorized` while all seeded food is `Food & beverages`."*
- Image `docs/worklogs/SG-345_shots/01-add-form-filled.png`: the form has name, kind, quantity, unit, condition, photos; no date field.
- History: the owner asked on 2026-11-17 for the nav's *Import Asset* to be renamed *Add item* (SG-334); what it opens was not discussed.
- Binding: design quality is first-class (owner); frontend changes are preferred over backend changes in a polish slice; the import dialog runs the AI import path (`frontend/src/components/shell/AssetImportModal.tsx:~8-10`, `/v1/imports/{id}/run`), which spends money only when cloud AI is turned on.
- Next: the Wardrobe module (clothing) reuses the add flow; its kinds will be clothing parts (`docs/plans/2026-11-27-wardrobe-phased-plan.md`, P2).

## Where it lives

| What | Where |
|---|---|
| Add form | `frontend/src/components/AssetForm.tsx` (submit ~`:95-155`, kind select ~`:173-183`) |
| Add page | `frontend/src/routes/CapturePage.tsx` |
| Header *Add item* | `frontend/src/components/shell/AppHeader.tsx:~80-106`; legacy nav `frontend/src/App.tsx` |
| Import dialog | `frontend/src/components/shell/AssetImportModal.tsx` |
| Classification and date endpoints, client | `frontend/src/api/client.ts:~278-325`; server rule `backend/app/plugins/expiry_tracker.py:~862-870` |
| Categories (kinds) | `backend/app/plugins/expiry_tracker.py:~160-195`; taxonomy query `frontend/src/hooks/useAssets.ts:~81` |

## The questions — options WITHOUT the Architect's pick

**Q1 — What the header *Add item* opens.** (a) the add form page; (b) the import dialog, as today, with a "no photo" path added to it; (c) a small chooser (one item / several from photos); (d) other.

**Q2 — Fixing the date that does not save.** (a) the add form asks for the kind (the expiry categories) and an optional date, and the screen makes three calls in order (create, classify, date); (b) the server accepts a date on an unclassified item and classifies it by default; (c) the server's create call accepts kind and date in one request; (d) other.

**Q3 — The old *Kind of item* list (core `asset_type`: equipment, product, …).** (a) remove it from the form; (b) keep both lists; (c) map one onto the other.

**Q4 — Anything else** a person adding one thing on a phone would trip on in this flow (`opinion` allowed, labelled).
