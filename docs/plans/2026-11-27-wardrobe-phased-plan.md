# Wardrobe — phased plan (Architect's picks, after blind review SG-342 and critique SG-343)

**Asked for by the owner, 2026-11-27:** *"D47 - W1 build it in. First lets created a phased plan, and you present me each phase and decisions we need to make. Use 2nd opinion to review your plan before you show me. Think about also enriching tandpfun/wardrobe and adjusting if you have any better solutions."* Context pack: `docs/reviews/2026-11-27-wardrobe-plan-context.md`. Reviews: `docs/worklogs/SG-342_report.md` (blind), `docs/worklogs/SG-343_report.md` (critique of the first draft). Slice counts are the Architect's judgement, not measured. **Build** = a builder slice that changes the app or proves it; **rider** = the short deploy slice after each rated app-changing build (measured 128 s on SG-299).

## Phases

| Phase | Outcome | Builds | Riders | Paid AI |
|---|---|---|---|---|
| **P0. Close stage C** (already approved) | Architect-run trial on mock products on a scratch copy, never the live database; polish for what it finds plus the known leftovers (SG-340 I39–I42, SG-326 I8, I11–I13), split by screen if it does not fit one slice; shots | 3–4 | 1–2 | No |
| **P1. Recovery drill** (per D48) | A backup-and-restore procedure proven on synthetic data only: (1) isolated scratch database and photo folder, seeded, with checks that refuse any live path; (2) a consistent backup of database and photos with writes paused; (3) restore into a second empty scratch place and compare before/after manifests — item IDs, quantities and units, shared-photo links, original photo bytes, each fact's source. No restore screen, schedule or live drill. Re-checked with Wardrobe data before real clothes go in. Its packets touch the app database design and stored photos, so they come to the owner before they run. | 3 | 0 (scripts, not the live app) | No |
| **P2. Wardrobe catalog** | A Clothing module (registered, no expiry) and list support for it (today the list only knows Pantry categories, `backend/app/api/v1/assets.py:348-402`); per garment: part (top / jacket / bottom / one-piece / shoes / accessory), main colour, optional second colour, optional label size, each field showing its source; a wearer (household person or Unassigned) with a per-device remembered filter — it organises a shared catalog, it does not make anything private; add by plain photo with a crop step that never changes the original; a gallery, viewer and editor modelled on tandpfun's. **Hidden from the menu until the Architect's end-to-end walk passes** (phone add → correct → find after reload, across wearers, no Pantry or expiry leakage); then one switch makes it visible. | 5 | 4 | No |
| **P3. Outfits** | First slice decides how outfits are stored — an outfit-typed item linked by `contains` versus a dedicated outfit record with slots and wear history — and goes through its own review (the generic relation API is not an outfit store, `backend/app/models/relation.py:8-42`). Then: build and save outfits as a flat-lay of garment photos (no AI, no face); "worn today"; optional warmth and formality on garments; **suggestions rank saved outfits first** for hand-picked weather and occasion, each with its reason and a "nothing fits" answer, missing wear history never read as "never worn". New combinations by colour-harmony rules come after, only if saved-outfit ranking proves useful. Hidden until its walk passes. | 6 | 5 | No |
| **P4. Assisted import** (owner decision first) | A photo of garments becomes reviewable drafts accepted field by field, with a duplicate prompt ("this looks like your navy cardigan — same one?"; similar is a question, never a merge). Before any paid call: an enforced spending ceiling that refuses a call over budget, including retries and parallel jobs (not built today, `backend/app/services/providers/router.py:47-60`). Cutouts are a separate later option and keep the original. | 4 | 3 | Yes |
| **Later** | Sourced web lookup for garments (roadmap Q12) after P3; Pantry photo style and module web enrichment when D resumes; stage G photos of you wearing them (Q24: opt-in, deletable, terms read, own go-ahead). | — | — | Some |

## What we take from tandpfun/wardrobe, and what we do better

| Take | Do better | Where |
|---|---|---|
| Gallery, viewer, editor, filter by part, colour swatches, its look | A wearer per garment and Unassigned, not one person in one JSON file | P2 |
| Five body parts, colour, second colour | Add one-piece (dresses), which its *"exactly one top and one bottom"* rule leaves out | P2 |
| Its review rule (*"prefer omission over invented"*) | Each field shows its source; the original photo is never replaced | P2 |
| Its outfit styling rules | Rules in code with a reason shown, saved outfits ranked first, "nothing fits" | P3 |
| — | A wear log | P3 |
| Its photo import | A real spending ceiling; a duplicate prompt; cutouts optional and keep the original | P4 |
| — | Backup and restore proven before real clothes photos go in | P1 |

**Not now:** modeled photos (stage G), live weather by location, an AI stylist, shopping or gap advice, tags, brand, material, season, price.

## Decisions for the owner (final text; reviewed by SG-343, SG-344 wording applied)

**D48 · 🟡 Medium · Choose: what to do with stage D now that clothing comes first**

Your recorded order is C → D → E (D21). Stage D holds three things: a common style for Pantry photos, a web lookup for details per module, and the proof that a backup can be restored. Every option below first finishes stage C.
- **Restore proof only, then Wardrobe; park Pantry photo style and web lookup.** *Gives:* Wardrobe starts once the restore drill passes (about 7–9 slices from now); real clothes go in only after a second drill with Wardrobe data passes. *Costs:* Pantry photos stay as taken and Pantry web lookup waits; the order becomes C → restore proof → Wardrobe → rest of D, which resumes when you choose.
- **Keep all of D before Wardrobe.** *Gives:* consistent Pantry photos, Pantry web lookup and the restore proof, in the recorded order. *Costs:* Wardrobe waits for D's build and for your choice of a cloud photo provider — any fee, and which photos leave the app and how long they are kept; D also expects the Pantry used on real items, which a mock trial does not replace unless you say so.
- **Skip the restore proof; park the rest of D too.** *Gives:* Wardrobe starts right after stage C. *Costs:* the order becomes C → Wardrobe → D; no tested way back from a backup, so real clothes entries stay blocked until a restore drill passes.

Recommended: **restore proof only, then Wardrobe.** *It proves your data can come back before your clothes photos go in, and the rest of D is Pantry work you asked to put behind clothing.*

**D49 · 🟡 Medium · Approve: build the Wardrobe catalog and outfits (P2 and P3)**

*Today:* finishing stage C is already approved. The restore drill follows D48, uses only made-up data and never touches the live app's data; its plan comes to you before it runs.
Actions:
1. **P2 Wardrobe catalog** — about 5 builds and 4 deploy slices, starting when D48's choice allows: add clothes by plain photo, part and colours, whose clothes they are (a filter in one shared catalog, not privacy), gallery, viewer, editor.
2. **P3 Outfits** — about 6 builds and 5 deploy slices: save outfits as a flat-lay of your photos, "worn today", suggestions from your saved outfits for the weather and occasion you pick, each with its reason.
3. **What you see when:** each piece is deployed as it is rated but stays hidden — not in the menu, not at its own address, and not in the existing catalog — checked on mock data after every deploy. It appears once my end-to-end walk on mock clothes passes; outfits the same way.
4. **Real clothes:** you can add them once the Wardrobe is visible and the restore drill has passed again with Wardrobe data.
5. **Cost:** no paid AI and no new service; only the existing server. Slice counts are estimates; each phase's packet list comes with its first packet.
*Afterwards:* you can catalogue your clothes and plan outfits. Not covered by this approval: AI photo import (P4 — your provider and spending limit first), web lookup for garments (later in stage E, not dropped), and photos of you wearing them (stage G).

Recommended: **approve P2 and P3.** *They deliver your stated priorities — saved and suggested outfits — with no AI cost and no photos of you, and nothing appears until it has been walked end to end.*
