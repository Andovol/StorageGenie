# SG-407 notes (G1 — read, no product change)

## (1) `asset_evidence` table (`backend/app/models/evidence.py:8-14`)

Columns: `asset_id` String(36), FK `asset.id` ondelete CASCADE, **primary_key=True**;
`evidence_id` String(36), FK `evidence.id` ondelete CASCADE, **primary_key=True**;
`created_at` DateTime(timezone=True), server_default now(), nullable=False.
A duplicate `(asset_id, evidence_id)` row is refused: the two columns form a
composite primary key, so a second insert of the same pair raises IntegrityError.
`asset_service.py:80-85` inserts via `db.execute(asset_evidence.insert(), [...])`.

## (2) `Evidence.household_id` (`backend/app/models/evidence.py:21-23`)

`Mapped[str]`, String(36), FK `household.id` ondelete CASCADE, **nullable=False**,
indexed. Every evidence row belongs to exactly one household.

## (3) Existing evidence upload (multipart PNG)

`backend/tests/test_sg271_flow.py:69-83`: `_png(color)` builds a 48x48 PNG via
PIL (`Image.new("RGB", (48, 48), color)`, saved as PNG); `_upload` posts it as
multipart — `client.post("/v1/evidence", params={"household_id": ...},
files={"file": (name, _png(color), "image/png")})` → 201, returns `id`.
Also `backend/tests/test_evidence_upload.py:188-204` (TIFF/classic variant).

## (4) SG-403/SG-405 exact-shape assertions — expected update: NONE (UNVERIFIED)

Searched both files for exact response key sets / `WARDROBE_FIELDS` value asserts.
No test asserts `set(data.keys()) == ...`, `.keys()`, or `WARDROBE_FIELDS`.
Near-misses found (none needs an update, because the new `photo`/`sources`
entries appear only when a photo fact exists and these garments have none):
- `test_sg403_wardrobe_api.py:120` — exact `sources` dict (no-photo garment; unchanged).
- `test_sg403_wardrobe_api.py:155` — exact `sources` dict (no-photo garment; unchanged).
- `test_sg403_wardrobe_api.py:255` (`assert data == created`) and
  `test_sg405_wardrobe_patch.py:113` (`assert r.json() == {**created}`) —
  round-trip equality; both sides go through `_garment_to_dict`, so a new
  `photo` key stays equal.
- `test_sg405_wardrobe_patch.py:118-120` — subset loop (`for key in (...)`),
  not an exact set.
