"""Runtime settings from environment variables (see .env.example). No secret is needed to run locally."""

from __future__ import annotations

import os
from pathlib import Path

from pydantic import BaseModel, Field

from field_scanner.version import REPOSITORY_ROOT

PREFIX = "SCANNER_"


class Settings(BaseModel):
    env: str = "development"
    log_level: str = "info"
    data_dir: Path = REPOSITORY_ROOT / "data"
    database_path: Path | None = None
    model_dir: Path = REPOSITORY_ROOT / "models" / "rock-texture"
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:8081", "http://localhost:4173"]
    )
    target_coverage: float = Field(default=0.9, gt=0.5, lt=1.0)
    prediction_level: float = Field(default=0.9, gt=0.5, lt=1.0)
    min_calibration_pairs: int = Field(default=8, ge=5)
    max_photo_bytes: int = Field(default=8_000_000, gt=0)
    max_csv_bytes: int = Field(default=500_000, gt=0)
    xrf_thresholds: Path | None = None

    @property
    def database(self) -> Path:
        return self.database_path or self.data_dir / "scanner.db"

    @property
    def photo_dir(self) -> Path:
        return self.data_dir / "photos"


def load_settings() -> Settings:
    values: dict[str, object] = {}
    for name in Settings.model_fields:
        raw = os.environ.get(PREFIX + name.upper())
        if raw is None or raw == "":
            continue
        values[name] = (
            [item.strip() for item in raw.split(",") if item.strip()] if name == "cors_origins" else raw
        )
    if level := os.environ.get("LOG_LEVEL"):
        values.setdefault("log_level", level)
    return Settings.model_validate(values)
