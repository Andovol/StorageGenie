# SG-387 audit — two head pins follow the scripts, green full gate (Muse 1.3 Contributor, xhigh)

**Verdict: 95, no flag.** Exactly the two named pins changed (6+/3-), the full gate is **849 passed, 0 failed, 2 deselected** (108 s), receipt published (`published_head=yes`). Engine 364 s (18:16:20Z–18:22:24Z) against ≈400 s expected. The deduction: the sg279 can-fail probe failed on a revision lookup (`Can't locate revision`), not on the revision assertion it guards — weaker proof than asked, still a FAIL that would differ without the fix.

## Checked by the Architect (direct reads, 2026-12-06)

| Claim | Check | Result |
|---|---|---|
| Only the named lines changed | `git show 6e4d57a9 -- backend/tests` | sg279: two `command.upgrade(config, NEW_HEAD)`; drill: `ScriptDirectory(BACKEND_DIR/alembic).get_heads()`, one head asserted, no literal — matches |
| Gate green | `SG-387_gate.log:41` | `849 passed, 2 deselected` — matches |
| No other pin | `SG-387_pins.md` | 64 hits classified; the other `upgrade(config, "head")` callers assert no revision — accepted on its classification |
| Lint | report line 65 | the two files clean; full `ruff` 18 errors, the same pre-existing set as SG-385 (parked) |

## Issues

| ID | Issue | Status |
|---|---|---|
| I81 | Two head pins red the gate | RESOLVED — this slice |
