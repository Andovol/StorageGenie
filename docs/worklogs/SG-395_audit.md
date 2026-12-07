# SG-395 audit — deploy rider: the food kind at source is served (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** One build and one recreate, state S1, healthy at ≈15 s, restart count 0, rollback not used. Runtime diff = the derived set (`candidates.py`, `repair_food_kind.py`) plus the two SG-394 test files the image ships; `static/` identical. Served hashes match my own `git show HEAD:<file> | sha256sum`: `candidates.py` `08fdf9de…`, `repair_food_kind.py` `07d759a0…`. The script was invoked only with `--print-production-command`. Catalog before = after (`dairy=2, food_beverages=1, meat=2, medicine=1, unknown=1`; food category 1). Census 31 names, every count identical. Engine ≈250 s window (dispatch 1796660096→1796660346) against ≈250 s expected.

`slowest_waste`: none.
