# SG-393 audit — deploy rider: the one tie order is served (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** One build and one recreate, state S1, healthy at +7 s, restart count 0, rollback not used. The runtime diff is the derived set of 8 files (shipped tests named), and `static/` is identical. The served hashes match my own `git show 54f7f8f4:<file> | sha256sum` on three files, checked: `assets.py` `3e1b2c79…`, `expiry_tracker.py` `67c73395…`, `expiry_engine.py` `e5aa396b…`. 16 tie lines were counted in the served files. The catalog before and after is equal: kind `dairy=2, food_beverages=1, meat=2, medicine=1, unknown=1`, and `category=food_beverages` has 1 item. The census has 31 names, every count identical. Engine time was 246 s (13:59:44Z–14:03:50Z) against ≈250 s expected. Receipt `b508f0d2`.

`slowest_waste`: none.
