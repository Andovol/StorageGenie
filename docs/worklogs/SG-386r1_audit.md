# SG-386r1 audit — rerun of the live asset_kind rider (Terra 6.1, medium)

**Verdict: 45, flag `coder`.** G0–G2 passed in ~89 s (build ok; runtime diff equals the derived set, 15 paths incl. `tests/`; `static/` identical); then a voluntary stop before G3 that the run itself says *"does not meet the packet's restriction on allowed stops"*. `SG-386r1 --debug`: STAGE Coder, cause a voluntary stop, no tool error, `dirty=no`, receipt published. Nothing live touched. Side effect: the build moved `storagegenie-backend:latest` to `51e7037f…`; the running container stays on `81b56ebd…` (`release-sg382`) — a plain recreate before the migration would start new code on the old schema (I86). Hash pairs not retained (A4 short).

Next: the owner's D61 (which model runs the rider).
