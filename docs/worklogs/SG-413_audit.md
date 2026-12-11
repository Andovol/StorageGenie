# SG-413 audit — W-c4a: live proof before the Pantry module switch (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag — a correct STOP.** Engine 136 s by the wrapper (17:01:10Z–17:03:26Z), 56 s by the builder's stamps. The packet's live proof ran before any edit and falsified its premise: on the live app, household h1, `category=food_beverages` → **1** item, `module=pantry` → **4** (`only_category=0`, `only_module=3`), both 200, both cursors null. The builder stopped before G7 as told; no product or test byte; report-only commit `2659080e`.

**Checked by me:** receipt note names SG-413 and its report; `git show --stat 2659080e` holds the report only. The three module-only items match `docs/worklogs/SG-396r1_report.md` line 15: the D65 repair (D68 O1) gave three old `dairy`/`meat` items the food kind through a proposed `asset_type` assertion (`repair:d65`), with **no accepted classification** (`target_classification=0`) — so the module rule counts them as Pantry and the category rule does not. Analytics agrees with the category rule (`category.food_beverages=1`, `uncategorized=6` in SG-412's surfaces), and the Pantry's *Not sorted yet* reads that count (`frontend/src/routes/PantryPage.tsx:317`).

**Deductions:** −3 the PB-3 lines describe tests that were never written as if they catch things ("not run, STOP") — noise in a STOP report.

**Consequence:** W-c4's premise ("no Pantry item moved") is false on live data → decision D77 to the owner (reviewed first). SG-414 (shots) is drafted, not committed, and waits on D77.
