# SG-364 — Stage C tail: the header fits a phone, the add page is square and tappable, dates speak the app's words, the List shows it scrolls, the item page says each thing once at 13 px

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full suites run, and **old tests that now fail are listed, not fixed** — SG-365 aligns them. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; otherwise it is `unexpected`.** Removals this packet names: the *Use it up* heading (G5), the per-line *You entered · Kept* text under *Details* (G6), the empty Evidence link (G8). **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: temporary databases only** — test databases. No live database read or write. **No migration**, **no backend change**: frontend only; a fix that needs the backend is a STOP for that item (report it, do the rest).
**Restart: none.** No deploy; SG-365 gates it, a rider follows.
**Provider: none.** No key, no `.env`, no spend.

**Contract:** recorded `0.70.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Second opinion:** none — these are audited defects with one plain fix each, no design choice (`SECOND_OPINION.md` T3 not met).

**Approval:** stage C (*"d14 ok"*, L3); owner 2026-12-02: *"Meanwhile: the tail slice for I44–I51 (packet from SG-358/SG-359 audits), its gate slice and a rider"*. Findings: `docs/worklogs/SG-358_audit.md` (I44–I47), `docs/worklogs/SG-359_audit.md` (I48–I51).

**Screens:** this lane's builders run no browser. Name these states with how a browser reaches each, for the shots that follow: (s15) any non-catalog page header at 375, (s16) the add page at 375, (s17) a pending review card with a *Use by* date, (s18) List view at 375, (s19) the item page *More* section, (s20) the item page *Details* and *Evidence* on dark.

## Why this exists

Hypotheses (`PB-1` — establish each from the code):

- **I44:** at 375 the header *Add item* wraps to two lines on every page but the catalog. Two headers exist: `frontend/src/components/shell/AppHeader.tsx:~78-100` (label in `.sg-import-label`) and the legacy nav `frontend/src/App.tsx:~151-175`; which one renders outside the catalog is the first thing to establish.
- **I45:** the add form's inputs and drop zone keep rounded corners (`frontend/src/components/AssetForm.tsx:~270, 295, 303, 307, 311` `borderRadius: 6`, drop zone `:~326` `8`, `:~391`, submit `:~428`); *Add to catalog* is ~40 px tall at 375 (`:~428`, `padding: "10px 16px"`, no `minHeight`); *Add several from photos* is ~26 px (`frontend/src/routes/CapturePage.tsx:~57`).
- **I46:** native date inputs show the browser's order (`06/20/2027`) with no app words beside them on the add page (`AssetForm.tsx:~290`) and the review card (`frontend/src/components/CandidateCard.tsx:~131`, `type={isUseBy ? "date" : undefined}`). The item page already shows the words beside its date input: `frontend/src/routes/AssetDetailPage.tsx:~719` (`formatUseByDate(dateDraft) || "No date"`) and `:~756` (`data-testid="pack-date-words"`).
- **I47:** the List at 375 cuts the CATEGORY header until scrolled, with no sign the table scrolls (`frontend/src/components/catalog/ProductGrid.tsx:~124-135`, `data-testid="table-scroll"`, `overflowX: "auto"`).
- **I48:** *More* keeps a lone `<h3>Use it up</h3>` (`AssetDetailPage.tsx:~1684-1685`) over *Edit name and amount*; SG-351 removed its buttons, not its heading.
- **I49:** *Details* prints *You entered · Kept* under every statement (`AssetDetailPage.tsx:~351` source words; render near `:~1825`), the repetition I11 removed from the review card.
- **I50:** 12 px text: the *Date type* label (`AssetDetailPage.tsx:~760`, `:~768`) and Details' muted lines (`:~1825`) — under the 13 px floor.
- **I51:** an empty, unstyled link in the Evidence area on dark, contrast ratio 1.96 (`AssetDetailPage.tsx:~1775-1776` → `frontend/src/components/EvidenceGallery.tsx:~20-22`, an `<a>` with no visible text when the file has no name or image).

## Goals

| ID | Change |
|---|---|
| **G1** | **I44 — the header button fits.** At 375 *Add item* stays on one line on every page that shows it (`white-space: nowrap` and/or hiding the icon or label under a width — say which); still ≥ 44 px tall, still named *Add item* to assistive tech. The catalog header must not regress. |
| **G2** | **I45 — the add page is square and tappable.** Every `borderRadius` on `AssetForm.tsx` and the *Add several from photos* control becomes `0`. At 375, *Add to catalog* and *Add several from photos* declare `minHeight: 44`. |
| **G3** | **I46 — dates in the app's words.** Beside each date input on the add page and the review card, show the same words the item page shows (`formatUseByDate`, *No date* when empty), muted, 13 px, updating as the date changes. The input's value and every payload stay `YYYY-MM-DD`, unchanged. |
| **G4** | **I47 — the List says it scrolls.** When the table is wider than its region, show a visible cue (a right-edge fade or a one-line *Swipe for more* note — say which and why) that disappears when scrolled to the end or when nothing overflows. Keyboard users can still scroll the region (it keeps or gains `tabIndex={0}`). |
| **G5** | **I48 — no lone heading.** Remove the *Use it up* heading (and its section label if it labels only the edit button); *Edit name and amount* stays and keeps its place. |
| **G6** | **I49 — Details says the source once.** Drop the per-line *You entered · Kept* text under each *Details* statement. Lines whose source is **not** the user (read from a photo, proposed, imported) keep a short source word, 13 px. Pass example: three user-entered lines → no *You entered* text. Stop example: an imported line losing its source word. |
| **G7** | **I50 — 13 px floor.** *Date type* label and its select, and Details' muted lines, become 13 px. Grep `AssetDetailPage.tsx` for any remaining `fontSize: 12` or `11` and list each with what you did. |
| **G8** | **I51 — no empty link.** An Evidence entry renders a link only with visible text (file name, else *Photo* / *File*), styled with the theme's link colour, contrast ≥ 4.5 : 1 on light and dark (name the two token pairs and the computed ratios from `tokens.css`). |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-364-scratch/docker-config output/SG-364-scratch/logs output/SG-364-scratch/pytest
export DOCKER_CONFIG="$PWD/output/SG-364-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-364/docker.sock"
export PATH="$PWD/backend/venv/bin:$PATH"
export TMPDIR="$PWD/output/SG-364-scratch"
export PYTEST_ADDOPTS="--basetemp=$PWD/output/SG-364-scratch/pytest"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-364/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
```

Health 200 at start and end. **`date +%s` at the start of every step.** **Every file you write outside tracked paths goes under `output/SG-364-scratch/`.** **Never `/tmp`, for anything.** **Run every command from the repository root.** Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-364-scratch/build"`. `output/` itself and `output/dispatch` never touched; no `frontend/output/`. **No server is started.**

## G1–G8 — The change, tests first

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log names and first assertion to `docs/worklogs/SG-364_fail.log` and `SG-364_pass.log`. One new test file `frontend/src/sg363-stage-c-tail.sg363.test.tsx`, **fed the shapes the API really sends** (copy from `frontend/src/api/types.ts` and existing `*.sg356.test.tsx` / `AssetDetailPage` test mocks; SG-322 rule), asserting:

- **T-G1:** the header *Add item* link declares `whiteSpace: "nowrap"` (or the label is hidden under the breakpoint with the accessible name kept) and `minHeight` ≥ 44.
- **T-G2:** no element in the rendered add form declares a non-zero `borderRadius`; *Add to catalog* and *Add several from photos* declare `minHeight` ≥ 44.
- **T-G3:** add form: set the date to `2027-06-20` → the words `formatUseByDate("2027-06-20")` returns appear beside it; empty → *No date*. Review card with `expiry_date: "2027-06-20"` → same words; Accept still sends `"2027-06-20"`. **Compute the expected words by calling `formatUseByDate` in the test, never by hand.**
- **T-G4:** the table region carries the scroll cue element when `scrollWidth > clientWidth` (stub both) and not when equal; the region has `tabIndex` 0.
- **T-G5:** the item page renders no heading *Use it up*; *Edit name and amount* is present.
- **T-G6:** Details with three user-sourced statements shows no *You entered* text; an `extraction`-sourced statement still shows its source word.
- **T-G7:** the *Date type* label and Details' muted lines declare `fontSize` 13.
- **T-G8:** an evidence entry with no `original_filename` renders a link whose text is non-empty; none renders an empty `<a>`.

One commit per goal or one for all, message `SG-364 G<n>: …`. **Do not edit old tests in this slice.**

## G9 — The full gate, never skipped; old failures listed, not fixed

`eslint` (only the known `App.household-nav.test.tsx` error), `tsc`, the build into scratch (command above), `make frontend-test` (the whole suite), then `*sg363*` **twice**. Logs `docs/worklogs/SG-364_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only, never the full verbose run.** **For every old test that now fails: file, test name, first assertion, and one line — `expected: asserts the old behaviour (<which goal removed it>)` or `unexpected: <why>`.** An unexpected failure is a defect of this slice: fix the product code, not the test. Backend untouched, so `make backend-test` is not run — say so.

## Acceptance criteria

- **A1** — Preflight; health 200 start and end; phase seconds from stamps.
- **A2** — G1–G8 done with file and line; every wrong premise named (I44: which header renders where).
- **A3** — The new tests FAIL before, PASS after (twice); logs named.
- **A4** — Gate run with exact counts; every old failure listed with its expected/unexpected line naming the goal; zero unexpected failures.
- **A5** — Frontend files only; no backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database, stored files, host, provider, container or deploy bytes; no old test edited; `frontend/dist` untouched; **no `/tmp`**; no `frontend/output/`; tree clean except `output/`; scratch removed before the report.
- **A6** — `PB-3` vacuity: a failure would look like *Add item* on two lines, a rounded add-page corner, a 26 px or 40 px button, a date in browser order alone, a payload date not `YYYY-MM-DD`, a cut table with no cue, a lone *Use it up*, *You entered* under user lines, a 12 px label, an empty link, an old test edited. Say which you checked.
- **A7** — The screen states s15–s20 named with how a browser reaches each.
- **A8** — The last line is `Verification: PASS`, or `Verification: FAIL — <check>`. Old-test failures marked `expected` do not fail this slice.

## Scope ceiling

- **Frontend only:** `frontend/src/components/shell/AppHeader.tsx`, `frontend/src/App.tsx` (the *Add item* link only), `frontend/src/components/AssetForm.tsx`, `frontend/src/routes/CapturePage.tsx`, `frontend/src/components/CandidateCard.tsx`, `frontend/src/components/catalog/ProductGrid.tsx`, `frontend/src/routes/AssetDetailPage.tsx`, `frontend/src/components/EvidenceGallery.tsx`, `frontend/src/theme/tokens.css` (the header label, table cue and link rules only), new `*.sg363.test.tsx`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`).
- **Behaviours to keep:** the classify-then-date create order and its Idempotency-Key (`AssetForm.tsx`, SG-347); every review-card decision payload (Accept, *It's another pack*, *It's the same pack*, keyboard *a*); the item page's existing date words; the List's row action.
- **Authorised runtimes:** the preflight, the `make` frontend gate, tests, `eslint`, `tsc`, the build into scratch. No install, no server, no browser. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop, remove scratch, commit, write the report, publish.** **No optional goal.** Order G0, tests, G1, G2, G3, G5, G6, G7, G8, G4, then the gate. A stop leaves the rest `REMAINING`, named per goal.

## Report

Destination: `docs/worklogs/SG-364_report.md`. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD. Then elapsed and phase seconds; each change with file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; the s15–s20 list; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-364`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-364 | Report: docs/worklogs/SG-364_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; quote them. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**

The report's last line is `Verification: PASS`, or `Verification: FAIL — <check>`.
