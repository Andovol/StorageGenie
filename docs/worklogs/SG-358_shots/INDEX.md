# SG-358 shots — INDEX of proofs

Scratch app: backend `http://127.0.0.1:18358`, frontend `http://127.0.0.1:14358` (background, PIDs + 200s in the report). Run date 2026-11-29 (UTC); seed dates computed from it: past 2026-11-28, Olive week 2026-12-04 (+5d), Olive later 2027-05-29 (+6mo).
Distinct-hash check: all 11 sha12 values are pairwise distinct — `bce4d91015b8, b2f16f318f53, e0ade36ab8e3, 2bfd015c04a7, 02c104bce7f5, f4930a21e630, d3ca29dcddb6, 942ca3cf0539, 14ea32ccddc3, 7e9c17ff53b7, d51464c3a61a` (11 unique of 11; check: `len(set(hashes))==11`).
Fonts on every shot (heading, body text node, button): `"Instrument Sans Variable", system-ui, …` on all 11 (proof `fonts` per shot).
Smallest computed font-size: 13px on every shot; `under13: []` and mono-font nodes `0` on all 11.
Forbidden innerText scan (case-sensitive) `[object Object]`, `display_name`, `expiry_date`, `Candidate`, `Untitled`, `noname`, `AWAITING_REVIEW`, `ACTIVE`, `ARCHIVED`, `unknown`, `Review workspace`, `Import Asset`, `deterministic`, `extraction`: `{}` on all 11; ISO-stamp regex `\d{4}-\d{2}-\d{2}` on innerText: `[]` on all 11. Named: `Hold / Unknown` buttons (07/08/10) carry capital-U `Unknown`, which the case-sensitive `unknown` token does not match — zero hits quoted, not hidden.

## Shot 01 — `01-catalog-light-1440.png`
State: Catalog grid, light, 1440, default. sha12 `bce4d91015b8`, bytes 75338. Viewport width 1440 (Emulation metrics, mobile=False).
Title/count text: `10 things`; cards `10`, table rows `0`; h1 `['Your things']` (h2 `[]`, h3 `[]`); perRow active `5`, grid columns `5`, density `Photo grid`.
Olive Oil cards: 1 (expected 1); Milk cards: 1 (expected 1); card names (10): ['Olive Oil', 'Milk', 'Rice', 'Beans', 'Honey', 'Chopped Tomatoes in Rich Basil Sauce', 'Tea', 'Salt', 'Vitamin C', 'Flour'].
Kind text inside any card: [[], [], [], [], [], [], [], [], [], []] (expected all empty — no kind line on grid cards).
Long name: lines 2 (h 41.6/line 20.8), clamp `2`, overflow `ellipsis`, clipped-in-box `False`, rect {'x': 24, 'w': 259}.
Backgrounds: body `rgb(243, 242, 239)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `0px`, first button `0px` (expected `0px`).
Scroll: document `1440` vs `1440` (expected equal).
Date lines: Re-read after 11's write (counts then 11 things/11 cards — the added Dragonfruit card; the 10 shot-time rows are unchanged in style): Past its date · 28 Nov (rgb(122, 46, 34), 7.42); Use by 19 Dec 2026 (rgb(25, 27, 34), 15.36); Use by 27 Dec 2026 (rgb(25, 27, 34), 15.36); Use by 16 Jan 2027 (rgb(25, 27, 34), 15.36); Use by 15 Feb 2027 (rgb(25, 27, 34), 15.36); Use by 15 Mar 2027 (rgb(25, 27, 34), 15.36); Use by 17 Mar 2027 (rgb(25, 27, 34), 15.36); Use by 16 Apr 2027 (rgb(25, 27, 34), 15.36); Use by 16 May 2027 (rgb(25, 27, 34), 15.36); No date yet (rgb(95, 98, 107), 5.44)
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- a `Catalog` | rgb(25, 27, 34) | rgb(243, 242, 239) | 15.36 | h 28 | 13px
- a `Pantry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Capture` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Inbox, 2 open review tasks` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Planning` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Chat` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Analytics` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Expiry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Settings` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- input `Search your things` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- button `Gone (1)` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 18 | 13px
- button `All` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 29 | 15px
- button `Uncategorized` | rgba(0, 0, 0, 0) | rgb(95, 98, 107) | 5.44 | h 29 | 15px
- select `Sort` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 18 | 13px
- button `Photo grid` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 16px
- button `List` | rgba(0, 0, 0, 0) | rgb(95, 98, 107) | 5.44 | h 24 | 16px
- button `4` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `5` | rgb(25, 27, 34) | rgb(243, 242, 239) | 15.36 | h 44 | 13px
- button `6` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- a `Show them` | rgba(0, 0, 0, 0) | rgb(122, 46, 34) | 7.42 | h 16 | 13px
- a `Olive Oil Past its date · 28 Nov 3 packs` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 352.8 | 16px
- a `Milk Use by 19 Dec 2026 2 packs` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 352.8 | 16px
- a `Rice Use by 27 Dec 2026` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 352.8 | 16px
- a `Beans Use by 16 Jan 2027` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 352.8 | 16px
- a `Honey Use by 15 Feb 2027` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 352.8 | 16px
- a `Chopped Tomatoes in Rich Basil Sauce Use by 15 Mar 2027` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 328.8 | 16px
- a `Tea Use by 17 Mar 2027` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 328.8 | 16px
- a `Salt Use by 16 Apr 2027` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 328.8 | 16px
- a `Vitamin C Use by 16 May 2027` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 328.8 | 16px
- a `Flour No date yet` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 328.8 | 16px
Design notes: Airy 5-across on the paper ground; only the Olive Oil tile carries a real photo (drawn stand-in) while 9 tiles repeat the same grey cube — monotonous but these are scratch stand-ins, named. No clipping anywhere (scroll 1440=1440); past chip `Past its date · 28 Nov` (7.42) and `No date yet` (5.44) both pass; corners all 0px. Date wording is owner-style (`Use by 19 Dec 2026`); the count `10 things` counts cards while `Gone (1)` sits apart — matches the DOM count text and the 10 cards.

## Shot 02 — `02-catalog-dark-375-3.png`
State: Catalog grid, dark, 375, 3 per row (sg-per-row-narrow=3). sha12 `b2f16f318f53`, bytes 53848. Viewport width 375 (Emulation metrics, mobile=True).
Title/count text: `10 things`; cards `10`, table rows `0`; h1 `['Your things']` (h2 `[]`, h3 `[]`); perRow active `3`, grid columns `3`, density `Photo grid`.
Olive Oil cards: 1 (expected 1); Milk cards: 1 (expected 1); card names (10): ['Olive Oil', 'Milk', 'Rice', 'Beans', 'Honey', 'Chopped Tomatoes in Rich Basil Sauce', 'Tea', 'Salt', 'Vitamin C', 'Flour'].
Kind text inside any card: [[], [], [], [], [], [], [], [], [], []] (expected all empty — no kind line on grid cards).
Long name: lines 2 (h 33.8/line 16.9), clamp `2`, overflow `ellipsis`, clipped-in-box `False`, rect {'x': 247, 'w': 104}.
Backgrounds: body `rgb(18, 20, 25)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `0px`, first button `0px` (expected `0px`).
Scroll: document `375` vs `375` (expected equal).
Date lines: Re-read after 11's write (same caveat as 01): Past · 28 Nov (rgb(240, 196, 190), 9.56); 19 Dec 2026 (rgb(232, 234, 240), 15.32); 27 Dec 2026 (rgb(232, 234, 240), 15.32); 16 Jan 2027 (rgb(232, 234, 240), 15.32); 15 Feb 2027 (rgb(232, 234, 240), 15.32); 15 Mar 2027 (rgb(232, 234, 240), 15.32); 17 Mar 2027 (rgb(232, 234, 240), 15.32); 16 Apr 2027 (rgb(232, 234, 240), 15.32); 16 May 2027 (rgb(232, 234, 240), 15.32); No date (rgb(162, 166, 177), 7.57)
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(232, 234, 240) | 15.32 | h 24 | 20px
- button `Menu` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 30 | 13px
- input `Search your things` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 30 | 13px
- button `Switch to light theme` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 32 | 13px
- a `Add item` | rgb(185, 199, 232) | rgb(18, 20, 25) | 10.88 | h 44 | 13px
- button `Gone (1)` | rgba(0, 0, 0, 0) | rgb(232, 234, 240) | 15.32 | h 18 | 13px
- button `All` | rgba(0, 0, 0, 0) | rgb(232, 234, 240) | 15.32 | h 29 | 15px
- button `Uncategorized` | rgba(0, 0, 0, 0) | rgb(162, 166, 177) | 7.57 | h 29 | 15px
- select `Sort` | rgba(0, 0, 0, 0) | rgb(232, 234, 240) | 15.32 | h 18 | 13px
- button `Photo grid` | rgba(0, 0, 0, 0) | rgb(232, 234, 240) | 15.32 | h 24 | 16px
- button `List` | rgba(0, 0, 0, 0) | rgb(162, 166, 177) | 7.57 | h 24 | 16px
- button `3` | rgb(232, 234, 240) | rgb(18, 20, 25) | 15.32 | h 44 | 13px
- button `4` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 44 | 13px
- a `Show them` | rgba(0, 0, 0, 0) | rgb(240, 196, 190) | 9.56 | h 16 | 13px
- a `Olive Oil Past · 28 Nov 3 packs` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 189.5 | 16px
- a `Milk 19 Dec 2026 2 packs` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 189.5 | 16px
- a `Rice 27 Dec 2026` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 189.5 | 16px
- a `Beans 16 Jan 2027` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 165.5 | 16px
- a `Honey 15 Feb 2027` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 165.5 | 16px
- a `Chopped Tomatoes in Rich Basil Sauce 15 Mar 2027` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 165.5 | 16px
- a `Tea 17 Mar 2027` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 165.5 | 16px
- a `Salt 16 Apr 2027` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 165.5 | 16px
- a `Vitamin C 16 May 2027` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 165.5 | 16px
- a `Flour No date` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 165.5 | 16px
Design notes: Same grid on dark, 3 per row via the visible `3` control (aria-pressed true, grid computes 3 columns); the banner wraps to two lines but nothing scrolls sideways (375=375). The long name shows two lines ending in an ellipsis (`Chopped` / `Tomatoes in…`, image) matching the DOM 2-line clamp-2 box; narrow chips drop the `Use by` prefix (`19 Dec 2026`, `No date`, ratio 7.57+) — compact and legible. Weakest ratio is the muted `No date` at 7.57, still a pass; card and button corners 0px.

## Shot 03 — `03-list-light-1440.png`
State: Catalog List, light, 1440, all live rows. sha12 `e0ade36ab8e3`, bytes 119045. Viewport width 1440 (Emulation metrics, mobile=False).
Setup post-step result: `clicked-list`.
Title/count text: `13 packs`; cards `0`, table rows `13`; h1 `['Your things']` (h2 `[]`, h3 `[]`); perRow active `5`, grid columns `0`, density `List`.
Backgrounds: body `rgb(243, 242, 239)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `none`, first button `0px` (expected `0px`).
Scroll: document `1440` vs `1440` (expected equal); List's own region `table-scroll` 1392 vs 1392 (named separately).
Date lines: Table USE BY cells re-read (`table-scroll` region; page 1440=1440): Past its date · 28 Nov (rgb(122, 46, 34), 7.42); Use by 19 Dec 2026 (rgb(25, 27, 34), 15.36); Use by 27 Dec 2026 (rgb(25, 27, 34), 15.36); Use by 16 Jan 2027 (rgb(25, 27, 34), 15.36); Use by 15 Feb 2027 (rgb(25, 27, 34), 15.36); Use by 15 Mar 2027 (rgb(25, 27, 34), 15.36); … (all 13 + Dragonfruit rows share the same two styles: ink 15.36, past wash 7.42)
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- a `Catalog` | rgb(25, 27, 34) | rgb(243, 242, 239) | 15.36 | h 28 | 13px
- a `Pantry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Capture` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Inbox, 2 open review tasks` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Planning` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Chat` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Analytics` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Expiry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Settings` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- input `Search your things` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- button `Gone (1)` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 18 | 13px
- button `All` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 29 | 15px
- button `Uncategorized` | rgba(0, 0, 0, 0) | rgb(95, 98, 107) | 5.44 | h 29 | 15px
- select `Sort` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 18 | 13px
- button `Photo grid` | rgba(0, 0, 0, 0) | rgb(95, 98, 107) | 5.44 | h 24 | 16px
- button `List` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 16px
- button `4` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `5` | rgb(25, 27, 34) | rgb(243, 242, 239) | 15.36 | h 44 | 13px
- button `6` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- a `Show them` | rgba(0, 0, 0, 0) | rgb(122, 46, 34) | 7.42 | h 16 | 13px
- button `More actions for Olive Oil` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Olive Oil` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Milk` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Rice` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Beans` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Milk` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Honey` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Chopped Tomatoes in Rich Basil Sauce` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Tea` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Salt` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Vitamin C` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Olive Oil` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Flour` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
Design notes: List view: `13 packs` with exactly 13 rows (DOM count text + row count), headers ASSET / NAME / CATEGORY / USE BY / ADDED / ACTIONS in that order. Every CATEGORY cell reads `Uncategorized` (image + DOM): the seed classified assets through the expiry-tracker plugin, which does not set the core category the List column reads — observed, reported, unchanged. Long name wraps to two lines inside its 200px cell without widening the table; `ADDED` shows relative `4 min ago`; no sideways page scroll (1440=1440).

## Shot 04 — `04-list-light-375.png`
State: Catalog List, light, 375, all live rows. sha12 `2bfd015c04a7`, bytes 60651. Viewport width 375 (Emulation metrics, mobile=True).
Setup post-step result: `clicked-list`.
Title/count text: `13 packs`; cards `0`, table rows `13`; h1 `['Your things']` (h2 `[]`, h3 `[]`); perRow active `3`, grid columns `0`, density `List`.
Backgrounds: body `rgb(243, 242, 239)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `none`, first button `0px` (expected `0px`).
Scroll: document `375` vs `375` (expected equal); List's own region `table-scroll` 727 vs 327 (named separately).
Date lines: Same cells as 03 inside the 727-vs-327 scroll region (page 375=375): narrow style `19 Dec 2026`-style ink (15.32) / past wash (9.56) / `No date` muted (7.57) — see 02x re-read for the identical narrow rows.
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- button `Menu` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- input `Search your things` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- button `Gone (1)` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 18 | 13px
- button `All` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 29 | 15px
- button `Uncategorized` | rgba(0, 0, 0, 0) | rgb(95, 98, 107) | 5.44 | h 29 | 15px
- select `Sort` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 18 | 13px
- button `Photo grid` | rgba(0, 0, 0, 0) | rgb(95, 98, 107) | 5.44 | h 24 | 16px
- button `List` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 16px
- button `3` | rgb(25, 27, 34) | rgb(243, 242, 239) | 15.36 | h 44 | 13px
- button `4` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- a `Show them` | rgba(0, 0, 0, 0) | rgb(122, 46, 34) | 7.42 | h 16 | 13px
- button `More actions for Olive Oil` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Olive Oil` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Milk` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Rice` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Beans` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Milk` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Honey` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Chopped Tomatoes in Rich Basil Sauce` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Tea` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Salt` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Vitamin C` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Olive Oil` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `More actions for Flour` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
Design notes: Same 13 rows at 375; the table keeps its width inside its own scroll region (`table-scroll` 727 vs 327, named separately) while the page stays 375=375 — so the CATEGORY header is cut mid-word (`CATEGC…`, image) until scrolled. No scroll affordance hints the region scrolls; the long name still wraps two lines. Chrome controls (Menu 30, search 30, pills ~29, density 24, sort 18) sit under 44px in the image — pre-existing shell chrome, named; review/catalog action controls are 44.

## Shot 05 — `05-add-light-1440.png`
State: Add page, light, 1440, name Honey + kind Food & beverages + Use by filled, not submitted. sha12 `02c104bce7f5`, bytes 62096. Viewport width 1440 (Emulation metrics, mobile=False).
Setup post-step result: `filled:Honey+food_beverages+2027-06-20`.
Title/count text: `none`; cards `0`, table rows `0`; h1 `['Add an item']` (h2 `[]`, h3 `[]`); perRow active `none`, grid columns `0`, density `none`.
Backgrounds: body `rgb(243, 242, 239)`; wrapper `none` = `n/a`.
Corners: panel/card `none`, first button `0px` (expected `0px`).
Scroll: document `1440` vs `1440` (expected equal).
Date lines: No rendered date line (form not submitted); Use by input value `2027-06-20` (DOM post=filled:Honey+food_beverages+2027-06-20; re-read value identical), ink on paper 15.36 at 16px, height 40.
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- a `Catalog` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Pantry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Capture` | rgb(25, 27, 34) | rgb(243, 242, 239) | 15.36 | h 28 | 13px
- a `Inbox, 2 open review tasks` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Planning` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Chat` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Analytics` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Expiry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Settings` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- button `Add several from photos` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 26 | 13px
- input `Honey` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 38 | 16px
- select `Choose a kind Food & beverages Medicine/pharma Cosmetics/personal care` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 36 | 13px
- input `Use by` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 40 | 16px
- input `` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 38 | 16px
- input `pcs, kg…` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 38 | 16px
- input `new, used…` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 38 | 16px
- input `` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 1 | 13px
- input `` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 1 | 13px
- button `Add to catalog` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 40 | 16px
Design notes: `Add an item` heading with `Add several from photos` directly under it, kind select offering the catalog kinds (`Choose a kind`, `Food & beverages`, `Medicine/pharma`, …), and the `Use by` row rendered because `food_beverages` is date-capable — the SG-347 additions, all proven by the DOM (nameValue `Honey`, kindValue `food_beverages`, date value `2027-06-20`, not submitted). The date input displays `06/20/2027` (image: US browser locale) while the DOM value is ISO `2027-06-20` and `innerText` carries no ISO stamp — same locale split SG-340 named. Add-page fields keep soft 6px corners in the image (submit `Add to catalog`, inputs) against the square review/catalog surfaces; `Add several` (26px) and `Add to catalog` (40px) sit under 44px (DOM) — named, pre-existing SG-347 sizing, not the SG-356 review controls.

## Shot 06 — `06-add-dark-375.png`
State: Add page, dark, 375, empty. sha12 `f4930a21e630`, bytes 44379. Viewport width 375 (Emulation metrics, mobile=True).
Title/count text: `none`; cards `0`, table rows `0`; h1 `['Add an item']` (h2 `[]`, h3 `[]`); perRow active `none`, grid columns `0`, density `none`.
Backgrounds: body `rgb(18, 20, 25)`; wrapper `none` = `n/a`.
Corners: panel/card `none`, first button `0px` (expected `0px`).
Scroll: document `375` vs `375` (expected equal).
Date lines: No date lines: empty form with kind unchosen renders no `Use by` row (correct conditional); nothing date-like in text.
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(232, 234, 240) | 15.32 | h 24 | 20px
- button `Menu` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 30 | 13px
- button `Switch to light theme` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 32 | 13px
- a `Add item` | rgb(185, 199, 232) | rgb(18, 20, 25) | 10.88 | h 44 | 13px
- button `Add several from photos` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 26 | 13px
- input `e.g. Hammer` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 38 | 16px
- select `Choose a kind Food & beverages Medicine/pharma Cosmetics/personal care` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 36 | 13px
- input `` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 38 | 16px
- input `pcs, kg…` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 38 | 16px
- input `new, used…` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 38 | 16px
- input `` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 1 | 13px
- input `` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 1 | 13px
- button `Add to catalog` | rgb(185, 199, 232) | rgb(18, 20, 25) | 10.88 | h 40 | 16px
Design notes: Empty dark form: name blank, kind `Choose a kind`, no `Use by` row until a dated kind is chosen (correct conditional — DOM shows no date input). Phone defects visible in the image: the header `Add item` button wraps to two lines (`Add`/`item`); `Add several from photos` is 26px, inputs 38px, `Add to catalog` 40px (DOM heights) — all under 44. No clipping otherwise (375=375); hint texts (`Leave it blank…`, `up to 20 MiB per file`) read 13px; the two 1×1 file inputs are visually hidden (image shows no trace).

## Shot 07 — `07-review-new-light-1440.png`
State: Review new-item (Dragonfruit) pending, light, 1440. sha12 `d3ca29dcddb6`, bytes 37013. Viewport width 1440 (Emulation metrics, mobile=False).
Title/count text: `none`; cards `0`, table rows `0`; h1 `['Check this item']` (h2 `[]`, h3 `['What we read', 'Photo']`); perRow active `none`, grid columns `0`, density `none`.
Review labels in `What we read`: ['Name', 'Use by', 'Lot'] (expected no `Kind of item`, no `Status`); `Confidence:` text: none (no match in innerText).
Backgrounds: body `rgb(243, 242, 239)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `0px`, first button `0px` (expected `0px`).
Scroll: document `1440` vs `1440` (expected equal).
Date lines: Use by input value `2027-06-20` (candidate API fields at shot time; committed since — value from shot-session API + shot-time DOM control entry label `Use by`), ink on paper 15.36 at 16px, height 44.
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- a `Catalog` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Pantry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Capture` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Inbox, 2 open review tasks` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Planning` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Chat` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Analytics` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Expiry` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- a `Settings` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- a `← Back to inbox` | rgba(0, 0, 0, 0) | rgb(31, 42, 68) | 12.74 | h 20 | 16px
- input `Name` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Use by` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Lot` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `Accept` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- button `Save edits` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `Hold / Unknown` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `Reject` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
Design notes: One `h1` (`Check this item`), `What we read` labels exactly `Name`, `Use by`, `Lot` — no `Kind of item`, no `Status` — and no `Confidence:` text anywhere (DOM + image); Use by input `2027-06-20` at 15.36. Buttons `Accept` (12.74 on navy), `Save edits`, `Hold / Unknown`, `Reject` all 44px (DOM + image); card and button corners 0px; photo is the solid-green 48px test upload (stand-in, named). `Hold / Unknown` carries capital-U `Unknown`, but the forbidden scan is case-sensitive `unknown` and records zero hits — quoted, not hidden.

## Shot 08 — `08-review-new-light-375.png`
State: Review new-item (Dragonfruit) pending, light, 375. sha12 `942ca3cf0539`, bytes 28277. Viewport width 375 (Emulation metrics, mobile=True).
Title/count text: `none`; cards `0`, table rows `0`; h1 `['Check this item']` (h2 `[]`, h3 `['What we read', 'Photo']`); perRow active `none`, grid columns `0`, density `none`.
Review labels in `What we read`: ['Name', 'Use by', 'Lot'] (expected no `Kind of item`, no `Status`); `Confidence:` text: none (no match in innerText).
Backgrounds: body `rgb(243, 242, 239)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `0px`, first button `0px` (expected `0px`).
Scroll: document `375` vs `375` (expected equal).
Date lines: Same as 07 (same candidate, same session values): Use by `2027-06-20`, 15.36, 16px, 44px tall.
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- button `Menu` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- a `← Back to inbox` | rgba(0, 0, 0, 0) | rgb(31, 42, 68) | 12.74 | h 20 | 16px
- input `Name` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Use by` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Lot` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `Accept` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- button `Save edits` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `Hold / Unknown` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `Reject` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
Design notes: Same pending card stacked at 375: `Reject` wraps to its own row inside the flex row (image) without clipping anything (375=375); minimum font 13px; all review action controls 44px (DOM). The header `Add item` button wraps two lines here too (image) — the same phone-header crowding as 06. Otherwise identical proofs to 07 (one h1, 3 labels, no Confidence, square corners); the green evidence square is left-aligned and small but legible.

## Shot 09 — `09-review-dup-light-375.png`
State: Review duplicate (Olive Oil) pending, light, 375, three choices in view. sha12 `14ea32ccddc3`, bytes 40344. Viewport width 375 (Emulation metrics, mobile=True).
Setup post-step result: `scrolled-choices`.
Title/count text: `none`; cards `0`, table rows `0`; h1 `['Check this item']` (h2 `[]`, h3 `['What we read', 'Photo']`); perRow active `none`, grid columns `0`, density `none`.
Review labels in `What we read`: ['Name', 'Use by', 'Lot'] (expected no `Kind of item`, no `Status`); `Confidence:` text: none (no match in innerText).
Backgrounds: body `rgb(243, 242, 239)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `0px`, first button `0px` (expected `0px`).
Scroll: document `375` vs `375` (expected equal).
Date lines: Use by input `2031-02-03` (live re-read, candidate still pending), ink on paper 15.36 at 16px, height 44.
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- button `Menu` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- a `← Back to inbox` | rgba(0, 0, 0, 0) | rgb(31, 42, 68) | 12.74 | h 20 | 16px
- button `It's another pack` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- button `It's the same pack` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `Decide later` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- input `Name` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Use by` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Lot` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `Reject` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
Design notes: Duplicate card: alert `This may already be in your catalog` + `This photo matches Olive Oil (use by 28 Nov 2026).` with `dedup_matches=[{type: duplicate_of_asset, asset Olive Oil}]` (API), and the three choices `It's another pack` / `It's the same pack` / `Decide later` all in the 900px viewport (rects y 264/264/316, heights 44, inView true — DOM + image). Photo shown is the matched Olive Oil bottle itself (same evidence id reused, image) — the strongest duplicate proof; Accept/Save/Hold correctly absent on a duplicate (only `Reject` besides the choices). Use by input `2031-02-03` at 15.36; no `Confidence:`, one h1, 0px corners.

## Shot 10 — `10-review-blocked-light-375.png`
State: Review blocked (Kiwi) pending, light, 375. sha12 `7e9c17ff53b7`, bytes 31114. Viewport width 375 (Emulation metrics, mobile=True).
Title/count text: `none`; cards `0`, table rows `0`; h1 `['Check this item']` (h2 `[]`, h3 `['What we read', 'Photo']`); perRow active `none`, grid columns `0`, density `none`.
Review labels in `What we read`: ['Name', 'Use by', 'Lot'] (expected no `Kind of item`, no `Status`); `Confidence:` text: none (no match in innerText).
Backgrounds: body `rgb(243, 242, 239)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `0px`, first button `0px` (expected `0px`).
Scroll: document `375` vs `375` (expected equal).
Date lines: Use by input `2027-04-02` (live re-read, candidate still pending/blocked), ink on paper 15.36 at 16px, height 44.
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(25, 27, 34) | 15.36 | h 24 | 20px
- button `Menu` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 30 | 13px
- button `Switch to dark theme` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 32 | 13px
- a `Add item` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px
- a `← Back to inbox` | rgba(0, 0, 0, 0) | rgb(31, 42, 68) | 12.74 | h 20 | 16px
- input `Name` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Use by` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- input `Lot` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 16px
- button `Accept` | rgb(31, 42, 68) | rgb(243, 242, 239) | 12.74 | h 44 | 13px | DISABLED
- button `Save edits` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `Hold / Unknown` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- button `Reject` | rgb(243, 242, 239) | rgb(25, 27, 34) | 15.36 | h 44 | 13px
- a `Inbox` | rgba(0, 0, 0, 0) | rgb(31, 42, 68) | 13.67 | h 20 | 16px
Design notes: Blocked state reached: `Accept` rendered greyed AND `disabled: true` (DOM + image) with `Finish checking this item in the Inbox first.` plus the `Inbox` link (ratio 13.67) — the SG-356 G4d sentence. Use by `2027-04-02` at 15.36; one h1; labels Name/Use by/Lot; the open non-exempt review task row exists in the scratch DB (`blocking_review_task_ids` non-empty, API). Same phone-header `Add item` wrap as 06/08 (image); no other crowding, 375=375, fonts ≥13px.

## Shot 11 — `11-review-committed-dark-375.png`
State: Review committed (Dragonfruit, after Accept on 07's candidate), dark, 375. sha12 `d51464c3a61a`, bytes 21842. Viewport width 375 (Emulation metrics, mobile=True).
Commit step: `clicked-accept`; API read-back: state `accepted`, asset_id `01a2282c-7bd1-7ea2-8279-2474ad95fddf`, asset name `Dragonfruit`, status `ACTIVE`.
Title/count text: `none`; cards `0`, table rows `0`; h1 `['In your catalog']` (h2 `[]`, h3 `[]`); perRow active `none`, grid columns `0`, density `none`.
Review labels in `What we read`: None (expected no `Kind of item`, no `Status`); `Confidence:` text: none (no match in innerText).
Backgrounds: body `rgb(18, 20, 25)`; wrapper `[data-testid="page-container"]` = `rgba(0, 0, 0, 0)`.
Corners: panel/card `none`, first button `0px` (expected `0px`).
Scroll: document `375` vs `375` (expected equal).
Date lines: No date lines on the committed view (DOM + image: panel holds only the finished sentence and `Open item`).
Controls (label | bg | fg | ratio | h | fs | disabled):
- a `StorageGenie` | rgba(0, 0, 0, 0) | rgb(232, 234, 240) | 15.32 | h 24 | 20px
- button `Menu` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 30 | 13px
- button `Switch to light theme` | rgb(18, 20, 25) | rgb(232, 234, 240) | 15.32 | h 32 | 13px
- a `Add item` | rgb(185, 199, 232) | rgb(18, 20, 25) | 10.88 | h 44 | 13px
- a `← Back to inbox` | rgba(0, 0, 0, 0) | rgb(185, 199, 232) | 10.88 | h 20 | 16px
- a `Open item` | rgba(0, 0, 0, 0) | rgb(185, 199, 232) | 9.96 | h 20 | 16px
Design notes: Committed after the one scratch-only write (`clicked-accept`): single `h1` `In your catalog` with `This suggestion is already an item. Decisions are finished — nothing left to accept or edit here.` + `Open item` link (image + DOM). API read-back: candidate state `accepted`, `asset_id` set, created asset `Dragonfruit` with status `ACTIVE` — quoted. Dark surface `rgb(18, 20, 25)` with the faint tile wash behind the panel (image shows a subtle panel edge); no date lines on the committed view; page mostly empty below the panel, which is the product's committed state, reported as seen.

