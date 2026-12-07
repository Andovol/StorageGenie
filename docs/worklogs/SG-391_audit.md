# SG-391 audit — deploy rider: the catalog's `asset_kind` reads are served (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** One build and one recreate, state S1, healthy at +4 s, restart count 0, rollback not used. The runtime diff is the derived set (`assets.py`, `effective_kind.py`; test files appear only because the image ships `tests/`, as named). `static/` is identical. The served hashes `a4968e1a…` and `24fe65ec…` equal my own `git show 0c3f0743:<file> | sha256sum` of both files. The catalog before and after is equal: kind `dairy=2, food_beverages=1, meat=2, medicine=1, unknown=1`, and `category=food_beverages` has 1 item. The census has 31 names, every count identical, and the schema head is unchanged. Engine time was 218 s (13:43:20Z–13:46:58Z) against ≈250 s expected. Receipt `published_head=yes`.

`slowest_waste`: none.
