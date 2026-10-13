"""Helpers shared by the API tests: fixture paths and request bodies."""

import base64
import uuid
from pathlib import Path
from typing import Any

REPOSITORY = Path(__file__).resolve().parents[2]
PHOTOS = REPOSITORY / "fixtures" / "demo-photos"
PXRF = REPOSITORY / "fixtures" / "pxrf"


def photo(name: str = "coal_medium_rank-1.jpg") -> dict[str, str]:
    return {
        "media_type": "image/jpeg",
        "data_base64": base64.b64encode((PHOTOS / name).read_bytes()).decode("ascii"),
    }


def submission(sample_id: str, **overrides: Any) -> dict[str, Any]:
    body: dict[str, Any] = {
        "sample_id": sample_id,
        "client_capture_id": str(uuid.uuid5(uuid.NAMESPACE_URL, sample_id)),
        "site_id": "test-site",
        "captured_at": "2026-10-13T09:15:00+07:00",
        "captured_by": "Rina Kartika",
        "pit_block": "PB-01",
        "location": {"latitude": -0.9512, "longitude": 116.7034, "accuracy_m": 6.5},
        "photo": photo(),
    }
    body.update(overrides)
    return body
