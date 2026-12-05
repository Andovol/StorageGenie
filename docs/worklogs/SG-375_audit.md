# SG-375 audit — P1 synthetic seeder (Muse 1.3 Contributor, xhigh)

**Verdict: 85, flag (sensitive-surface rule). `backend/scripts/drill_seed.py` seeds synthetic data through the app API with zero network (a schema-valid `ScriptedProvider`; the default fake's payload is schema-invalid by design — premise refined and named); T1–T3 FAIL then PASS twice; backend 838 passed. New files only, no app code. 777 s.**

| ID | Finding | Status |
|---|---|---|
| I72 | **Rule breach on a sensitive surface:** as proof that the live store was not touched, the builder ran `find /data -newer …` on the server. The packet says the live database and photo store are *"never opened, listed, hashed or copied"*; `find` lists. Read-only metadata; whether `/data` exists on the host (it is the container's mount path) is `UNVERIFIED`; the report says it showed nothing. No content read, nothing written | OPEN — reported to the owner (sensitive surface); SG-376's packet now forbids any proof-of-absence command on a live path |

Deduction: −15 — a stated sensitive-surface rule broken, however harmlessly.
