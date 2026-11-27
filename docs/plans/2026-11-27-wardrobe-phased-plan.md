# Wardrobe — phased plan (Architect's picks, after blind review SG-342)

**Asked for by the owner, 2026-11-27:** *"D47 - W1 build it in. First lets created a phased plan, and you present me each phase and decisions we need to make. Use 2nd opinion to review your plan before you show me. Think about also enriching tandpfun/wardrobe and adjusting if you have any better solutions."* Context pack: `docs/reviews/2026-11-27-wardrobe-plan-context.md`. Blind review: `docs/worklogs/SG-342_report.md`. Sizes in slices are the Architect's judgement, not measured.

## Phases

| Phase | Outcome | Slices (judgement) | Paid AI | Needs |
|---|---|---|---|---|
| **P0. Close stage C** | Architect-run trial on mock products on a scratch copy (never the live database); one polish slice for what the trial finds plus the known leftovers (SG-340 I39–I42, SG-326 I8, I11–I13); its shots; its deploy. If the trial finds nothing beyond the known leftovers, the polish slice carries only those. | 4 | No | Already approved (stage C) |
| **P1. Recovery** | Restore from backup proven on a scratch copy with mock data: the database rows, every photo's bytes and its links to items, and each fact's source survive a backup-and-restore round trip, proved by before/after manifests. Today only an export exists, and it holds photo hashes, not photo bytes (`backend/app/api/v1/exports.py:43-76`, SG-342 Q2). | 3 | No | D48 |
| **P2. Wardrobe catalog** | One phone-to-gallery journey: a Clothing module (registered taxonomy, no expiry); per garment: part (top / jacket / bottom / one-piece / shoes / accessory), main colour, optional second colour, optional label size; a wearer (household person or Unassigned) with a per-device remembered filter; add by plain photo with a crop/framing step, edit, find; a gallery modelled on tandpfun's (filter by part, colour swatches, viewer, editor). Mock garment fixture: two wearers + Unassigned, near-identical pieces, one dress. | 5 | No | D49 |
| **P3. Outfits** | Build and save outfits (top + bottom, or one-piece, plus optional layer, shoes, accessory) as a flat-lay of the garment photos, no AI and no face; "worn today" log; suggestions: first rank saved outfits for today's hand-picked weather and occasion, then new combinations by colour-harmony rules and least-recently-worn, each with its reason and an explicit "nothing fits" answer. Only the selected wearer's pieces. | 5 | No | D49 |
| **P4. Assisted import** | A photo of one or more garments becomes reviewable drafts (part, colours) that a person accepts field by field; a cutout is an optional extra image, never replacing the original. First a vision-only pilot on mock photos with a hard spend ceiling checked before every paid call. | 4 | Yes | Owner's provider and spend choice (asked at P4's start) |
| **P5. Photos of you wearing them** | Roadmap stage G, unchanged: per-person opt-in, deletable, provider terms read, own go-ahead (Q24). | — | Yes | Owner's go-ahead later |

## What we take from tandpfun/wardrobe, and what we do better

| Take | Do better |
|---|---|
| The gallery, viewer, editor, filter by part, colour swatches, its look (already adopted 2026-11-02) | **A household:** a wearer per garment, Unassigned, a remembered filter — not one person in one JSON file |
| Its five body parts, plus colour and second colour | **Add one-piece** (dresses, jumpsuits) — its outfit rule *"exactly one top and one bottom"* has no room for them |
| Its outfit styling rules (harmony, one statement piece, balance) | **Rules in code with a reason shown**, and a "nothing fits" answer; saved outfits ranked first |
| Its review discipline (*"prefer omission over invented"*, hold uncertain items) | **Every field keeps its source** (assertions); the original photo always stays the evidence |
| Its import (detect → cutout → approve) | **Real pixels first:** plain photo with framing now; a model-reconstructed cutout only as an optional extra, after a priced pilot |
| — | **Backup and restore proven** before the owner's clothes photos go in; a **wear log**; a **duplicate prompt** at capture (similar is a question, not a merge) |

**Not now:** modeled photos (P5), live weather by location, an AI stylist, shopping or gap advice, tags, brand, material, season, price — each returns when real use asks for it (D17 rule).

## Decisions for the owner (final text, reviewed by SG-343)

**D48 · 🟡 Medium · Choose: what to do with stage D (pantry presentation) now that clothing comes first**

The owner's recorded order is C → D → E (D21), and D holds the restore proof. The clothing turn (D46) does not by itself change that order, so the owner decides it.
- **Park D's photo-style work; do only its restore proof (P1) before Wardrobe.** *Gives:* Wardrobe starts after about 7 slices (P0 + P1), with recovery proven before clothes photos go in. *Costs:* pantry photos stay unstyled until D resumes.
- **Keep all of D before Wardrobe.** *Gives:* the order exactly as recorded. *Costs:* D also needs the owner's image-provider choice and paid image work, so Wardrobe waits on a provider decision and spend.
- **Skip the restore proof too.** *Gives:* Wardrobe soonest. *Costs:* the owner's photos go in with no proven way back.

Recommended: **park D's photo-style work and do the restore proof first.** *Recovery is the part of D that protects the owner's data; the photo style needs a paid provider and is not what the owner asked to focus on.*

**D49 · 🟡 Medium · Approve: stage E part one — phases P0 to P3 (close C, recovery, Wardrobe catalog, outfits)**

*Today:* nothing on the live app changes until P0's deploy.
Actions:
1. **P0** close stage C on mock products — 4 slices, no spend.
2. **P1** restore proof on a scratch copy with mock data — 3 slices, no spend; its plan touches the app database and stored photos, so it comes to the owner before it runs.
3. **P2** Wardrobe catalog — 5 slices, no spend; each slice deployed after it is rated.
4. **P3** outfits and suggestions — 5 slices, no spend.
*Afterwards:* a usable wardrobe with saved and suggested outfits from plain photos, at no AI cost; P4 starts with the owner's provider and spend decision.

Recommended: **approve P0–P3.** *They give the owner's top priorities (saved and suggested outfits) with no spend and no face photos, and each phase is tested on mock data before it ships.*
