# Packet lessons — read before writing or dispatching a packet

Moved out of `STATE.md` at the 2026-12-18 close; the original wording is `git show 5a759d78:STATE.md`. The shared guide is `.rules-cache/PACKET.md`; these are this project's own. Copy the contract line and the preflight block from the last packet.

**Lane and environment**
- Never push to `automation` while a dispatch is in flight (SG-321).
- Scratch only under `output/<ID>-scratch/`, never `/tmp`; removed by exact path before the report (leftovers cause `dirty_unattributable`). Backend preflights set `PYTEST_ADDOPTS="--basetemp=$PWD/output/<ID>-scratch/pytest"` (SG-322).
- Environment values as a literal block; `date +%s` per phase.
- Give the build command literally from the repo root (SG-347/348 wrote `frontend/output/`). **Vitest and eslint run from `frontend/`** (SG-420). Never write "every command from the repository root" beside a gate that starts `cd backend`: name the exception (SG-399 lost ≈440 s).
- Authorise `frontend/node_modules/.bin/<tool>` beside `npx` (absent on the lane for SG-418).
- Scratch apps set `VITE_API_BASE` (the default is live 8003) and start servers in the background.
- Packets that import the app set `DATABASE_URL`/`STORAGE_ROOT` first; tests use the `get_db` override pattern (`test_asset_facets.py:~37-54`).
- Full-suite runs use a tool timeout equal to the hang bound (SG-390 lost 240 s to two 120 s kills).
- The lane's ID pattern refuses letters after the number (`SG-389a` → `bad_id`, I89); a rerun of a finished ID takes a suffix (`SG-301r1`) and `--quarantine`.
- A run lost to the provider with a clean tree is retried by `<ID> … --force` after `<ID> --debug` says *retry as is* (SG-337). `--debug` cannot diagnose a dead default model (SG-422, 2026-12-18).
- `packet_check.sh` and `dispatch_preflight.sh` need templates: `LAUNCHER_REPORT_PATH='docs/worklogs/<ID>_report.md'` (literal `<ID>`, I76) and `LAUNCHER_PACKET_PATH='docs/packets/<ID>-<name>.md'`. Since 0.79.2 the preflight answers HOLD on `lane_idle`: send `<last ID> --status`, then run it again with `--lane-confirmed-idle`.
- The local browser audit: Instrument Sans is not in this computer's `node_modules`, so vite runs on a scratch config that points the font at an empty file; text widths are then the system font's (SG-434).
- A toggle button's packet names its pressed look; `aria-pressed` alone shows nothing on screen (SG-434, I133).
- The dispatch call: `ssh -i ~/.ssh/storagegenie-architect-dispatch -p 2222 -o BatchMode=yes -o ServerAliveInterval=60 andrei@87.106.66.242 "<ID> coder=opencode model=<m> effort=<e>"`, backgrounded, cap 2220 s.

**Live data and deploys**
- Never `find /data …` or any listing of live data as proof of absence (I72): carry that line in every packet near live data.
- Riders derive the runtime set over `backend/` minus `alembic`, name any probe command, read logs by named lines only (W10), tag the image `storagegenie-backend:release-<slice>`, never probe rights on a real object.
- A census enumerates `type IN ('table','view')` from `sqlite_master` and diffs the name list against the previous rider's (I52).
- A live-write packet never asserts an exact count from a summary facet; measure it read-only first (SG-396). Live items are test data (D68): a per-item stop is resolved inside the approved intent and reported.
- Read-only checks of WAL databases go on copies (SG-295).
- A packet that adds a migration carries `PG-SC-11`: grep `backend/` for the old head literal, `head`, `[-1]`, `latest`; name each pin as an expected update (I81).

**Tests**
- A screen test is fed the shape the API really sends (SG-322). A test of an existing page goes in its own file, so its FAIL is an assertion, not an import (SG-416 T12).
- Never ask for FAIL-on-base from a file the scope forbids changing.
- An old test failing because a behaviour was removed is `expected` only if the packet names that removal (SG-351); list the behaviours to keep when replacing a component.
- A packet that moves a read onto a derived table greps tests for direct writes of the source rows and names each as an expected fixture update (SG-389).
- A test spec checks every half of a goal (I49). A gate "fixed by waiting" in a test is read as a possible product race (I59).
- Compute a worked example before writing it (SG-356). A trial step that plants a difference says which side is wrong and what the fix must do (SG-345 C11).

**Screens**
- Name `frontend/src/theme/tokens.css` (there is no `DESIGN.md`). Say a layout value's axis in CSS terms (`gap: <row> <column>`, SG-330).
- Prove from the DOM every text pair (light and dark, 13 px floor), the page background and a button's font.
- A full build slice gets its screenshots as their own slice; shots at 375 and 1440; a 20-shot set is two slices; the packet says to re-read its design notes against each image (SG-333, SG-340).
- A scope ceiling includes the page a navigation lands on (SG-347).

**Size and report**
- A page rebuild plus its old-test alignment is two slices. Muse Spark broke the 1100 s stop five times (SG-271, SG-336, SG-371, SG-380, SG-409); no optional goal.
- A suite log keeps the failure list and summary only (SG-352 committed 10,640 lines).
- Packets carry literally `git push origin automation` and a hash-equality criterion. A report cannot hold its own commit's hash: ask for the G0 `HEAD`/`origin` pair and rely on the receipt note (SG-397/398).
- A packet renumbered by search is grepped for every old ID, lowercase file names included (I55).
- Second opinion: plant a probe file for Phase A blindness when the include/exclude lists change; a read-only lane review keeps only 200 lines, so keep review reports short.
- Each audit adds a row to `docs/coder-profiles.md`; model issues go to the owner and the desk (D25).
- Start scratch servers, Chrome and the driver with `setsid nohup … < /dev/null &`: SG-424's frontend died with the tool call that launched it (188 s).
- A shots packet asks, per picture, whether the whole framed subject is visible and whether it looks soft, and per row of controls, whether its edges line up (SG-424 missed all three in its own images).
- A screen packet carries every part of the approved mockup as a numbered row, built or deliberately not (I117: W-d's packets did not, and nine of nine points differ).
- Before writing "expected old-test changes: none", grep the tests for the literal text of every line the packet changes, not only for function names: some tests read a source file and pin a line (`test_sg098_enrich_endpoint.py:167`, SG-428).
- A refused dispatch (`result=reject reason=dirty_unattributable`) still exits 0 and wakes the session: read its last lines before `--status` or `--debug`. Cause on 2026-12-19: `test_sg409_exif_thumbnail.py` wrote into `output/SG-409-scratch/` on every full backend gate (SG-428); fixed in SG-429. A test never writes inside the repository: `tempfile.mkdtemp`.
- A grid track that holds text is written `minmax(0, 1fr)`, never a bare `1fr`, which does not shrink below its content: one long word widened the phone page from 375 to 521 px (SG-430, I127). jsdom cannot show it; the audit measures a new screen in a browser at 375 px with one 50-letter name.
- When a packet changes a heading, search the tests for its text in every file, the neighbouring pages' tests included: `sg416` T12 pins the gallery's heading (I126).
- `position: sticky` needs a parent taller than the sticking element: never `align-items: start` on the grid around it (SG-432, I131). An outline on a card that holds a photo is an overlay span, not an inset `box-shadow`, which is painted under the photo (I132, the packet's own words).
- A packet that asks for something *centred in* an element names the wrapper and says which neighbours stand outside it: SG-436's framed photo, its sentence and its buttons became one flex row (I139). jsdom passes such a page; only the browser audit shows it.
- A label or button that opens a file dialog has no press handler that re-renders its own input away: the chosen file then arrives nowhere (SG-436, I140). When a packet moves an input into a label, it lists the handlers that stay behind.
