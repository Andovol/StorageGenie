# SG-407 report — W-c1: garment photo + crop (API)

SG-407 | model `opencode-go/muse-spark-1.3-contributor` effort `xhigh` | workdir `/home/andrei/StorageGenie` | remote `origin git@github.com:Andovol/StorageGenie` | BASE ref `origin/automation`, resolved commit `4928b78071c7be0d848e8e8ea4d8b72e86bcdafd` | WORK_HEAD: this report's commit (carried in the notes receipt; parent `e32da955`) | engine ≈690 s vs ≈600 s | phases G0 ≈15 s, G1 ≈100 s, G2 ≈120 s, G3 ≈200 s, G4 ≈287 s, close ≈30 s (stamps `1796936833→…→1796937519`).

Contract version line received: none. (Lane denies the contract folder; no attempt made.)

## What changed (only `services/wardrobe.py`, `api/v1/wardrobe.py`)

- `FIELD_PHOTO = "plugin:wardrobe/photo"` (evidence id), `FIELD_CROP = "plugin:wardrobe/crop"` (`{x,y,w,h}` fractions); both in `WARDROBE_FIELDS`, so the one batched read carries them.
- Photo is NOT passed via `create_asset`'s `evidence_ids` (else `resolve_display_name` names the garment after the file); the service inserts `asset_evidence` itself (skip if pair exists), same transaction, before the one commit.
- Evidence check (exists, same household, `media_type` starts with `image/`) and crop check (exact keys `x,y,w,h`; numbers, bool excluded; `0≤x`, `0≤y`, `0<w`, `0<h`, `x+w≤1`, `y+h≤1`) run before any write; every failure is 422 with asset/assertion/link counts unchanged.
- Crop is a plain `dict` on the API models (my call); the service validates, so all crop errors are service 422s with nothing written.
- `_garment_to_dict` adds `photo` (`{evidence_id, crop|null}`, null without a photo) and `sources` `photo`/`crop` (`user`; `crop` only when a crop fact exists).
- Patch: new `evidence_id` changes the photo, keeps the old link row, clears the crop unless the same body sends one; `crop` alone edits, `crop: null` clears; crop on a photo-less garment → 422; `evidence_id: null` → always 422. Each edit moves `version` by exactly one.
- I102: the three bare `assert`s are now `if …: raise AssertionError` (same type, same control flow).

## Evidence

- Preflight: health 200 at start and end; G0 `git rev-parse HEAD origin/automation` → `4928b780…` twice (pair quoted in packet order).
- G1 `docs/worklogs/SG-407_notes.md`: composite-PK link table, `Evidence.household_id` non-null FK, upload pattern (`test_sg271_flow.py:69-83`), no exact key-set/`WARDROBE_FIELDS` assert needs an update (four near-misses named, all safe).
- FAIL `docs/worklogs/SG-407_fail.log`: C1–C6 fail on assertions, C7 passes; C2's second half (`.get("photo") is None`) also passes pre-change — both named before the change.
- PASS twice; gate `docs/worklogs/SG-407_gate.log`: `937 passed, 2 deselected` (930 + 7 new), 0 failed; `ruff check` clean on both product files and the new test; SG-405 P2–P4 pass.
- No live DB/stored file touched (all bytes under `output/SG-407-scratch/`, since removed via exactly `rm -rf output/SG-407-scratch`); no key/`.env`; no spend.

## Vacuity (PB-3): each failure named by its catching assertion

- Photo-named garment: `test_c1:158` (`display_name is None`). Foreign photo: `test_c3:202`. Bad crop bounds: `:214`–`:220`. Crop without photo: `:212`, `:283`. Partial write on 422: `bad()` counts equality `:198`–`:199` + I104 as `:205`–`:211`. Changed original: `:160`, `:163`. Deleted old link: `:249`. Crop surviving photo change: `:247`. Per-garment query: `:328` (`n1 == n3`). Bare assert left: `:343` (`bad == []`). Switch-off answer: `:355`–`:356`. No check lacks a catcher.

## Scope

Written: the two product files, `backend/tests/test_sg407_garment_photo.py`, `docs/worklogs/SG-407{,_notes,_fail,_pass,_gate}`. Nothing else. Staged by exact path; no stash; status clean apart from pre-existing untracked `output/` (`dispatch`, `SG-324-scratch`).

Verification: PASS
