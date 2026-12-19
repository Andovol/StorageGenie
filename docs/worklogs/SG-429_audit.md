# SG-429 audit — deploy rider: only what the Wardrobe made is hidden, served with the switch off (Muse Ember 1.1, xhigh)

**Verdict: 98, no flag.** Engine **144 s by the wrapper** (10:44:21Z–10:46:45Z), 99 s by the builder's stamps, against ≈200 s expected. State **S1**, no rollback; restart count 0.

**The first launch was refused** (`dirty_unattributable`), nothing ran: `test_sg409_exif_thumbnail.py` wrote into the repository's `output/SG-409-scratch/` during SG-428's full gate (I125). Relaunched with `--quarantine`; the leftovers are kept at `refs/quarantine/flag-SG-429-20261219T104419Z`. The packet was extended to fix the test's folder, so the cause is gone.

**Checked by me, not taken from the report:**
- The diff since `1f9f2ec5`: the two named test lines and three `SG-429*` files, nothing else.
- The six backend files I derived before the dispatch equal the measured runtime diff; `static/` identical in every file.
- Pre-state `75c12edf` / `c1aae768` matches the SG-427 release record; after `bbc4de0d019c` / `0d4895169ff7`, tagged `release-sg429`.
- The SG-427 and SG-429 census files: the counts of the main tables compared side by side, equal.
- All seven live items still answer by their address (200, before and after), the risk this change carried.

**Deductions (−2, coder):** asked for one fact per line and no paragraph over three lines; the report has paragraphs of ten and more.

`slowest_waste`: the refused launch and its diagnosis, 46 s of engine time. `remaining`: none.
