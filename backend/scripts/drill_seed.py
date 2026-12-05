#!/usr/bin/env python3
"""SG-375 synthetic seeder: fills every manifest section through the app's own API.

Only HTTP is used — no SQL, no storage writes, no app import. Starting from
its own household (``POST /v1/households``), it uploads generated PNGs
(``POST /v1/evidence``), creates assets (``POST /v1/assets``) with two sharing
one photo, classifies one (``POST
/v1/plugins/expiry-tracker/assets/{id}/classification``), edits one (``PATCH
/v1/assets/{id}`` — a second assertion), commits one photo-read fact through
the import/candidate flow (``POST /v1/imports``, ``POST
/v1/imports/{id}/run``, ``GET /v1/jobs/{id}/candidates``, ``GET
/v1/candidates/{id}``, ``POST /v1/candidates/{id}/decision`` accept) under the
fake provider, and marks one gone (``POST /v1/assets/{id}/gone``).

Premises established from the code (packet PB-1 hypotheses):
- One evidence may link to two assets through the API: ``asset_evidence`` is
  a many-to-many join (``app/models/evidence.py:8-14``) and ``create_asset``
  inserts one row per ``evidence_ids`` entry with no per-evidence uniqueness
  (``app/services/asset_service.py:78-83``); ``POST
  /v1/assets/{id}/evidence`` (``app/api/v1/assets.py:778``) attaches an
  existing evidence to another asset. The shared photo arises by creating two
  assets with the same ``evidence_ids`` entry (one row, two links).
- The fake provider makes no network call: ``FakeProvider._behave`` and
  ``ScriptedProvider.extract_items`` return static ``ProviderResult`` objects
  in-process (``app/services/providers/fake.py:35-58,102-116``); no httpx, no
  ``_post``, no SDK. The reader skips AI steps unless ``SG_CONSENT=true``
  (``app/services/providers/reader.py:104-110``). The default
  ``FakeProvider(mode="valid")`` payload is schema-INVALID by design
  (``backend/tests/test_provider_conformance.py``), so a zero-network
  extraction fact needs the schema-valid ``ScriptedProvider`` served under
  provider id ``"fake"`` through the named ``provider_registry`` seam — the
  same double family, the same id, still no network. Against a server whose
  registry holds the default fake, the import run ends ``FAILED`` and this
  seeder raises, naming the state, instead of faking the fact.
- ``SG_CONSENT=true`` is authorised here only with ``SG_PROVIDER_ID=fake``
  and every key blank (packet).

Safety: any base URL whose port is 8003 (whatever the host) or whose host is
not ``127.0.0.1``/``localhost`` is refused before any request is made; the
only other target is a ``TestClient``.
"""

from __future__ import annotations

import argparse
import io
import json
import random
from typing import Any
from urllib.parse import urlparse

import httpx
from PIL import Image

SEED_DEFAULT = 375
REFUSED_PORT = 8003
ALLOWED_HOSTS = frozenset({"127.0.0.1", "localhost"})

# Fixed display names: a fixed seed gives the same names and the same bytes.
NAMES = (
    "Drill Red Jacket",
    "Drill Blue Jeans",
    "Drill Green Scarf",
    "Drill Milk Bottle",
    "Drill Spare Batteries",
    "Drill Field Notebook",
)

HOUSEHOLD_NAME_PREFIX = "Drill Household"
CLASSIFICATION_CATEGORY = "food_beverages"
GONE_REASON = "used_up"
PHOTO_COUNT = 6


def validate_base_url(base_url: str) -> str:
    """Return the base URL, or raise ``ValueError`` naming why it is refused.

    Refused before any request: port 8003 on any host, any host outside
    ``127.0.0.1``/``localhost``, and values without a usable host.
    """
    try:
        parsed = urlparse(base_url if "://" in base_url else f"http://{base_url}")
        host = (parsed.hostname or "").lower()
        port = parsed.port
    except ValueError:
        raise ValueError(f"refused: base URL {base_url!r} has no usable host or port") from None
    if port == REFUSED_PORT:
        raise ValueError(
            f"refused: base URL {base_url!r} uses port 8003;"
            " the drill seeder never touches the live app port"
        )
    if host not in ALLOWED_HOSTS:
        raise ValueError(
            f"refused: base URL {base_url!r} host {host!r} is not local;"
            " only 127.0.0.1 or localhost are allowed"
        )
    return base_url.rstrip("/")


def _connect(base_url: str) -> httpx.Client:
    """Test seam: the one place a real HTTP connection is made (T3 patches it)."""
    return httpx.Client(base_url=base_url, timeout=30.0)


def png_bytes(rng: random.Random, index: int, size: int = 64) -> bytes:
    """One deterministic, structurally distinct PNG (Pillow, no metadata chunk)."""
    base = (rng.randrange(256), rng.randrange(256), rng.randrange(256))
    img = Image.new("RGB", (size, size), base)
    contrast = (255 - base[0], 255 - base[1], 255 - base[2])
    x0, y0 = rng.randrange(size // 2), rng.randrange(size // 2)
    width, height = size // 4 + rng.randrange(size // 2), size // 4 + rng.randrange(size // 2)
    for x in range(x0, min(size, x0 + width)):
        for y in range(y0, min(size, y0 + height)):
            img.putpixel((x, y), contrast)
    marker = (base[2], base[0], base[1])
    for k in range(index + 3):
        img.putpixel((k % size, (k * 5) % size), marker)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _checked(response: Any, method: str, path: str, expected: int = 200) -> Any:
    if response.status_code != expected:
        raise RuntimeError(
            f"SG-375 seed {method} {path} failed:"
            f" HTTP {response.status_code}: {response.text[:500]}"
        )
    return response.json()


def _seed_with(client: Any, seed: int) -> dict[str, Any]:
    rng = random.Random(seed)

    household = _checked(
        client.post("/v1/households", json={"name": f"{HOUSEHOLD_NAME_PREFIX} {seed}"}),
        "POST",
        "/v1/households",
        201,
    )
    household_id = str(household["id"])
    params = {"household_id": household_id}

    upload_ids: list[str] = []
    for index in range(PHOTO_COUNT):
        data = png_bytes(rng, index)
        uploaded = _checked(
            client.post(
                "/v1/evidence",
                params=params,
                files={"file": (f"drill-photo-{index}.png", data, "image/png")},
            ),
            "POST",
            "/v1/evidence",
            201,
        )
        upload_ids.append(str(uploaded["id"]))
    if len(set(upload_ids)) != PHOTO_COUNT:
        raise RuntimeError(
            "SG-375 seed: generated photos are not distinct bytes;"
            f" {PHOTO_COUNT} uploads gave {len(set(upload_ids))} evidence rows"
        )

    def _create(payload: dict[str, Any]) -> dict[str, Any]:
        return _checked(
            client.post("/v1/assets", params=params, json=payload), "POST", "/v1/assets", 201
        )

    shared = upload_ids[0]
    asset0 = _create(
        {
            "display_name": NAMES[0],
            "asset_type": "clothing",
            "quantity": 2.0,
            "unit": "pcs",
            "condition": "new",
            "evidence_ids": [shared],
        }
    )
    asset1 = _create(
        {
            "display_name": NAMES[1],
            "asset_type": "clothing",
            "quantity": 1.0,
            "unit": "pcs",
            "evidence_ids": [shared],
        }
    )
    asset2 = _create(
        {
            "display_name": NAMES[2],
            "asset_type": "accessory",
            "condition": "good",
            "evidence_ids": [upload_ids[1]],
        }
    )
    asset3 = _create(
        {
            "display_name": NAMES[3],
            "asset_type": "beverage",
            "quantity": 1.5,
            "unit": "L",
            "condition": "new",
            "evidence_ids": [upload_ids[2]],
        }
    )
    asset4 = _create(
        {
            "display_name": NAMES[4],
            "asset_type": "tool",
            "quantity": 4.0,
            "unit": "pcs",
            "evidence_ids": [upload_ids[3]],
        }
    )
    asset5 = _create(
        {
            "display_name": NAMES[5],
            "asset_type": "stationery",
            "quantity": 1.0,
            "unit": "pcs",
            "evidence_ids": [upload_ids[4]],
        }
    )

    classified = _checked(
        client.post(
            f"/v1/plugins/expiry-tracker/assets/{asset3['id']}/classification",
            params=params,
            json={"category": CLASSIFICATION_CATEGORY},
        ),
        "POST",
        "/v1/plugins/expiry-tracker/assets/{id}/classification",
    )
    if classified["classification"]["category"] != CLASSIFICATION_CATEGORY:
        raise RuntimeError(
            "SG-375 seed: classification did not stick:"
            f" {classified['classification'].get('category')!r}"
        )

    _checked(
        client.patch(
            f"/v1/assets/{asset3['id']}", params=params, json={"condition": "worn"}
        ),
        "PATCH",
        "/v1/assets/{id}",
    )

    gone = _checked(
        client.post(
            f"/v1/assets/{asset4['id']}/gone", params=params, json={"reason": GONE_REASON}
        ),
        "POST",
        "/v1/assets/{id}/gone",
    )
    if gone.get("gone_reason") != GONE_REASON:
        raise RuntimeError(f"SG-375 seed: gone reason did not stick: {gone.get('gone_reason')!r}")

    created = _checked(
        client.post("/v1/imports", params=params, json={"evidence_ids": [upload_ids[5]]}),
        "POST",
        "/v1/imports",
        201,
    )
    job_id = str(created["id"])
    ran = _checked(
        client.post(f"/v1/imports/{job_id}/run", params=params),
        "POST",
        "/v1/imports/{id}/run",
    )
    if ran.get("state") != "AWAITING_REVIEW":
        raise RuntimeError(
            "SG-375 seed: import did not reach AWAITING_REVIEW (fake provider gave no"
            f" extraction fact): state={ran.get('state')!r} errors={ran.get('errors')!r}"
        )
    candidates = _checked(
        client.get(f"/v1/jobs/{job_id}/candidates", params=params),
        "GET",
        "/v1/jobs/{id}/candidates",
    )
    items = candidates.get("items") or []
    if not items:
        raise RuntimeError("SG-375 seed: import produced no candidate")
    candidate_id = str(items[0]["id"])
    detail = _checked(
        client.get(f"/v1/candidates/{candidate_id}", params=params),
        "GET",
        "/v1/candidates/{id}",
    )
    if detail.get("dedup_matches"):
        raise RuntimeError(
            "SG-375 seed: import candidate is a duplicate, not a new photo-read fact:"
            f" {detail.get('dedup_matches')!r}"
        )
    decided = _checked(
        client.post(
            f"/v1/candidates/{candidate_id}/decision",
            params=params,
            json={"action": "accept"},
        ),
        "POST",
        "/v1/candidates/{id}/decision",
    )
    import_asset_id = decided.get("asset_id") or detail.get("asset_id")
    if not isinstance(import_asset_id, str):
        raise RuntimeError(f"SG-375 seed: accepted candidate made no asset: {decided!r}")

    return {
        "seed": seed,
        "household_id": household_id,
        "asset_ids": [
            str(asset0["id"]),
            str(asset1["id"]),
            str(asset2["id"]),
            str(asset3["id"]),
            str(asset4["id"]),
            str(asset5["id"]),
            str(import_asset_id),
        ],
        "evidence_ids": upload_ids,
        "import_job_id": job_id,
        "import_asset_id": str(import_asset_id),
    }


def seed(target: Any, seed: int = SEED_DEFAULT) -> dict[str, Any]:
    """Seed through the API: a base URL string, or a FastAPI ``TestClient``.

    A string is validated (port 8003 and non-local hosts refused) before any
    request; anything else is used as an HTTP client directly (tests).
    """
    if isinstance(target, str):
        base = validate_base_url(target)
        client = _connect(base)
        try:
            return _seed_with(client, seed)
        finally:
            client.close()
    return _seed_with(target, seed)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--seed", type=int, default=SEED_DEFAULT)
    args = parser.parse_args(argv)
    print(json.dumps(seed(args.base_url, seed=args.seed), indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
