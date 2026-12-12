# SG-418 — W-d3a: one shared Wardrobe choice group — one Tab stop and arrow keys per group (I107), the colour in a square beside the label, never behind it (I109); the add page uses it

`PB-1`–`PB-6` bind (`CODER.md` §14). `PB-7` is not named: the full frontend suite runs here and is this slice's gate. **A test that fails because a behaviour was removed is `expected` only if this packet names that removal; this packet removes one: each option's own Tab stop (I107) — no existing test is expected to assert it; say so if one does.** **`lang/frontend.md` binds** (rendered UI, `PG-SC-16`; route `/wardrobe/add`, its Part / Main colour / Second colour groups); this repo has no `DESIGN.md` — the values are `frontend/src/theme/tokens.css` (Midnight), Instrument Sans, square corners; say so once. **Screenshots are not part of this slice** (W-e); component tests only.

**BASE REF: `origin/automation`.** The ref is what the packet requests; the commit it resolved to is what the report states back — two fields, never one.
**DATABASE: none.** No live database or stored file is read or written, not even read-only; every test runs in jsdom with a mocked `fetch`. **Never run `find /data …` or any listing of `/data` as proof of anything** (I72).
**Restart: none.** No deploy; a rider follows.
**Provider: none.** No key is read or printed, no `.env` is opened, **no spend**.

**Contract:** recorded `0.76.0` (`AGENTS.md`). **This lane denies reading the contract folder; do not try.** Your **own** contract's version line, as you received it, is the host evidence: echo it — **never the project file's line (`AGENTS.md`); if you received none, say exactly that.** A denial on that folder is expected and is not a STOP.

**Authority:** D49, D54 (design § Slices: W-d), D76, D77; plan `docs/plans/2026-12-11-w-d-slicing.md` (W-d3 row; split into W-d3a / W-d3b after SG418-A); reviews SG418-A/B. **The only allowed stops are the ones this packet names; every stop names the check that failed and the value observed.**

## Why this exists

The hidden add page `frontend/src/routes/WardrobeAddPage.tsx` has three choice groups — *Part* (`:365-382`), *Main colour* (`:384-401`), *Second colour* with *None* first (`:403-430`) — each a `role="radiogroup"` of `<button role="radio" aria-checked>` (premises: confirm the lines). Two open issues (SG-411 audit and SG-414 plan):
- **I107:** every option is its own Tab stop and there are no arrow keys — a keyboard user tabs through 6 parts and twice the palette.
- **I109:** the swatch puts the label text on the garment colour (`swatchStyle`, `:285-298`: `backgroundColor: paletteFill(slug)`, `color: hsl(var(--ink))`) — unreadable on dark fills.

W-d3b (next slice) adds gallery filters built from the same component; this slice builds it and moves the add page onto it, behaviour otherwise unchanged.

**The keyboard pattern (WAI-ARIA radio group; SG418-A agrees):** roving `tabIndex` — `0` on the checked option, or on the **first** option when none is checked; `-1` on every other. `ArrowRight`/`ArrowDown` → next, `ArrowLeft`/`ArrowUp` → previous, both **wrap**; `Home` → first, `End` → last; each of these **moves focus and selects** (calls `onChange`). `Space` and `Enter` select the focused option (for the case focus arrived by Tab with nothing checked) and call `preventDefault()` so the browser's own button click does not fire a second `onChange` (SG418-B). The arrow, `Home` and `End` keys also call `preventDefault()` (no page scroll). Click selects as today. Other keys do nothing (no `preventDefault` on Tab).

## Goals

| ID | Change |
|---|---|
| **G1** | **New `frontend/src/components/wardrobe/ChoiceGroup.tsx`**, exported `ChoiceGroup`: props `label: string` (the group's visible heading and its `aria-label`), `options: ReadonlyArray<{ value: string \| null; label: string; swatch?: string }>` (`swatch` a palette slug), `value: string \| null`, `onChange(value: string \| null)`, optional `style` for the outer wrapper. Renders `<div role="radiogroup" aria-label={label}>`, the heading `<div>` (13 px, as today), a wrapping flex row (`gap: 8`), and one `<button type="button" role="radio" aria-checked>` per option with the keyboard pattern above. **Every option looks like today's chip** (`chipStyle`, `WardrobeAddPage.tsx:273-283`: paper background, ink text, 1 px border, 44×44 minimum, 13 px, square corners) with class `sg-paper-control focus-ring`, **except the selected mark: bold + `boxShadow: inset 0 0 0 2px hsl(var(--link))`, never an inline `outline`** — today's inline selected outline overrides `.focus-ring:focus-visible`'s outline and hides keyboard focus on the selected option (SG418-B), and with roving focus the focused option is usually the selected one. **I109:** an option with `swatch` adds, **before** its text, an empty `<span aria-hidden="true">` 16×16 with `backgroundColor: paletteFill(swatch)` and `border: 1px solid hsl(var(--ink))` (so white and cream fills still show an edge on paper; SG418-B), `display: inline-block`, vertically centred, `marginRight: 6` — the button's own background stays the paper role, so the text is ink on paper. The button's text content is exactly the label (the span is empty), so `textContent.trim()` equals the label. Selection is shown by bold, outline and `aria-checked` — never colour alone. |
| **G2** | **The add page uses it** for the three groups: *Part* (`PARTS` from `parts.ts`, no swatch), *Main colour* (palette items, swatch = slug, label `paletteLabel`), *Second colour* (`{value: null, label: "None"}` first, then the palette with swatches). Same `aria-label`s (`Part`, `Main colour`, `Second colour`), same state setters, same layout spacing (`marginTop: 16` on the colour groups). Remove `chipStyle`/`swatchStyle` from the page **only if** nothing else on it uses them (say which). Every other behaviour of the page — upload, crop, size, wearer, name, save body, *Saved*, *Add another* focus, *See your clothes*, every error sentence — unchanged. |

## G0 — Preflight

Run exactly this, then `date +%s`:

```
mkdir -p output/SG-418-scratch/docker-config output/SG-418-scratch/logs
export DOCKER_CONFIG="$PWD/output/SG-418-scratch/docker-config"
export DOCKER_HOST="unix:///run/dispatch-storagegenie-SG-418/docker.sock"
export TMPDIR="$PWD/output/SG-418-scratch"
echo "$DOCKER_HOST"; ls -l /run/dispatch-storagegenie-SG-418/
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8003/v1/health
git rev-parse HEAD origin/automation
```

Health 200 at start and end (the only use of port 8003; the end probe is the same literal). **`date +%s` at the start of every goal, quoted.** **Every file you write outside tracked paths goes under `output/SG-418-scratch/`. Never `/tmp`, for anything.** Every command from the repository root. Build, literally, from the root: `npm --prefix frontend run build -- --outDir "$PWD/output/SG-418-scratch/build"`. `output/` itself and `output/dispatch` are never touched; no `frontend/output/`; `frontend/dist` untouched. **No server is started.** **Run every test command with your tool's timeout set to this packet's hang bound.**

## G7 — Tests first (FAIL), then the change (PASS)

**Write the tests first and run them (FAIL), then change the code and run them again (PASS)**; log the failure list and summary only to `docs/worklogs/SG-418_fail.log` and `SG-418_pass.log`. **Each new test lives in its own file by the code it covers** (SG-416 lesson: a test of an existing page placed in a file that imports a not-yet-existing module only "fails" by that import).

New `frontend/src/components/wardrobe/ChoiceGroup.sg418.test.tsx` — render `ChoiceGroup` inside a small stateful wrapper (`useState`) so selection is real; options `A`, `B`, `C` (and a swatch case):
- **T1** none checked → `A` has `tabIndex` 0, `B` and `C` −1; after selecting `B` → `B` 0, others −1 (exactly one 0 per group in both states).
- **T2** focus `B` checked, `ArrowRight` → `C` checked and `document.activeElement`; `ArrowRight` again → wraps to `A`; `ArrowLeft` from `A` → `C`; `ArrowDown`/`ArrowUp` behave as right/left; `Home` → `A`; `End` → `C`; `onChange` called with each value.
- **T3** none checked, focus `A`, `Space` → `A` checked; with `B` focused programmatically (unchecked), `Enter` → `B` checked.
- **T4** a `{value: null, label: "None"}` option first is checked when `value` is `null`, and `onChange(null)` fires when it is chosen by key.
- **T5** (I109) a swatch option: the button contains one `span[aria-hidden="true"]` whose `style.backgroundColor` equals a **control** — a plain element rendered in the same test with `style={{ backgroundColor: paletteFill(<slug>) }}`, read back through jsdom so both are normalised the same way (jsdom turns `#hex` into `rgb(...)`; SG418-B: comparing a raw hex string passes vacuously); the button's own `style.backgroundColor` is **not** equal to that control's; `textContent.trim()` equals the label; `boxShadow` set and `outline` unset on the selected option.
- **jsdom limits (SG418-B):** `Tab` does not move focus — put focus with `element.focus()`; key presses are `fireEvent.keyDown`; a key event on a button does not fire its native click; `style` reads inline styles only.

New `frontend/src/routes/sg418-wardrobe-add-groups.sg418.test.tsx` — reuse the household mock, the route-by-URL `fetch` mock and helpers of `frontend/src/routes/sg411-wardrobe-add-fields.sg411.test.tsx` (read it first):
- **T6** the add page after the palette loads: in each of the three radiogroups exactly one radio has `tabIndex` 0 (**this fails before** — today every radio is a Tab stop).
- **T7** keyboard save: choose a part by click, focus *Main colour*'s Tab stop, `ArrowRight` twice → the third palette colour checked; save → the POST body's `colour` is that slug (the route mock captures the body as SG-411's tests do).
- **T8** (I109 on the page) every *Main colour* radio's own `style.backgroundColor` differs from a control element's normalised `paletteFill(<slug>)` (as T5) and it contains the swatch span — **this fails before on the colour comparison**, not only on the missing span.

**SG-409's, SG-411's, SG-414's and SG-416's tests stay unchanged and pass** (SG418-A: they query the groups by these `aria-label`s, `getAllByRole("radio")`, `aria-checked` and exact text — G1 keeps all four). Commits `SG-418 G7: tests`, `SG-418 G1-G2: …`. PASS twice.

## G8 — The full gate, never skipped

`eslint` on every changed and new frontend file (only the known `App.household-nav.test.tsx` error is allowed in a whole-tree run), `tsc` via the build into scratch (literal command above), `make frontend-test` (the whole suite), then `npx vitest run` from `frontend/` on the named files matching `sg418`, `sg416`, `sg414`, `sg411`, `sg409` (enumerate them with `rg --files frontend/src | rg 'sg41[1468]|sg409'` and list them) **twice**. Logs `docs/worklogs/SG-418_<step>.log`, exact counts; **a suite log keeps the failure list and the summary lines only.** Expected frontend suite: **99 files / 710 tests before this slice** (SG-416's measured gate; SG-417 changed no code) **+ the 2 new files and their tests, 0 failed**. **For every old test that now fails: file, test name, first assertion, one line why.** No backend command (no backend byte changes; say so).

## Acceptance criteria

- **A1** — Preflight literal; health 200 start and end; **every phase's seconds computed from the stamps, written as exact integers, never `≈`**.
- **A2** — G1–G2 done with their **exact** file and line; every premise in this packet confirmed or falsified (named) — the three groups' lines, `chipStyle`/`swatchStyle` lines, the SG-411 test queries the component must keep.
- **A3** — FAIL log: T1–T5 fail before (the component does not exist — say so), **T6 and T8 fail on their assertions** against today's page, T7 fails (arrow keys do nothing today) — name each failure's kind; all PASS after, twice.
- **A4** — Gate exact counts; zero old failures, or each fixed in product code and named; lint clean on changed files; build OK.
- **A5** — `git diff --stat origin/automation..HEAD` quoted: only files in the ceiling. No dependency, lockfile, backend, migration, Dockerfile, compose, `.env`, live database, stored file, host, container or deploy bytes; no old test edited; no `/tmp`; no `frontend/output/`; scratch removed by exact path (`rm -rf output/SG-418-scratch`) before the report, the removal shown; `git status --short` clean.
- **A6** — `PB-3` vacuity: a failure would look like more than one Tab stop per group, an arrow key that moves focus without selecting (or selects without moving), no wrap, Home/End ignored, Space/Enter ignored, text drawn on the garment colour, a swatch shown without a label, selection shown by colour alone, a changed save body, an old add-page test edited or failing. **Name the assertion that catches each, by test and line; a check with no catching assertion is reported as unproven.**
- **A7** — The G0 `git rev-parse HEAD origin/automation` pair quoted (the receipt note carries the Work-HEAD); the publish block below quoted in the report as run. The last line is `Verification: PASS`, or `Verification: STOPPED — <check> = <value>`, or `FAIL`.

## Scope ceiling

- **Written:** new `frontend/src/components/wardrobe/ChoiceGroup.tsx`; `frontend/src/routes/WardrobeAddPage.tsx` (G2 only); `frontend/src/theme/tokens.css` (additions only, if needed — say what and why); the two new test files; `docs/worklogs/SG-418*`; `output/SG-418-scratch/`. Any other file is a STOP for that item — report it and go on (`PG-EV-03`). **The gallery is not touched in this slice** (W-d3b).
- **Behaviours to keep:** every existing route, the nav, every `client.ts` function, every W-c, W-d1 and W-d2 state, sentence, request and save body.
- **Stage only by exact paths**, never `git add -A` or `git add .`; never `git stash`.
- **Authorised runtimes:** the preflight block as written (its `mkdir`, `export`, `echo`, `ls`, `curl`, `git`) and the end health `curl`, `date`, `rg`, the `make` frontend gate, `npx vitest` on named files, `eslint`, the build into scratch, `rm -rf output/SG-418-scratch` (exactly that path), `git add <exact paths>`, `git commit`, `git diff`, `git status --short`, `git log`, and the commands in § Report. No install, no server, no Docker, no browser, no backend command. No deploy or touch of the running app (`PG-EV-06`).
- **A denied privileged operation is a STOP** (`PB-2`, `PG-PR-03`).

## Hang bounds

Preflight **120 s**; frontend suite **600 s**; one test file **300 s**; frontend build **300 s**; ordinary commands **120 s**. No interactive command.

## Budget — a stop rule

`RUN_BUDGET_S` 2100 s. **At 1100 s by your stamps, stop starting new work, commit what is finished, remove scratch, write the report, publish — and say in the report's first line that the stop rule fired and at which stamp.** **No optional goal.** Expected ≈500 s (`UNVERIFIED — my estimate`: SG-416, one page, two modules and 13 tests, took 644 s by the wrapper; this is one component, one page edit and ≈8 tests; first run on this Coder model, so the estimate is weaker). Order: G0, G7 tests (FAIL), G1, G2, PASS, G8.

## Report

Destination: `docs/worklogs/SG-418_report.md`, **under 120 lines**, enough to audit from alone. The first line states the slice ID, model and effort read from `DISPATCH_MODEL` and `DISPATCH_EFFORT` (`PB-4`; where unset, from process arguments; never inferred — write `unknown`), working directory, remote, BASE ref and resolved BASE commit, and WORK_HEAD; then engine elapsed against ≈500 s and every phase's seconds; each change with its exact file and line; each premise confirmed or falsified; the gate counts; the old-failure list; changed files; your contract line or its absence; every `UNCLEAR` / `REMAINING` line; one line per criterion. **Every claim that something "matches", "is exact" or "shows" names the comparison that proves it. Check your verdict line against every criterion before you write it.**

**Publish, literally, in this order, after your report commit (trailer `Dispatch-ID: SG-418`):**

```
git push origin automation
git fetch origin refs/notes/storagegenie-coder-reports:refs/notes/storagegenie-coder-reports
git notes --ref=refs/notes/storagegenie-coder-reports add -m "Dispatch-ID: SG-418 | Report: docs/worklogs/SG-418_report.md | Work-HEAD: <report commit>" HEAD
git push origin refs/notes/storagegenie-coder-reports
git fetch origin automation
git rev-parse HEAD origin/automation
```

The two hashes must be equal; the last command prints them after your report commit, so they live in the receipt, not the report. A refused push is a STOP, quoted verbatim. **Publish even after a stop or a failure.**
