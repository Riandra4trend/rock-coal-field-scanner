"""Product version: the root ``package.json``, else ``APP_VERSION``, else ``dev``.

The root ``package.json`` is the single source of truth. A container image has no ``package.json`` next to
the installed package, so its build passes ``APP_VERSION`` in instead.
"""

from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path

REPOSITORY_ROOT = Path(__file__).resolve().parents[3]
VERSION_ENV = "APP_VERSION"
UNKNOWN_VERSION = "dev"


def package_version(path: Path) -> str | None:
    try:
        version = json.loads(path.read_text(encoding="utf-8")).get("version")
    except (OSError, ValueError, AttributeError):
        return None
    return version.strip() if isinstance(version, str) and version.strip() else None


@lru_cache(maxsize=1)
def app_version() -> str:
    return (
        package_version(REPOSITORY_ROOT / "package.json")
        or os.environ.get(VERSION_ENV, "").strip()
        or UNKNOWN_VERSION
    )
