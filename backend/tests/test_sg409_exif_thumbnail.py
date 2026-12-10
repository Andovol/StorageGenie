"""SG-409 G6: the server frame proof (no product change).

An EXIF orientation-6 photo (640x480 stored, displayed 480x640) uploaded
through POST /v1/evidence must yield a 512 thumbnail that is already upright
(384x512) with no orientation tag left (0x0112 absent). The source is
asymmetric (left red, right blue) so orientation 6 (display = rotate 90
degrees clockwise) puts red on top: the test asserts the top thumbnail pixel
is red-dominant and the bottom one blue-dominant. JPEG compares channels,
never exact values.
"""

import io
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
TEST_ROOT = REPO_ROOT / "output" / "SG-409-scratch" / "sg409-exif"
TEST_STORAGE_ROOT = TEST_ROOT / "storage"
TEST_ROOT.mkdir(parents=True, exist_ok=True)
TEST_STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_ROOT / 'sg409-exif.db'}"
os.environ["STORAGE_ROOT"] = str(TEST_STORAGE_ROOT)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.config import settings  # noqa: E402
from app.db import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Household  # noqa: E402
from app.storage.local_store import thumbnail_path  # noqa: E402


@pytest.fixture
def db(monkeypatch):  # type: ignore[no-untyped-def]
    database_url = f"sqlite:///{TEST_ROOT / 'sg409-exif.db'}"
    storage_root = str(TEST_STORAGE_ROOT)
    monkeypatch.setenv("DATABASE_URL", database_url)
    monkeypatch.setenv("STORAGE_ROOT", storage_root)
    test_engine = create_engine(database_url, connect_args={"check_same_thread": False})
    Base.metadata.create_all(test_engine)
    factory = sessionmaker(bind=test_engine, expire_on_commit=False)
    monkeypatch.setattr(settings, "storage_root", storage_root)

    def override_get_db():  # type: ignore[no-untyped-def]
        request_session = factory()
        try:
            yield request_session
        finally:
            request_session.close()

    app.dependency_overrides[get_db] = override_get_db
    session = factory()
    household = Household(name="SG-409 Exif Household")
    session.add(household)
    session.commit()
    try:
        yield session, household.id
    finally:
        session.close()
        app.dependency_overrides.pop(get_db, None)
        test_engine.dispose()


def asymmetric_orientation6_bytes() -> bytes:
    image = Image.new("RGB", (640, 480), "blue")
    image.paste(Image.new("RGB", (320, 480), "red"), (0, 0))
    output = io.BytesIO()
    exif = Image.Exif()
    exif[0x0112] = 6
    image.save(output, format="JPEG", exif=exif.tobytes())
    return output.getvalue()


def test_orientation6_thumbnail_is_upright_untagged_red_on_top(db) -> None:  # type: ignore[no-untyped-def]
    _, household_id = db
    payload = asymmetric_orientation6_bytes()
    with TestClient(app) as client:
        response = client.post(
            "/v1/evidence",
            params={"household_id": household_id},
            files={"file": ("rotated.jpg", payload, "image/jpeg")},
        )

    assert response.status_code == 201
    thumb = thumbnail_path(response.json()["storage_key"], 512)
    assert thumb.exists()
    with Image.open(thumb) as derived:
        # 480x640 transposed frame scaled to fit 512 -> 384x512 portrait.
        assert derived.size == (384, 512)
        assert 0x0112 not in derived.getexif()
        rgb = derived.convert("RGB")
        top = rgb.getpixel((192, 64))
        bottom = rgb.getpixel((192, 448))
    assert top[0] > top[1] + 20 and top[0] > top[2] + 20
    assert bottom[2] > bottom[0] + 20 and bottom[2] > bottom[1] + 20
