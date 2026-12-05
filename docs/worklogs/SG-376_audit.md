# SG-376 audit — P1 restore drill end to end (Muse 1.3 Contributor, xhigh)

**Verdict: 96, no flag. P1 passes on synthetic data: seeded through the API (server A), server stopped before backup, backup + restore into an empty place B, server booted on B; manifest A vs B empty across every section (counts 7/43/8/7/19); app-level read R0 = R1 byte-equal (sha256 `cce1ed0c…`); a flipped photo byte named only that file in (e)+(e2); `/data/db` passed as a source is refused with `STOP` before any open (the packet's own check). Drill tests 15 passed twice; no code change. 527 s. No live-path listing (grep of every SG-376 log and the report).**

No issues.
