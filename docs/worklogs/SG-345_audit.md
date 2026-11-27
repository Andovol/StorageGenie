# SG-345 audit — stage C shelf trial on mock products (Muse 1.3 Contributor, xhigh)

**Verdict: 92, no flag. The walk was done through the screen and proven; the shelf and the app stayed in agreement except where the app itself failed (T6). ≈821 s by its stamps (expected ≈900 s, `UNVERIFIED`). Eight findings T6–T13, one a broken flow.**

| Check | Evidence | Result |
|---|---|---|
| Dispatch | `result=done id=SG-345 exit=0 published_head=yes` | ok |
| Scope | `git diff --stat 2c1d6b32 1f81dca9`: report, INDEX, 10 PNG only | ok |
| Shots 01, 03, 09 (opened by me) | 01 `/capture` form, no date field; 03 `19 things`, 14 cards, Honey and Oats *Uncategorized*; 09 More open: *Use it up* triple, raw *Choose Files*, *Kept* details table | match report |
| Reconcile | C5 and C11 tables name every thing; one mismatch (Honey's date), called loud as T6 | proved |
| Undo | rows 3→2→3 with API status read, no cross-pack change (C7, C8 step 5) | proved |
| No provider | `provider_call` 0, fake envs, no import path | ok |
| `/tmp` | one redirect typed, refused by the lane; no bytes | stated by the coder; no action |

## Findings for the polish slice

| ID | Finding | Kind | Status |
|---|---|---|---|
| T6 | A date typed on a newly added item does not save: *Asset must be classified before manual expiry entry* | flow broken | OPEN → polish |
| T7 | Header *Add item* opens the photo-only *Import assets* dialog; a photo-less item needs the separate *Capture* form | confusing | OPEN → polish |
| T8 | The add form's *Kind of item* lacks *Food & beverages*; hand-added food lands *Uncategorized* | confusing | OPEN → polish |
| T9 | *Chopped Tomat…* truncated at 390 | looks wrong | OPEN → polish |
| T10 | Many controls under 44 px at 390 (header *Add item* 28, *Undo* 16, More's buttons 26–34) | looks wrong | OPEN → polish |
| T11 | Raw *Choose Files* + disabled *Attach evidence* (= I40) | confusing | OPEN → polish |
| T12 | *Use it up* repeats per-pack *Used up* (= I40) | confusing | OPEN → polish |
| T13 | Date inputs show the browser's `12/02/2026` against rows' *2 Dec 2026* | looks wrong | OPEN → polish |
| A1 | **Missed by the coder:** on 01 the *Add an item* heading sits left of a centred form; on 09 a paid *Enrich* button (*costs up to $0.05 a press*) sits among the item's everyday controls | looks wrong | OPEN → polish |
| A2 | **Packet defect (mine):** C11's "you find only 2" was ambiguous; the coder made the difference by *Used up* + *Undo* instead of adding a missing pack | — | Lesson: say which side is wrong and what the fix must do |

Known items: I37, I39, I40, I41, T2, T5 confirmed; I38 not shot; I42 different (manual adds read *Uncategorized*).

Deduction: −8 — the first driver crashed on a comment in an evaluate string (≈100 s lost, recovered); A1 missed though plain in the images.

`slowest_waste`: the driver crash and resume (≈100 s).
