# Second-opinion context pack — the item page (stage C polish B)

**Prepared by:** the Architect, 2026-11-29. **Trigger:** `SECOND_OPINION.md` T3 (a packet with design choices no earlier review covered). **Blind by construction:** the Architect's packet is not in the repository. Do not open `STATE.md`, `docs/decisions/`, `docs/packets/SG-351*` or any other `docs/reviews/*` file.

## The problem in plain words

The item page (one thing in the catalog, its packs, and a folded *More about this item* section) works, but two walk-throughs on mock products found it heavy, inconsistent, and in places hard to tap on a phone. The next build slice polishes it. The questions are the shape of that polish.

## The evidence, verbatim

From `docs/worklogs/SG-340_audit.md` (images under `docs/worklogs/SG-340_shots/`):

- **I39:** *"A pack's Edit opens the old Manual expiry entry card — Date confirmed, a Date type menu, browser-order date `11/23/2026`, Save date 32 px and Clear expiry date 26 px, then an amount block reading No count yet with empty Quantity / Unit fields. Works, but heavy and unlike the mockup's quiet rows."*
- **I40:** *"More about this item repeats Use it up (Used up / Thrown away / Given away) for the opened pack beside each row's own Used up; Evidence uses the browser's raw Choose Files control; Details keeps Source / State / Confidence / Evidence columns (Kept, —)."*
- **I41:** *"Undo in the notice reads as plain text, not a control (no underline or button look)."*

From `docs/worklogs/SG-345_report.md` "Findings" (images under `docs/worklogs/SG-345_shots/`, item page = 05, 06, 09):

- **T10:** *"At 390 many controls are under 44 px: … Undo h=16, Save shelf life h=32, More Used up h=26, Edit name and amount h=26, Enrich h=32, Attach evidence h=34."*
- **T13:** *"Native date input shows US `12/02/2026` (05 image) while rows/catalog speak owner words (Use by 2 Dec 2026, Past · 26 Nov)."*

From `docs/worklogs/SG-345_audit.md`: **A1** *"on 09 a paid Enrich button (costs up to $0.05 a press) sits among the item's everyday controls."*

From `docs/worklogs/SG-348_audit.md`: **A7** *"The 'did not save' notice uses the success style (`text-success`, green) — it reports a failure."*

From `docs/worklogs/SG-346_report.md` Q2(c), an earlier blind review: *"fix date editing on an existing item: prompt for category in the date editor, then classify and save."* (A date on an item with no kind is refused by the server, `backend/app/plugins/expiry_tracker.py:~862-870`.)

**Binding (not reopened):** design quality is first-class (owner); the look is the approved *Midnight* redesign, Instrument Sans, square corners; frontend changes preferred over backend in a polish slice; **no provider or image spend in this stage**; the item page's pack rows (*Edit*, *Used up* + *Undo*, *Add another pack*) and the folded *History* / *More about this item* stay; the Wardrobe module (clothing, `docs/plans/2026-11-27-wardrobe-phased-plan.md` P2) will reuse this page.

## Where it lives

| What | Where |
|---|---|
| Item page | `frontend/src/routes/AssetDetailPage.tsx` (1672 lines) |
| Pack editor | `PackEditor` `:~554-620`, which embeds `ExpiryEntryForm` |
| Date editor (shared) | `frontend/src/components/ExpiryEntryForm.tsx` (173 lines; also used by `frontend/src/routes/ExpiryPage.tsx`) |
| Pack *Used up* + *Undo* | `:~957-980`, notice `:~1285-1300` |
| More: kind / amount / *Use it up* / name / Enrich / Evidence / Details | `:~1380-1660` (*Use it up* `:~1498-1535`, `EnrichButton` `:~99-130` used `:~1593`, file input `:~1609`, Details table `:~1620-1660`) |
| Notices in success style | `:~1188`, `:~1445`, `:~1491`, `:~1532` |
| Gone reasons | `used_up`, `thrown_away`, `given_away` (`:~1517`); per-pack *Used up* sends `used_up` only (`:~960`) |

## The questions — options WITHOUT the Architect's pick

**Q1 — The pack editor (I39) and an item with no kind.** (a) replace the embedded old form, for packs, with two quiet rows (date, amount) and one Save, leaving `ExpiryEntryForm` as it is for its other page; (b) restyle `ExpiryEntryForm` itself (defaults for *Date type* / *Date confirmed*, smaller footprint), which also changes the other page; (c) a separate sheet or dialog. **And** for an item with no kind: (i) the editor shows a kind choice first and the date row waits for it; (ii) kind and date in one Save (classify, then date); (iii) other.

**Q2 — *Use it up* in More (I40/T12).** Per-pack *Used up* records only `used_up`. (a) remove the More section (thrown-away / given-away no longer reachable from this page); (b) move the reasons onto each pack row (e.g. *Used up* plus a small menu); (c) keep it in More, renamed and restyled as the place for the other reasons; (d) other.

**Q3 — Evidence and Details in More (I40/T11).** Attach: (a) one styled button that opens the picker and uploads on choose; (b) a styled picker, the chosen files listed, then *Attach*. Details: (a) plain-words sentences; (b) the table, renamed columns; (c) folded further.

**Q4 — The paid *Enrich* button (A1).** (a) move it last in More under a heading that says it costs money; (b) remove it from the page until assisted import (Wardrobe P4) is planned; (c) keep it where it is, styled as secondary.

**Q5 — Dates (T13).** (a) the native input, with the date in the app's words (*2 Dec 2026*) shown beside it; (b) a custom day / month / year entry; (c) set the input's language from the app.

**Q6 — Anything else** a person on a phone (390 px wide) would trip on in this page: tap sizes (T10), *Undo* (I41), the failure notice in success style (A7), or anything the evidence missed (`opinion` allowed, labelled).

## Closing section — whole approach

Is a single build slice plus a separate old-test alignment slice the right size for this, or does the evidence argue for a different cut? Name what the build must prove on screen for a reviewer to believe it.
