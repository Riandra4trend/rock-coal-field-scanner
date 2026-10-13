"""Wire shapes for samples: what the app sends when a capture syncs, and what it reads back."""

from __future__ import annotations

from enum import StrEnum
from typing import Literal
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from field_scanner.coal.schemas import CoalEstimate, FieldProximateIn, Interval
from field_scanner.vision.screening import RockScreening
from field_scanner.xrf.flags import XrfSummary

SAMPLE_ID_PATTERN = r"^[A-Z0-9][A-Z0-9-]{2,31}$"
SITE_ID_PATTERN = r"^[a-z0-9][a-z0-9-]{1,39}$"
MAX_PHOTO_BASE64 = 11_000_000


class SampleStatus(StrEnum):
    SCREENED = "screened"
    DISPATCHED = "dispatched"
    ASSAYED = "assayed"


class CustodyEvent(StrEnum):
    CAPTURED = "captured"
    SYNCED = "synced"
    DISPATCHED = "dispatched"
    ASSAY_REPORTED = "assay_reported"


class GeoPoint(BaseModel):
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    accuracy_m: float | None = Field(default=None, ge=0.0, le=10_000.0)


class PhotoIn(BaseModel):
    media_type: Literal["image/jpeg", "image/png", "image/webp"]
    data_base64: str = Field(min_length=8, max_length=MAX_PHOTO_BASE64)


class SampleSubmission(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sample_id: str = Field(pattern=SAMPLE_ID_PATTERN)
    client_capture_id: UUID
    site_id: str = Field(pattern=SITE_ID_PATTERN)
    captured_at: AwareDatetime
    captured_by: str | None = Field(default=None, max_length=80)
    pit_block: str | None = Field(default=None, max_length=40)
    location: GeoPoint | None = None
    photo: PhotoIn | None = None
    field_proximate: FieldProximateIn | None = None
    pxrf_csv: str | None = Field(default=None, max_length=500_000)
    notes: str | None = Field(default=None, max_length=500)


class DispatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    lab_batch: str = Field(min_length=2, max_length=40)
    actor: str | None = Field(default=None, max_length=80)


class CustodyOut(BaseModel):
    event: str
    at: str
    actor: str | None
    detail: str | None


class CoalComparison(BaseModel):
    lab_gar_kcal_per_kg: float
    estimate: Interval
    residual_kcal_per_kg: float
    inside_interval: bool
    calibration_version: int | None


class MineralComparison(BaseModel):
    element: str
    pxrf_max_ppm: float | None
    assay_ppm: float
    method: str


class LabComparison(BaseModel):
    lab_name: str | None
    lab_batch: str | None
    reported_at: str
    coal: CoalComparison | None
    minerals: list[MineralComparison]
    lithology: str | None
    lithology_in_set: bool | None


class SampleView(BaseModel):
    sample_id: str
    site_id: str
    pit_block: str | None
    captured_at: str
    received_at: str
    captured_by: str | None
    location: GeoPoint | None
    notes: str | None
    status: SampleStatus
    lab_batch: str | None
    photo_url: str | None
    disclaimer: str
    field_proximate: FieldProximateIn | None
    rock: RockScreening | None
    coal: CoalEstimate | None
    xrf: XrfSummary | None
    custody: list[CustodyOut]
    lab: LabComparison | None


class SampleSummary(BaseModel):
    sample_id: str
    site_id: str
    pit_block: str | None
    captured_at: str
    captured_by: str | None
    status: SampleStatus
    top_class: str | None
    prediction_set: list[str]
    gar_kcal_per_kg: Interval | None
    raised_flags: list[str]
    photo_url: str | None


class SampleList(BaseModel):
    items: list[SampleSummary]
    count: int
