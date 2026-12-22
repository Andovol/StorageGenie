# StorageGenie — State

## RESUME — updated 2026-12-23 (rules 0.79.2, `auto`, adopted 2026-12-23; `AGENTS.md:4`)

**Live: `release-sg439`** (`docs/releases/2026-12-23-sg439.md`): all five hidden Wardrobe screens in the approved look; `sg_wardrobe_enabled` OFF. Container `ed096a27`, image `366fcf00`, schema head `20261205_sg385_asset_kind`. Builder: `opencode-go/muse-ember-1.1` xhigh (D80).

**Look 1, the gallery (D82): live, switched off** (SG-430 94, SG-431 98). **Look 2, the side panel: live, switched off** (SG-432 93, SG-433 97). **Look 3, the garment page and its sharp photo: live, switched off** (SG-434 97, SG-435 97). **Look 4, the add page: live, switched off** (SG-436 84, SG-437 97). **Look 5, the editor: live, switched off** (SG-438 96, SG-439 97). **Next step — the final pictures (SG-440):** one set of all five screens against M1–M9 and N1–N9, on mock clothes, from packets SG-424 and SG-425 (their seeds and drivers), I128 judged in them; `docs/packet-lessons.md` § Screens first. Then I104 below. Newest rider to copy: `docs/packets/SG-439-deploy-rider-editor.md`.
- **D82** (owner, 2026-12-19: *"D82 - as recommended."*): all four screens to the approved look before the walk; the colour filter stays, closed behind one *Colour* button. Reviews WLOOK-A/B (`docs/reviews/2026-12-19-wlook-phase-*`; the plan's details are in the phase B prompt, its accepted corrections in the ledger row).
- **All five build slices are done.** Kept on purpose: N9, the add page is 1.28 and the editor 1.33 phone screens long (mockup 1; were 2.06 and 2.28). Left of I120: the top bar's *Add item* at the screen edge at 375 (shell-wide, no slice yet). Dragging a crop with a finger is untested: in the walk.
- The approved mockup: https://claude.ai/artifact/2nc68gAkBkkYNLmJfmDEnx (D57), written out as M1–M9 and N1–N9 in packets SG-424 and SG-425; the gallery's exact values are L1–L10 in SG-430.

**Then, to the mock-clothes walk** (≈6 runs left, estimate `UNVERIFIED`: pictures 1–2, I104 2, drill ≈3):
- **I104** (D74 approved, O1): per-household unique `(household_id, sha256)` index, index swap only, own slice + rider (reviews I104-A/B). Live schema change. Before the switch flips.
- **Restore drill** again, with Wardrobe data, before real clothes (D49). **The switch flips only on the owner's word after the walk.**

**Open, small:** **I124, known limit:** if the switch goes off again after real clothes exist, a duplicate-photo match, a link from another item, or a merge or link request can still carry a hidden garment's id (SG-428). **I128** a card's colour line can break after its dot on narrow cards: judge in the final pictures. **I129** the phone *Menu*, open at 375 px, widened the page to 452 px in a mock run (`SG-430_audit.md`); `UNVERIFIED` on the live app, shell-wide, no slice yet. **I114** the add page's file input has `capture="environment"`, which may open a phone's camera without offering stored pictures (`UNVERIFIED — my inference`): check in the walk. **I84** the `asset_kind` migration's `has_table` early return skips the index on a re-run after an interrupted run. Known limits: an unaliased non-food slug under the food prompt becomes `food_beverages` (SG-394); an old *Uncategorized* saved search still lists classified food (D50 F3, `SG-383_audit.md`).

**Direction (D45–D49):** a beautiful catalog of everything owned, in modules, Pantry first, Wardrobe second, built into StorageGenie (`docs/ROADMAP.md`; `docs/plans/2026-11-27-wardrobe-phased-plan.md`: P2 catalog → P3 outfits approved → P4 assisted import, owner's provider and spend limit first). Stages A and C are closed; stage D is parked (D48) and needs the owner. **Design quality is a first-class requirement of every screen slice.** The look: D40 mockup https://claude.ai/artifact/BswTM1Tj1LHdgcibTPeLTh, D41 *Midnight*, Instrument Sans, square corners. Design backlog from shots: I62–I66, I68, I70, I71 (`SG-379_audit.md`, `SG-380_audit.md`, `SG-383_audit.md`); trial findings T9–T13 (`SG-345_report.md`). The Pantry stays on the AI's accepted classification (D77). The owner's own first real shelf use is still to come; SG-271's two Review shots come from it.

**Read when the moment comes:** `docs/packet-lessons.md` before writing or dispatching a packet · `docs/backlog.md` (W3–W6, W10–W15) · decisions `docs/decisions/2026-10-30-session-approvals.md` · reviews `docs/reviews/review-ledger.md` · ratings `docs/ratings.md`, models `docs/coder-profiles.md` · releases `docs/releases/`.

**Owed:** `docs/ratings.md` mojibake on 55 older lines (repair with backup and conservation asserts) · the lane's `.contract/` lacks `CODERS.md`, `SECOND_OPINION.md`, `coder_models.tsv` (filed 2026-11-07, #62) · amend the blueprint to the new direction (only its §1.4 is marked).

**Parked:** email until the owner binds SMTP credentials (D-1024-2) · the full `mypy app` reds and the one `eslint` error in `App.household-nav.test.tsx`.

**Standing:** every app-changing slice is deployed as its own slice right after it is rated, and before every close; unrated or blocked work stops the deploy. Every 🟠/🔴 item, and a 🟡 on the live host, dispatch key, app database or owner's data, gets the two-phase second opinion first (D-1024-10). No local models on the live server (D-1024-15). Model and provider choices are the owner's (D-1024-16); cloud only, log costs, predict none (D-1024-17 to -19). Ask before creating any artifact. Live items are test items (2026-12-07). The image tag `storagegenie-backend:prover` is ours (I56).

**Reports:** one report per rated slice as soon as it is rated, with next steps and step 1 started (D-1024-14); Wardrobe slices also state slices done and left toward the walk and switch-on (D73). The parked list is never shown. No decision items in a closing turn.

**Launcher:** session reports #62; filing #125 answered 2026-12-18 (nothing owed; the desk closes it). Context size: the desktop app's `get_usage` tool.
