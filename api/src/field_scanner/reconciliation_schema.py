"""Shapes of the reconciliation report the Lab screen reads."""

from __future__ import annotations

from enum import StrEnum
from typing import Any

from pydantic import BaseModel

from field_scanner.store.calibrations import CalibrationVersion


class DriftStatus(StrEnum):
    OK = "ok"
    DRIFT = "drift"
    INSUFFICIENT = "insufficient"


class ResidualRow(BaseModel):
    sample_id: str
    pit_block: str | None
    lab_batch: str | None
    reported_at: str
    calibration_version: int | None
    estimate: float
    lower: float
    upper: float
    lab_gar: float
    residual: float
    inside: bool


class DriftReport(BaseModel):
    status: DriftStatus
    window: int
    count: int
    hits: int | None = None
    p_value: float | None = None
    mean_residual: float | None = None
    message: str


class FieldBias(BaseModel):
    pairs: int
    total_moisture: float | None
    ash_dry: float | None


class RockCoverage(BaseModel):
    samples: int
    in_set: int
    observed: float | None
    target: float


class CalibrationSummary(BaseModel):
    version: int
    fitted_at: str
    trigger: str
    pairs: int
    rmse: float
    r_squared: float
    coefficients: dict[str, float]
    holdout: dict[str, Any]

    @classmethod
    def from_version(cls, version: CalibrationVersion) -> CalibrationSummary:
        model = version.model
        names = ("intercept", *model.feature_names)
        return cls(
            version=version.version,
            fitted_at=version.fitted_at,
            trigger=version.trigger,
            pairs=model.sample_count,
            rmse=round(model.rmse, 1),
            r_squared=round(model.r_squared, 3),
            coefficients={
                name: round(value, 3) for name, value in zip(names, model.coefficients, strict=True)
            },
            holdout=version.holdout,
        )


class ReconciliationReport(BaseModel):
    site_id: str
    level: float
    pairs: int
    mean_residual: float | None
    rmse: float | None
    interval_coverage: float | None
    residuals: list[ResidualRow]
    drift: DriftReport
    field_bias: FieldBias
    rock: RockCoverage
    calibrations: list[CalibrationSummary]
