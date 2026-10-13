"""Request and response shapes for coal quality: field inputs in, estimates with their basis out."""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from field_scanner.coal.bases import Basis

Percent = Field(ge=0.0, lt=100.0)


class FieldBasis(StrEnum):
    AS_RECEIVED = Basis.AS_RECEIVED.value
    AIR_DRIED = Basis.AIR_DRIED.value


class UltimateDry(BaseModel):
    """Ultimate analysis on the dry basis, per cent; hydrogen and oxygen exclude those of moisture."""

    model_config = ConfigDict(extra="forbid")
    carbon: float = Field(ge=0.0, le=100.0)
    hydrogen: float = Field(ge=0.0, le=15.0)
    oxygen: float = Field(ge=0.0, le=60.0)
    nitrogen: float = Field(default=0.0, ge=0.0, le=5.0)
    sulfur: float = Field(default=0.0, ge=0.0, le=15.0)


class FieldProximateIn(BaseModel):
    """Field kit values. Ash, volatile matter, fixed carbon and sulfur are on ``basis``."""

    model_config = ConfigDict(extra="forbid")
    basis: FieldBasis = FieldBasis.AS_RECEIVED
    total_moisture: float = Percent
    air_dried_moisture: float | None = Field(default=None, ge=0.0, lt=100.0)
    ash: float = Percent
    volatile_matter: float = Percent
    fixed_carbon: float | None = Field(default=None, ge=0.0, lt=100.0)
    total_sulfur: float | None = Field(default=None, ge=0.0, lt=20.0)
    agglomerating: bool | None = None
    ultimate: UltimateDry | None = None

    @model_validator(mode="after")
    def _air_dried_needs_its_moisture(self) -> FieldProximateIn:
        if self.basis is FieldBasis.AIR_DRIED and self.air_dried_moisture is None:
            raise ValueError("air_dried_moisture is required when basis is ad")
        return self


@dataclass(frozen=True)
class SiteProfile:
    """What the site's own lab history says about seams: hydrogen, sulfur and equilibrium moisture."""

    hydrogen_daf: tuple[float, ...] = ()
    sulfur_dry_median: float | None = None
    equilibrium_moisture_median: float | None = None


class Interval(BaseModel):
    estimate: float
    lower: float
    upper: float


class CalibrationRef(BaseModel):
    version: int
    pairs: int
    rmse_kcal_per_kg: float
    r_squared: float


class DryProximate(BaseModel):
    ash: float
    volatile_matter: float
    fixed_carbon: float
    volatile_matter_daf: float


class CoalRank(BaseModel):
    standard: Literal["ASTM D388"] = "ASTM D388"
    at_estimate: list[str]
    candidates: list[str]
    fixed_carbon_dmmf: float
    moist_mmf_btu_per_lb: Interval | None
    bed_moisture: float
    bed_moisture_source: Literal["equilibrium_moisture", "total_moisture"]
    sulfur_dry: float
    sulfur_source: Literal["field", "site_median", "assumed_zero"]


class CoalEstimate(BaseModel):
    level: float
    calibration: CalibrationRef | None
    proximate_dry: DryProximate
    gcv_daf_kcal_per_kg: Interval | None = None
    gcv_dry_kcal_per_kg: Interval | None = None
    gar_kcal_per_kg: Interval | None = None
    gad_kcal_per_kg: Interval | None = None
    nar_kcal_per_kg: Interval | None = None
    gar_mj_per_kg: Interval | None = None
    rank: CoalRank | None = None
    dulong_gcv_dry_kcal_per_kg: float | None = None
    notes: list[str] = Field(default_factory=list)
    unavailable_reason: str | None = None
