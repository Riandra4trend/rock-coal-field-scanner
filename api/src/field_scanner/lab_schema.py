"""One laboratory result row, as imported from the lab's CSV. Values are on the bases labs report them."""

from __future__ import annotations

from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from field_scanner.coal.trade import gar_from_gad
from scanner_core.classes import RockClass


class LabRow(BaseModel):
    model_config = ConfigDict(extra="ignore")
    sample_id: str = Field(min_length=3, max_length=32)
    reported_at: date
    lab_name: str | None = Field(default=None, max_length=80)
    lab_batch: str | None = Field(default=None, max_length=40)
    total_moisture: float | None = Field(default=None, ge=0.0, lt=100.0)
    air_dried_moisture: float | None = Field(default=None, ge=0.0, lt=100.0)
    ash_ad: float | None = Field(default=None, ge=0.0, lt=100.0)
    volatile_matter_ad: float | None = Field(default=None, ge=0.0, lt=100.0)
    fixed_carbon_ad: float | None = Field(default=None, ge=0.0, lt=100.0)
    total_sulfur_ad: float | None = Field(default=None, ge=0.0, lt=20.0)
    gross_ad_kcal_kg: float | None = Field(default=None, gt=0.0, lt=9000.0)
    hydrogen_daf: float | None = Field(default=None, ge=0.0, le=15.0)
    equilibrium_moisture: float | None = Field(default=None, ge=0.0, lt=100.0)
    au_fire_assay_ppm: float | None = Field(default=None, ge=0.0)
    cu_ppm: float | None = Field(default=None, ge=0.0)
    ni_pct: float | None = Field(default=None, ge=0.0, le=100.0)
    lithology: RockClass | None = None

    def coal_gar(self) -> float | None:
        if self.gross_ad_kcal_kg is None or self.total_moisture is None or self.air_dried_moisture is None:
            return None
        return gar_from_gad(self.gross_ad_kcal_kg, self.total_moisture, self.air_dried_moisture)

    def sulfur_dry(self) -> float | None:
        if self.total_sulfur_ad is None or self.air_dried_moisture is None:
            return None
        return self.total_sulfur_ad * 100.0 / (100.0 - self.air_dried_moisture)

    def ash_dry(self) -> float | None:
        if self.ash_ad is None or self.air_dried_moisture is None:
            return None
        return self.ash_ad * 100.0 / (100.0 - self.air_dried_moisture)
