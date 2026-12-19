# StorageGenie — State

## RESUME — updated 2026-12-19 (rules 0.79.1, `auto`, adopted 2026-12-19; `AGENTS.md:4`)

**Live: `release-sg423`** (`docs/releases/2026-12-19-sg423.md`, 2026-12-19): hidden Wardrobe add page, gallery with filters, viewer, editor; `sg_wardrobe_enabled` OFF. Container `3c6737dd`, image `d3b96439`, schema head `20261205_sg385_asset_kind`. Builder: `opencode-go/muse-ember-1.1` xhigh (D80; Launcher #125 answered, D81 moot).

**Next step — W-e**, the Wardrobe screenshots, in two slices: SG-424 gallery and viewer, rated 91 (`docs/worklogs/SG-424_audit.md`); then SG-425, the add page and editor (`docs/packets/SG-425-we2-shots-add-editor.md`, review SG425-B). **After SG-425: one look plan for the owner** (blind review first, T1), covering I117–I120 and what SG-425 finds.
- **I117 open:** the built gallery and viewer differ from the approved mockup (D57) on all nine measured points (M1–M9): narrow column at 1440, no grouping by part, no counts, text links for *Add* and *Edit*; the build packets did not carry those parts (Architect miss). The colour filter and the wearer select were built on purpose (SG-420).
- **I118 open:** gallery tiles cut the top and bottom off tall garments (`cropFrame` covers the square). **I119 open:** the viewer enlarges the 512 px thumbnail, so a tight crop is soft. **I120 open:** *Edit* row 12 px off the text edge; top bar *Add item* touches the screen edge at 375; navy square nearly invisible on dark.

**Then, to the mock-clothes walk** (≈9 runs, estimate `UNVERIFIED`: W-e 2, I101 2, I104 2, drill ≈3). W-d: all 5 build-and-deploy pairs done (`docs/plans/2026-12-11-w-d-slicing.md`).
- **W-e:** shots of every Wardrobe screen, 375 and 1440, light and dark, against the approved mockup https://claude.ai/artifact/2nc68gAkBkkYNLmJfmDEnx (D57).
- **I101:** with the switch off, `GET /v1/assets/{id}`, exports and `POST /v1/assets` still see clothing. Before the switch flips.
- **I104** (D74 approved, O1): per-household unique `(household_id, sha256)` index, index swap only, own slice + rider (reviews I104-A/B). Live schema change. Before the switch flips.
- **Restore drill** again, with Wardrobe data, before real clothes (D49). **The switch flips only on the owner's word after the walk.**

**Open, small:** **I115** the editor's fields stay usable while a save is in flight, and text typed then is lost when it succeeds: disable them during a save at the next editor slice. **I111** gallery derives the remembered wearer from two refs read during render (`WardrobeGalleryPage.tsx`, `userChoseWearerRef`, `dismissedRef`): fold into state at the next gallery slice. **I114** the add page's file input has `capture="environment"`, which may open a phone's camera without offering stored pictures (`UNVERIFIED — my inference`): check in the walk. **I113** `dispatch_idle.sh` is not in the rules cache, so `dispatch_preflight.sh` always reports NO-GO on `lane_idle`; in the 2026-12-18 END report. **I84** the `asset_kind` migration's `has_table` early return skips the index on a re-run after an interrupted run. Known limits: an unaliased non-food slug under the food prompt becomes `food_beverages` (SG-394); an old *Uncategorized* saved search still lists classified food (D50 F3, `SG-383_audit.md`).

**Direction (D45–D49):** a beautiful catalog of everything owned, in modules, Pantry first, Wardrobe second, built into StorageGenie (`docs/ROADMAP.md`; `docs/plans/2026-11-27-wardrobe-phased-plan.md`: P2 catalog → P3 outfits approved → P4 assisted import, owner's provider and spend limit first). Stages A and C are closed; stage D is parked (D48) and needs the owner. **Design quality is a first-class requirement of every screen slice.** The look: D40 mockup https://claude.ai/artifact/BswTM1Tj1LHdgcibTPeLTh, D41 *Midnight*, Instrument Sans, square corners. Design backlog from shots: I62–I66, I68, I70, I71 (`SG-379_audit.md`, `SG-380_audit.md`, `SG-383_audit.md`); trial findings T9–T13 (`SG-345_report.md`). The Pantry stays on the AI's accepted classification (D77). The owner's own first real shelf use is still to come; SG-271's two Review shots come from it.

**Read when the moment comes:** `docs/packet-lessons.md` before writing or dispatching a packet · `docs/backlog.md` (W3–W6, W10–W15) · decisions `docs/decisions/2026-10-30-session-approvals.md` · reviews `docs/reviews/review-ledger.md` · ratings `docs/ratings.md`, models `docs/coder-profiles.md` · releases `docs/releases/`.

**Owed:** `docs/ratings.md` mojibake on 55 older lines (repair with backup and conservation asserts) · the lane's `.contract/` lacks `CODERS.md`, `SECOND_OPINION.md`, `coder_models.tsv` (filed 2026-11-07, #62) · amend the blueprint to the new direction (only its §1.4 is marked).

**Parked:** email until the owner binds SMTP credentials (D-1024-2) · the full `mypy app` reds and the one `eslint` error in `App.household-nav.test.tsx`.

**Standing:** every app-changing slice is deployed as its own slice right after it is rated, and before every close; unrated or blocked work stops the deploy. Every 🟠/🔴 item, and a 🟡 on the live host, dispatch key, app database or owner's data, gets the two-phase second opinion first (D-1024-10). No local models on the live server (D-1024-15). Model and provider choices are the owner's (D-1024-16); cloud only, log costs, predict none (D-1024-17 to -19). Ask before creating any artifact. Live items are test items (2026-12-07). The image tag `storagegenie-backend:prover` is ours (I56).

**Reports:** one report per rated slice as soon as it is rated, with next steps and step 1 started (D-1024-14); Wardrobe slices also state slices done and left toward the walk and switch-on (D73). The parked list is never shown. No decision items in a closing turn.

**Launcher:** session reports #62; filing #125 answered 2026-12-18 (nothing owed; the desk closes it). Context size: the desktop app's `get_usage` tool.
