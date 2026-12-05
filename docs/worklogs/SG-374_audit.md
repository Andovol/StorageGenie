# SG-374 audit — P1 drill guard + semantic manifest (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag. `backup_restore_drill.py` gains `--synthetic` with a deny-list checked first (`/data/db`, `/data/storage`, `<repo>/data`, `<repo>/backend/data`, docker volumes; path and `st_dev`/`st_ino`), an allow-list inside `output/` with no CLI override, `STOP:` before any open (T1 mocks `sqlite3.connect` and `Path.open`); the manifest covers sections (a)–(h) read-only; `compare_manifests` names section and key. Diff is additions only (511 + 384 lines, 0 removed) — old mode and the 8 old tests untouched. Backend 835 passed. 596 s.**

| Check | Finding | Status |
|---|---|---|
| Interim gate failure | `test_runbook_commands` failed once (the `required=True` literals); fixed in the script, not the test, and named | ok |
| Live paths | every DB/storage path under `output/SG-374-scratch`; none of the live paths opened (report §no-live) | ok — by the report's command list |
