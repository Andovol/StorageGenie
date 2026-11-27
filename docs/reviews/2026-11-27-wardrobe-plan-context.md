# Second-opinion context pack — the phased plan for Wardrobe (roadmap stage E)

**Prepared by:** the Architect, 2026-11-27. **Triggers:** `SECOND_OPINION.md` T1 (approach for a new stage) and the owner's request. **Blindness:** blind by construction — the Architect's picks are not in the repository. Do not open `STATE.md` or `docs/decisions/`; everything needed from them is quoted here.

## The problem in plain words

The owner is moving the product's focus from the Pantry to clothing, and wants a phased plan for building a Wardrobe into StorageGenie, using the open-source project `tandpfun/wardrobe` (MIT) as the reference — and improving on it where there is a better way. Each phase will be shown to the owner with the decisions it needs. This review is of the phasing and those decisions.

## The evidence, verbatim

**Owner, 2026-11-27:**
- *"You don't need me to review this, you can review these  yourself. You should create mock products for testing."* (the Pantry shelf trial of stage C moves to the Architect, on mock products)
- *"I want to change directions and focus more on the clothing side, based on https://github.com/tandpfun/wardrobe . Tell me how we can incorporate wardrobe."*
- Answer to the Architect's three ways (W1 build Wardrobe into StorageGenie; W2 run tandpfun/wardrobe beside it; W3 switch to it): *"D47 - W1 build it in. First lets created a phased plan, and you present me each phase and decisions we need to make. Use 2nd opinion to review your plan before you show me. Think about also enriching tandpfun/wardrobe and adjusting if you have any better solutions."*
- The Architect had offered "finish stage C first (one mock-product trial + one polish slice), or stop it now"; the owner did not choose "stop C now".

**Earlier owner decisions that bind (not reopened):**
- Roadmap stage E (`docs/ROADMAP.md` lines 58–65): capture by photo and by web lookup (Q12), no expiry (Q8); clothing needs its own category; separate wardrobes per person (Q26) — *"a person picker, remembered per device, with an unassigned state. It organises; it does not keep anything private"*; outfits as *"flat-lay collages from owned pieces (Q13)"*; suggestions (Q25): *"weather, occasion, recent wear, colour harmony"*.
- Stage G (`docs/ROADMAP.md` lines 73–75): avatar try-on — *"Each person opts in, and the avatar can be deleted. The final go-ahead comes when this is scheduled and the provider's terms have been read (Q24)."*
- D17 candidates for stage E (`docs/ROADMAP.md` line 89–90): W11 garment fields, V4 colour as data, W6 wear log, W8 build around a piece, W13 suggest an outfit, W14 saved outfits, V7 outfit rules; later V6 tags, W7 gap report, W9 learning, W10 style settings, W12 wash tracking. Owner: *"The Outfits suggestion and saved Outfits seems important features."* A place in the list is not a commitment; each is built when real use supports it.
- Stage D (pantry presentation, `docs/ROADMAP.md` line 18): *"Every photo shares one style; enrichment per module; restore from backup proven"*; needs *"the owner's image-provider choice"*.
- **No local models on the live server** (owner, D-1024-15). **Model and provider choices are the owner's** (D-1024-16). **No provider or image spend in stage C.** Design quality is a first-class requirement of every screen slice (owner).
- Sensitive areas (`AGENTS.md`): the stored photos and files, the app database, the dispatch key and host — every plan touching one goes to the owner.
- Builder: every slice on Muse 1.3 xhigh, whose provider trains on what it reads; a sensitive slice (personal or production data) runs Terra 6.1 medium (Launcher desk D649).
- Measured: Muse breached its 1100 s stop twice (SG-271, SG-336 ≈1700 s): *"a page rebuild plus its old-test alignment is two slices, not one"*.

**tandpfun/wardrobe, read 2026-11-27 via the GitHub API (README, both `.agents/skills/*/SKILL.md`, `package.json`, function names of `src/App.jsx` and `scripts/import-job-api.mjs`):**
- README: *"Detects every garment in a photo with the OpenAI Responses API · Extracts clean product cutouts with the OpenAI Images API · Generates an optional modeled editorial preview · Keeps originals, jobs, generated images, and the JSON database local in `data/` · Supports drag, drop, paste, editing, review, regeneration, and approval."* Defaults: `OPENAI_VISION_MODEL gpt-5.4-mini`, `OPENAI_IMAGE_MODEL gpt-image-2`, `OPENAI_IMAGE_QUALITY high`; *"The importer stays disabled until you add OPENAI_API_KEY … and place a PNG reference photo of yourself at data/model-reference.png."*
- Data per item (import skill): `slug, name, part, color (hex), secondaryColor, tags (≤12), status (generate|hold|accepted), sourceRefs, unknowns`; `part` is one of `upperbody`, `wholebody_up` (jackets), `lowerbody`, `accessories_up`, `shoes`.
- Import rules (skill): *"Preserve only source-supported color, material, silhouette … Prefer omission over invented logos, text, pockets … Hold items whose defining construction cannot be recovered without substantial invention."* Cutouts are *reconstructed* by the image model on a chroma background, then keyed out locally (`removeChromaBackground`, `verifyNoChromaSpill`).
- Outfits (skill): *"exactly one top and one bottom, with an optional jacket, shoes, and restrained accessory"*; rules: tonal/analogous harmony, one statement piece, balance visual weight, plausible layering, diversify garment use. Each outfit gets a modeled photo of the user from the identity reference.
- App (function names): `GalleryItem`, `ItemViewer`, `ItemEditor`, `ColorControl`, `TagEditor`, filter by item type. Single user, one JSON file, no backup, no accounts.

**StorageGenie today (files to read):**

| What | Where |
|---|---|
| Asset core fields (no clothing fields; `asset_type`, `status`, `quantity`, `unit`, `condition`) | `backend/app/models/asset.py:19-45` |
| Facts about an asset are *assertions* (field path, source, confidence) | `backend/app/models/assertion.py` |
| Modules are plugins: a taxonomy is registered as data, *"Defining a new domain is a registration, never a migration"* | `backend/app/plugins/descriptor.py:1-12`, `registry.py`, `expiry_tracker.py` |
| Asset-to-asset links | `backend/app/models/relation.py` |
| Photos and files | `backend/app/models/evidence.py`, `backend/app/storage/` |
| AI providers: fake, opencode_go, router; image generation through OpenRouter (one key, image model is config) | `backend/app/services/providers/`, `backend/app/services/scene/openrouter.py:1-25` |
| Duplicate detection | `backend/app/services/dedup.py` |
| Screens; the temporary category→module map | `frontend/src/routes/`, `frontend/src/modules/temporaryCategoryModuleMap.ts` |
| Roadmap | `docs/ROADMAP.md` (whole file, 122 lines) |

## The questions — options WITHOUT the Architect's pick

**Q1 — Phasing.** What phases, in what order, from now to a usable Wardrobe? Options: **(a)** finish stage C (mock-product trial + one polish slice), then Wardrobe; **(b)** stop stage C now, start Wardrobe; **(c)** run Wardrobe first and do C's polish later. And within Wardrobe: **(i)** catalog → screens → outfits → AI import → modeled photos; **(ii)** AI import first (tandpfun's order: its value starts at import); **(iii)** another order.

**Q2 — Stage D (pantry presentation).** **(a)** park it, moving only its restore-from-backup proof into the first Wardrobe phase; **(b)** keep it before Wardrobe; **(c)** drop the restore proof too.

**Q3 — How garments are stored.** **(a)** a clothing plugin taxonomy on the existing asset, with garment fields as assertions; **(b)** new garment columns or table; **(c)** copy tandpfun's JSON shape as a separate store. And which fields in the first phase: tandpfun's (part, colour, second colour, tags) only, or also size, brand, material, season, warmth, formality, price.

**Q4 — How cutouts are made (photo → clean garment image).** **(a)** tandpfun's way: the image model reconstructs the garment, chroma-keyed locally (paid per image; may invent detail); **(b)** background removal that keeps the real pixels, run in the owner's browser on their device (free; the server runs no model); **(c)** a paid cloud background-removal API; **(d)** keep the plain photo, no cutout, until later.

**Q5 — Which image/vision provider for the AI import, and a spending limit.** **(a)** OpenAI directly, as tandpfun; **(b)** OpenRouter, already wired in `scene/openrouter.py`; **(c)** defer until the import phase. The choice is the owner's (D-1024-16); the question is what to recommend and when to ask.

**Q6 — Outfit suggestions.** **(a)** rules in code (tandpfun's styling rules + occasion + not worn recently), with weather entered by hand; **(b)** the same with live weather from a weather service (needs a location); **(c)** an LLM picks outfits; **(d)** saved outfits only, suggestions later.

**Q7 — Modeled photos of the owner (tandpfun's "modeled editorial preview" and lookbook).** **(a)** keep it as stage G with its own go-ahead (Q24), last; **(b)** bring it into the AI-import phase as an option; **(c)** drop it.

**Q8 — Testing without the owner.** The owner no longer trials screens. **(a)** every phase is tested on mock garments/products on a scratch copy, by the builder's screenshot slices and the Architect's audit; **(b)** add the Architect's own walk-through in a browser against the scratch copy; **(c)** something else.

## Closing question (G3)

What does tandpfun/wardrobe do *worse* than a better design would, for a household of more than one person (Q26) that wants a beautiful, trustworthy catalog of owned clothes? Name the improvements worth building and any that are not worth it. Evidence, or labelled `opinion`.
