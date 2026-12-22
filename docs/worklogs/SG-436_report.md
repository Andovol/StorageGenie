SG-436 | model=opencode-go/muse-ember-1.1 effort=xhigh (DISPATCH_MODEL/DISPATCH_EFFORT as received at preflight) | wd=/home/andrei/StorageGenie | remote=git@github.com:Andovol/StorageGenie.git | BASE ref=origin/automation resolved=7a6e85405713167f32f4049d2a0d62e48eae07f9 | WORK_HEAD=5178d326768cc3a34a6650694885a1fbef14b367
Own contract version line: none received (saying exactly that; project AGENTS.md line 0.79.2 not used as host evidence).
No DESIGN.md in this repo; values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners. Screenshots not in this slice.
Engine elapsed 417s to scratch removal (stamps 1797978509 -> 1797978926) against expected ~500s; stop rule (1300s) never approached.
Phase seconds from stamps: G0 preflight 16 (8509-8525); X11 BASE capture 83 (8525-8608); FAIL tests 47 (8608-8655); implementation 70 (8655-8725); PASS fix loop 18 (8725-8743); old-test updates 56 (8743-8799); gate 112 (8799-8911); commit/logs/report prep 15 (8911-8926). Sum 417.
Health: start 200 (G0 curl literal), end 200 (same literal, stamp 1797978921). No server started; no backend command run (no backend bytes changed).
npx absent on this lane: vitest and eslint ran from frontend/node_modules/.bin/ (same tools, packet spelling); npm used for build and make frontend-test.
Pre-change rg "Add clothing" frontend/src: WardrobeAddPage.tsx 4 headings + sg409 test only (T2/T3 titles+assertions); no other test missed by the packet list.
G1 slim bar built: WardrobeAddPage.tsx:373 grid minmax/auto/minmax minHeight44 marginBottom12; Cancel :384 to /wardrobe 13px height44 padding0; h1 Add garment 18px/600/margin0 in bar; hint :387 3/2/1 to go or Ready from photo+part+colour (:229).
G1 other headings built: household error :111, no household :120, saved :186 in WardrobeAddPage.tsx read Add garment in present page-header class.
G2 photo picker built: input inside label.file-pick visually hidden (absolute 1px opacity0, no display:none/hidden) WardrobeAddPage.tsx:307-320; big 230px dashed tile box :326 (height230, border ink-muted dashed, tile, 15px centred); with-photo outlined 44px label :347 text at :363 replaces old button; disabled while uploading/saving muted+not-allowed :339-340,:359-360; accept/capture/emptied value/Uploading…/error sentences unchanged.
G3 framed photo built: CropBox framed/extra props CropBox.tsx type+signature; outer full-width tile centred flex, img class sg436-framed-img CropBox.tsx:328 never enlarged (width auto, maxWidth100%); height cap tokens.css:553 230px, :558 420px at min-width640px; shade :347 0 0 0 9999px rgb(0 0 0/0.55) at crop percentages; marks MARK_STYLE CropBox.tsx:25 (4px strokes, 18px, #FFFFFF, corner at button centre drawn inward, aria-hidden child :395); extra row flex gap8 wrap with Add crop/Use whole photo.
G4 sentence built: CropBox.tsx:401-403 verbatim 13px ink-muted between frame and button row, only in framed look (add page mounts CropBox only with a photo); wording compared char-for-char against packet N3 in X3 test string equality (getByText exact).
G5 part built: ChoiceGroup columns prop ChoiceGroup.tsx:20, grid repeat(n,minmax(0,1fr)) :94 gap8 (gap6 only swatchOnly :95), centred text padding 0 4px; page columns={3} tone filled WardrobeAddPage.tsx:422.
G6 main colour built: ChoiceGroup swatchOnly ChoiceGroup.tsx:21,:103 button carries paletteFill itself, minWidth0/minHeight36/padding0, border ink-muted, aria-label+title=label, chosen double ring inset paper + link; page label row WardrobeAddPage.tsx:432 Not chosen muted then name fontWeight600; eight columns gap6.
G7 second colour built: WardrobeAddPage.tsx:49 secondOpen; row label+name-or-None+right button aria-expanded :464 reads Add/Remove; open renders hideLabel radiogroup Second colour (:479) 16 swatches no None option; Remove closes and clears colour2 in toggle onClick.
G8 side by side built: WardrobeAddPage.tsx:501 grid 1fr/1fr gap12 Label size + Whose :522 (same select id/values/order); people-load-failed line :540 moved outside grid full width; Name stays full width under.
G9 save built: WardrobeAddPage.tsx:244 saveButtonStyle (48px, 15px, 600, width100%, no border; enabled primary/primary-foreground, disabled tile/muted-foreground+not-allowed); button text Save garment :571 never changes; Saving… status only under button; missing-only line :234,:573 dynamic Choose … to save.; save error directly above button.
D-a built: shade own layer CropBox.tsx:~338 absolute inset0 overflow hidden pointerEvents none holding shadow element at crop place; crop area+handles separate later layer above it (DOM order).
D-b built: handles keep aria-label/position/transform/sg409-crop-handle/events; framed button transparent no border CropBox.tsx:388-389 + aria-hidden mark child :395; framed crop edge 1px #FFFFFF :365.
D-c built: fractions still from img live rect (toFraction unchanged in CropBox.tsx); sg426-photo-frame kept fit-content in both branches.
D-d built: no crop => no shade/no marks (condition framed&&value&&loaded on shade and existing crop-area condition); drag on photo still draws (startCreate unchanged).
D-e built: framed only sg426-photo-frame has touchAction none CropBox.tsx:309; outer tile and button row have no touchAction restriction framed-side.
D-f built: ChoiceGroup keyboard unchanged (roving tabIndex/arrows/Home/End in ChoiceGroup.tsx onKeyDown, both grids reuse it).
D-g built: swatchOnly fills via paletteFill (ChoiceGroup.tsx swatch branch) incl fallback hsl(var(--tile)); unknown slug still renders with aria-label from paletteLabel.
D-h built: 36px swatches ChoiceGroup swatch branch minHeight36; all other add-page controls remain >=44px (crop mouse handles excepted, class unchanged).
D-i built: Add another reset also setSecondOpen(false) (WardrobeAddPage.tsx saved reset block, beside setColour2(null)).
D-j built: Cancel in bar outside the save fieldset (bar :373 precedes fieldset), plain Link asks nothing, stays live during savePending.
FAIL log docs/worklogs/SG-436_fail.log: X1-X10 tests failed before change (17 failed, assertion failures), X11 control 2 passed before.
Subparts passing on BASE as packet expects: X4 initial no-crop-no-shade assertion; X6 ArrowRight keyboard logic (unreached pre-change because grid assertion failed first); X9 nothing-chosen line text (unreached pre-change because Save garment name failed first). No other subpart passed on BASE.
PASS: docs/worklogs/SG-436_pass.log (single-file run 19/19 and named run incl sg436), new tests run twice in gate below.
Gate docs/worklogs/SG-436_frontend-test.log: make frontend-test 110 files / 856 tests passed, 0 failed (before 109/837 + 19 new = 110/856 exact addition).
Gate docs/worklogs/SG-436_named1.log and SG-436_named2.log: named files sg436 sg434 sg430 sg426 sg422 sg418 sg414 sg411 sg409 twice, each 15 files / 171 tests passed, 0 failed.
Gate docs/worklogs/SG-436_eslint.log: eslint changed/new frontend files exit 0 no output. docs/worklogs/SG-436_build.log: build into scratch exit 0 (tsc included), built in 2.94s.
Old tests changed (A5) sg409: heading Add clothing -> Add garment (T2 assertion+title, T3 assertion+title); T14 second pick getByLabelText Take or choose a photo -> Choose another photo.
Old tests changed sg411: every Save query {name:"Save"} -> {name:"Save garment"} (19 added diff lines); every /Wearer/i -> /Whose/i (4); T1 main names textContent -> aria-label, second colour closed-then-Add with names from aria-label without None and none checked; T3 clicks Add before Cream; T6 second colour closed again (no radiogroup, Add aria-expanded false, None shown).
Old tests changed sg418: T6 clicks Add first so Second colour group exists for tab-stop loop; T7 Save -> Save garment; T8 rewritten: button background equals paletteFill control (was span fill + button not fill), name in aria-label/title, minHeight36.
Old tests changed sg426 (T7 add-page only; T5/T6 editor untouched): Save -> Save garment (6 added lines), /Wearer/i -> /Whose/i (1), second-upload label Take or choose a photo -> Choose another photo, and T7 input assertions old expect(captured input) -> new expect(getByLabelText Choose another photo) because G2 label swap remounts the input node (stale node stayed disabled; first failing assertion expect(input).not.toBeDisabled() = disabled, cause G2).
Old tests changed sg414: the one add-page save test Save -> Save garment (1).
Unchanged controls passed in gate: CropBox.sg409/sg411/sg426, ChoiceGroup.sg418, sg422 editor, sg430 gallery ChoiceGroup HTML (15-file named runs above are the comparison: 0 failed both runs).
A6 diff before push: git diff --stat origin/automation..HEAD = 17 files, 1061 insertions, 210 deletions, only ceiling files (3 source + tokens + 6 test files incl new sg436 + 7 SG-436 logs); no backend/deps/lockfile/migration/Docker/compose/.env/db/host bytes.
Scratch: rm -rf output/SG-436-scratch executed (exact path; ls output/ after showed only pre-existing SG-324-scratch and dispatch); no /tmp used; no frontend/output; frontend/dist untouched; git status --short clean before report commit.
A7 editor/gallery look changed -> caught by X11 BASE pins in sg436 test (CropBox/ChoiceGroup HTML equality) plus sg422/sg430 in named runs.
A7 crop saved with other fractions -> X4 shade percentages sg436 test:208-211 and sg411 T3 POST crop body in gate (0 failed).
A7 shade swallowing a drag -> X4 layer pointer-events none sg436 test:205 (attribute-level proof only).
A7 corner without handle -> X4 four marks inside named handles sg436 test:214-220.
A7 second colour saved after Remove -> X7 second test sg436 test:298 POST body has no colour2 key.
A7 colour with no readable name -> X6 aria-label==title loop sg436 test:253-258.
A7 disabled save looking enabled -> X9 sg436 test:345 and :395 backgroundColor contains --tile while disabled, --primary when ready :380.
A7 photo not keyboard-choosable -> X2 sg436 test:163 input focus() becomes activeElement, no display:none, no hidden attr.
A7 field lost on failed save -> sg411 T7/T8 value-kept assertions + sg426 T7 restore assertions in gate (0 failed).
A7 plain: jsdom does no layout; heights (230/420 cap, 44/48 controls), shade place, marks place and whole page length on 390x844 are unproven here and measured by the Architect in a browser.
REMAINING: browser screenshot/measurement pass by Architect (packet: one screenshot set follows all look slices); N9 whole-form-on-one-screen aimed ~1.2 screens, not fully achievable with top bar/Name/photo buttons staying.
UNCLEAR: none. Sentence placement note: G4 text rendered by CropBox framed branch (CropBox.tsx:401) so it sits between photo and row; editor unframed unchanged until its own slice.
Verification: PASS
