# SG-428 audit — only what the Wardrobe made is hidden, on every item route (Muse Ember 1.1, xhigh)

**Verdict: 97, no flag.** Engine **330 s by the wrapper** (10:32:33Z–10:38:03Z), 289 s by the builder's stamps, against ≈450 s expected. Its own verdict is `STOPPED` on one old test, as the packet ordered; the cause is the packet's, not the code's.

**The one gate failure is mine.** `backend/tests/test_sg098_enrich_endpoint.py:167` asserts the literal text of `main.py`'s include line for the enrich router. The packet told the builder to change that line and also said "expected old-test changes: none". The builder reported it and did not touch the test, which was right. The rider SG-429 corrects that one assertion before it builds.

**Checked by me, beyond the report:**

| Check | Result |
|---|---|
| The whole backend diff, read | as specified: one condition, used by the list, the chat and the route check; no stored data changes |
| My own reproduction, the same script as before the fix, switch off | *shoes*, *accessory*, *top*: **now in the catalog** (before: missing) |
| Every backend test file that names the changed functions, `/v1/assets`, the export or a router, on this computer | 392 passed, 1 failed: the same line. `test_phase1_e2e.py` left out, a package is missing here; the server's gate ran it |
| The live server starts `app.server:app`, not `app.main:app` | it serves the same app object, so the rule applies there |

**I123 and I101: resolved in code**; live after the rider. The route walk takes all 24 item routes from the running app, so a route added later without the check fails the test.

**Deductions (−3):** −2 packet (the missed old test) · −1 coder: several report lines run to four or five clauses each.

`slowest_waste`: none. `remaining`: none.
