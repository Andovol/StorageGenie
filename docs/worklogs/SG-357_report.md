# SG-357 report — Polish C gate: old catalog and review tests aligned to SG-356, suite green

SG-357 | model and effort: not visible in the process arguments, so I say so and do not infer them | working directory `/home/andrei/StorageGenie` | remote `origin` = `git@github.com:Andovol/StorageGenie.git` | BASE ref requested: `origin/automation` | BASE ref resolved: `b22e300f74560f36fa7b1f0b3fac7690c96720ad` (quoted from `git rev-parse origin/automation`; the ref the packet requests and the commit it resolved to, two fields) | WORK_HEAD: `b22e300f74560f36fa7b1f0b3fac7690c96720ad` (product commit; the report commit below moves HEAD one further, quoted with the push output).

Contract: the packet records the contract as `0.69.0` (`AGENTS.md`). This lane denies reading the contract folder; I never tried — the denial is expected and is not a STOP. I received no contract version line for this run, so I echo no version line — say exactly that.

Approval: stage C (*"d14 ok"*, L3); owner 2026-11-27, *"Both approved."* (D48, D49 — finish stage C first). Builds on SG-356 (`docs/worklogs/SG-356_report.md`, audit `SG-356_audit.md`).

## Time

- Start stamp 1795969358 (session first stamp). Preflight health 200 at 1795969365. End health 200 at 1795969692. Elapsed ≈334 s, inside RUN_BUDGET_S 2100; at 1100 s I had not stopped (elapsed then ≈335 s) — no stop, no REMAINING.
- G0 1795969365→1795969367 (≈2 s): scratch dirs, DOCKER_* exports, `echo $DOCKER_HOST` = `unix:///run/dispatch-storagegenie-SG-357/docker.sock`, `ls -l /run/dispatch-storagegenie-SG-357/` shows `docker.sock`, health 200. `date +%s` at the start of every step.
- Before-run 1795969370→1795969404: `make frontend-test` once before any edit, logged as `docs/worklogs/SG-357_before.log`.
- G1 1795969408→1795969567: reads, 14 alignments in 9 files, targeted 10-file run 122 passed.
- G3 1795969567→1795969649: eslint (1 known error), tsc 0, build rc 0 into scratch, `make frontend-test` 0 failed, named files twice 122/122.
- Hygiene + logs 1795969653→1795969701: G2/file checks, step logs, scratch removed before this report.
- No backend change, so `make backend-test` is not run — say so.

## A2 — the before-set, logged and compared

`docs/worklogs/SG-357_before.log` holds the failure list + summary only. Before-set: Test Files 9 failed / 78 passed (87); Tests 14 failed / 595 passed (609) — compared file-by-file and test-by-test against SG-356 § "Old failures" (14 rows): every one of the 14 matches on file, test name and first assertion; **zero differences, zero unexpected failures, zero new failures outside SG-356's list.** No product defect in this slice.

## A3 — G1: every listed test aligned, none weakened

| # | File · test | What it proved before | What it asserts now | Same property kept |
|---|---|---|---|---|
| 1 | `sg325-p12.sg325.test.tsx` · heading reads Check this item | card-only render has h2 "Check this item"; no id/state/job/review tag | no "Check this item" heading in the card (page owns the single h1, SG-356 G4a); What we read + Photo h3 present; same no-id/state/job/review-tag assertions | yes — no internal IDs leak; heading ownership moved to the page |
| 2 | `sg325-p12.sg325.test.tsx` · every field key has a plain label | Name + Use by + Status + Identifier labels; no raw keys | Name + Use by + Identifier shown; Status + Kind of item absent (SG-356 G4b); no raw keys; Accept payload keeps `status: "ACTIVE"` | yes — plain labels for shown fields; hidden system field retained in the payload |
| 3 | `sg325-p12.sg325.test.tsx` · confidence line 13px | ≥1 `Confidence:` line at 13px; no evidence id | no `Confidence:` text (absence is the assertion, SG-356 G4c); no evidence id kept | partial — no-evidence-id yes; Confidence line retired (packet: SG-356 G4c removed the line) |
| 4 | `sg330-r5.sg330.test.tsx` · no date reads No date yet, and the kind of item shows below | No date yet/No date lines + `product-kind` = Product | same No date lines; no `product-kind` on the card (SG-356 G1); the List table shows Product | yes — no-date wording kept; kind reachable in the List, absent from the card |
| 5 | `CandidateCard.sg271.test.tsx` · kind and shelf life | Kind of item + Suggested shelf life; no raw keys | Kind of item absent (SG-356 G4b); Suggested shelf life present; no raw keys; Accept keeps `asset_type: "product"` | yes — one name per concept; hidden kind retained in the payload |
| 6 | `CandidateCard.test.tsx` · keeps evidence Confidence | img + display value + Confidence 0.94 + Source ocr + old blocked sentence; Accept disabled | img + display value kept; no `Confidence:`/Source text (absence, SG-356 G4c); new blocked sentence + Inbox link; Accept disabled | yes for evidence/blocked/Accept-disabled; Confidence+Source retired (packet G4c) |
| 7 | `CandidateCard.test.tsx` · hold Unknown | hold → `onDecision("hold")`; Identifier ""; some Confidence line mentions Unknown | hold → `onDecision("hold")` kept; Identifier "" kept; no `Confidence:` text at all | yes — hold first-class, no Unknown invented; Confidence mention retired (packet G4c) |
| 8 | `CandidateCard.test.tsx` · blocked zero dedup Inbox link | old sentence + "View them in the Inbox." link; no alert; Accept disabled | new sentence "Finish checking this item in the Inbox first." + the same Inbox link (name "Inbox", same `/inbox?household_id=` href); no alert; Accept disabled | yes, the link — pass example: before old sentence + Inbox link; now new sentence + the same Inbox link |
| 9 | `CandidateCard.test.tsx` · blocked dedup reason once | old sentence ×1 (split length 2) + collision + Inbox link ×1; Accept disabled | new sentence ×1 (split length 2) + "Identifier collision: SN-7" + Inbox link ×1; Accept disabled | yes — single reason, collision, single link |
| 10 | `sg318-plain-words.sg318.test.tsx` · W1 food_beverages card | `product-kind` = Food & beverages; no raw key | no `product-kind` on the card; no Food & beverages on the card (SG-356 G1); no raw key; the List table shows Food & beverages | yes — kind reachable where it lives (the List), absent from the card |
| 11 | `theme-adoption.test.tsx` · review header token-styled | h1 `/review workspace/i` with page-header + text-foreground | h1 `/check this item/i` (awaited) with the same classes; "Review workspace" absent (SG-356 G4a) | yes — token-styled header |
| 12 | `catalog.sg307.test.tsx` · card well kind 13px | square card/well on paper/tile + `product-kind` = category, no font-mono | square/paper/tile kept; no `product-kind` on the card (SG-356 G1); List kind chip = category at 13px, no font-mono | yes — square paper, plain 13px kind moved to the List |
| 13 | `catalog.test.tsx` · renders name and kind line | name + `product-kind` = category; no dots/category pill | name kept; no `product-kind` on the card (SG-356 G1); no dots/pill kept; the List shows the category | yes — name shown; kind reachable in the List |
| 14 | `shell.test.tsx` · pills and cards vocabulary | `product-kind` nodes contain Uncategorized; Uncategorized pill filters `asset_type=unknown`; aria-pressed | no `product-kind` on any card (SG-356 G1); Uncategorized pill + server filter + aria-pressed kept | yes — shared pill↔filter vocabulary; cards carry no kind |

Stop example avoided: no Inbox-link assertion was removed — rows 8–9 assert the same link (same href, same class) beside the new sentence. Comparison that proves it: `git diff` shows every old first-assertion replaced by the new-behaviour assertion above, with the kept property named per row.

## A4 — G2: none deleted, none skipped

Per-file `test(` counts identical before/after (7, 5, 1, 13, 10, 12, 6, 37, 23 — comparison `grep -cE "^ +test\("` worktree vs `git show HEAD:`); no `.skip`/`.todo`/`.only` in any changed file (`grep -rnE "it\.skip|it\.todo|test\.skip|test\.todo|\.only\("` over all 9 files: empty). No `it(`/`test(` block removed without its replacement in the same file.

## A5 — gate green with exact counts

- eslint `docs/worklogs/SG-357_eslint.log`: 1 error — only the known `App.household-nav.test.tsx:2:10 fireEvent unused` (pre-existing, parked); changed files linted alone: 0 errors.
- tsc `docs/worklogs/SG-357_tsc.log`: 0 errors.
- build `docs/worklogs/SG-357_build.log`: rc 0 (1975 modules, built in 3.04s) into `output/SG-357-scratch/build` (scratch removed before this report).
- frontend-test `docs/worklogs/SG-357_frontend-test.log` (failure list + summary only): Test Files 87 passed (87); Tests 609 passed (609) — 0 failed.
- named files twice `docs/worklogs/SG-357_sg356_run1.log`, `SG-357_sg356_run2.log`: both Test Files 10 passed (10); Tests 122 passed (122).

## A6 — files only, no product byte

Changed: 9 test files under `frontend/src/**/*.test.tsx` (listed in A4) + 7 `docs/worklogs/SG-357_*.log` + this report. No product file, backend, migration, Dockerfile, compose, lockfile, dependency, `.env`, live database read/write (temporary test databases only via the suites), stored files, host, provider, container or deploy bytes; `frontend/dist` untouched (gitignored, `git status` clean for it); no `/tmp` (every scratch path under `output/SG-357-scratch/`; `grep -rl "/tmp"` over the before log and scratch logs: empty); tree clean except `output/` (holds only pre-existing `SG-324-scratch` and `dispatch`, never touched); `output/SG-357-scratch/` removed before this report; stray `.vite/` cache from the runs removed.

## A7 — PB-3 vacuity: what I checked

A failure would look like: (a) a token assertion dropped — checked: every `page-header`/`text-foreground`/`text-link` class assertion kept (rows 6, 8, 11); (b) a reason assertion dropped — checked: rows 8–9 assert the new reason sentence plus the same Inbox link, split-count included; (c) a test deleted or skipped — checked: per-file counts identical, no skip/todo/only; (d) a property moved nowhere — checked: each G1 row names where the property lives now (List column, filter pill, page h1, decision payload, or retired with the SG-356 packet line); (e) a red suite — checked: full suite 0 failed. None present after.

## UNCLEAR / REMAINING

- No UNCLEAR. No REMAINING: G0, before-run, G1 (14/14), G3 done in order; no STOP; no optional goal.

## Criteria

- A1 — Preflight done as specified; health 200 start (1795969365) and end (1795969692); phase seconds above.
- A2 — Before-set logged (`SG-357_before.log`) and compared test-by-test with SG-356's list; every difference named (none — identical 14).
- A3 — G1 table above: file · test · before · now · kept (yes, named) or retired (with the packet line); pass example (row 8) and avoided stop stated.
- A4 — G2: per-file counts identical, no skip/todo/only — proven by the comparisons named.
- A5 — Gate green with exact counts: frontend suite 0 failed (87/609); named files twice green (10/122 both).
- A6 — Test files only; no product/backend/migration/lockfile/env/database/files/host/provider/container/deploy bytes; `frontend/dist` untouched; no `/tmp`; tree clean except `output/`; scratch removed.
- A7 — PB-3 vacuity: each failure shape named with what I checked (a–e above).
- A8 — Verdict line below matches every criterion above.

Verification: PASS
