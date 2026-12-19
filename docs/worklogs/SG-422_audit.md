# SG-422 audit — W-d4: the hidden garment editor (Muse Ember 1.1, xhigh)

**Verdict: 96, no flag.** Engine **308 s by the wrapper** (09:40:54Z–09:46:02Z), 278 s by the builder's stamps, against ≈950 s expected (my estimate was three times too high). First slice on the paid `opencode-go/muse-ember-1.1`. Gate by the report and its logs: frontend **104 files / 769 passed, 0 failed** = 102/730 + 2/39 new, exact; 13 named files / 130 twice; eslint and build clean.

**Checked by me, not taken from the report:**
- `git diff --stat 64e6e225..d148354f`: 16 files, all inside the ceiling; no backend, CSS, dependency or old-test byte.
- `WardrobeEditPage.tsx` read whole against G3–G7, beside the viewer and the add page: version required before the form shows; `key` carries the load counter; `CropBox` mounted only after *Edit crop* or an upload; the late-save guard set and cleared in an effect; 409, 404 and other failures each on their own path.
- `garmentChanges.ts`, `patchGarment` and the moved `saveSentence` read; the moved body is unchanged in the diff.
- Both test files read in full: bodies compared whole (`toEqual`), `If-Match` `3` then `4`, deferred-promise cases for upload and late save.
- FAIL log: 28 editor tests fail, the unit file on its import, as the packet says.
- The 13 named files run locally from `frontend/`: **13 / 130 passed**.

**Deductions (−4, coder):**
- −2 the report names T13's pathname line as what catches a late save pulling the person back; `toHaveTextContent("/wardrobe")` also matches `/wardrobe/A`. The heading check on the next line does catch it, so the behaviour is proved, by another line than the one named. T2's path check is loose in the same way.
- −2 the report says T12 proves the page shown while the switch is off is wordless; T12 checks the heading and the request count only. T10 proves the words on the same component.

**Found by the audit, not in the packet (packet gap, not deducted) → I115:** fields and the photo input stay usable while a save is in flight; what is typed in that moment is lost when the save succeeds and the page moves to the viewer.

`slowest_waste`: none — the longest phase (gate, 88 s) was used.
`remaining`: none from the report.
