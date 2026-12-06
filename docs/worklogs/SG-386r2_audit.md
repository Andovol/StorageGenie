# SG-386r2 audit — live asset_kind migration (Muse 1.3 Contributor, xhigh)

**Verdict: 97, no flag.** `Verification: PASS` in 319 s engine (18:46:52Z–18:52:11Z; ≈241 s G0→G5), every goal, S3 by the planned path, 37 s downtime, `release-sg386` on `dc03738b…`, receipt published.

| Claim | Evidence | Result |
|---|---|---|
| Rehearsal real, six steps | `SG-386r2_rehearsal.log:11-40` | step 1 objects_changed = table + index, counts equal, write path 0→1→0; step 2 damage landed (rc 99, ix absent), re-run moved rev to head with the index still absent (I84 confirmed); step 3 hash equal to backup |
| Runtime diff | report § G2, `SG-386r2_runtime_diff.txt` | 15 = derived 15; `static/` identical; no `.pyc` drift |
| Live migration | report § G4 | live `sqlite_master` identical to rehearsal step 1; counts equal; `asset_kind` 0 |
| After | report § G5 | health ×6, routes 200, startup clean, census = G3 + `asset_kind` |

**Packet defect (mine, −3):** G0 allowed only `STATE.md` and `docs/` since SG-387, and my D61 edit to `AGENTS.md` broke that literally. Muse read the clause's purpose (no code path changed), proved it with `git diff -- backend/ frontend/ docker-compose.yml Makefile` empty, and went on — right call, but a packet must not force one. Also found itself: a damaged copy needs its `-wal` (`os._exit` skips the close), or the check would show pre-damage state.

Architect probe of the public URL returned nginx 401 (auth in front): proves the host answers, not the app — the report's in-host checks are the evidence.

| ID | Issue | Status |
|---|---|---|
| I86 | `latest` ahead of the running image | RESOLVED — the serving image is `latest` |
| I84 | re-run after an interrupted migration skips the index | OPEN — measured in rehearsal step 2; a later code slice |
