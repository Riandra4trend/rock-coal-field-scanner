"""Stateless calculators: screen a photo, estimate coal quality, convert bases, rank, and parse pXRF."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from field_scanner.coal.bases import Basis, BasisContext, convert
from field_scanner.coal.estimator import estimate
from field_scanner.coal.rank import classify, parr_dmmf_fixed_carbon, parr_moist_mmf_btu
from field_scanner.coal.schemas import CoalEstimate, FieldProximateIn
from field_scanner.coal.units import kcal_per_kg_to_btu_per_lb, kcal_per_kg_to_mj_per_kg
from field_scanner.schemas import SITE_ID_PATTERN, PhotoIn
from field_scanner.services.intake import decode_photo
from field_scanner.services.site import current_calibration, site_profile
from field_scanner.state import AppState, get_state
from field_scanner.vision.screening import RockScreening, screen_photo
from field_scanner.xrf.flags import XrfSummary, summarise
from field_scanner.xrf.parser import XrfIssue, XrfReading, parse_xrf_csv

router = APIRouter(prefix="/v1", tags=["tools"])
State = Annotated[AppState, Depends(get_state)]


class ScreenRequest(BaseModel):
    photo: PhotoIn


class EstimateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    site_id: str = Field(pattern=SITE_ID_PATTERN)
    field: FieldProximateIn


class ConvertRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    value_kcal_per_kg: float = Field(gt=0.0, lt=10_000.0)
    source: Basis
    target: Basis
    total_moisture: float | None = Field(default=None, ge=0.0, lt=100.0)
    air_dried_moisture: float | None = Field(default=None, ge=0.0, lt=100.0)
    ash_dry: float | None = Field(default=None, ge=0.0, lt=100.0)


class ConvertResponse(BaseModel):
    basis: Basis
    kcal_per_kg: float
    mj_per_kg: float
    btu_per_lb: float


class RankRequest(BaseModel):
    """Proximate values and gross calorific value on the bed (inherent) moisture basis."""

    model_config = ConfigDict(extra="forbid")
    moisture: float = Field(ge=0.0, lt=100.0)
    ash: float = Field(ge=0.0, lt=100.0)
    fixed_carbon: float = Field(ge=0.0, lt=100.0)
    sulfur: float = Field(ge=0.0, lt=20.0)
    gross_kcal_per_kg: float | None = Field(default=None, gt=0.0, lt=10_000.0)
    agglomerating: bool | None = None


class RankResponse(BaseModel):
    standard: str = "ASTM D388"
    fixed_carbon_dmmf: float
    moist_mmf_btu_per_lb: float | None
    groups: list[str]


class XrfRequest(BaseModel):
    csv: str = Field(min_length=1, max_length=500_000)
    sample_id: str | None = None


class XrfResponse(BaseModel):
    readings: list[XrfReading]
    issues: list[XrfIssue]
    summary: XrfSummary


@router.post("/screen/photo")
def screen(request: ScreenRequest, state: State) -> RockScreening:
    data = decode_photo(request.photo, state.settings.max_photo_bytes)
    return screen_photo(data, state.bundle, state.settings.target_coverage)


@router.post("/coal/estimate")
def coal_estimate(request: EstimateRequest, state: State) -> CoalEstimate:
    settings = state.settings
    with state.database.transaction() as connection:
        calibration = current_calibration(connection, request.site_id)
        profile = site_profile(connection, request.site_id)
    return estimate(
        request.field, calibration, profile, settings.prediction_level, settings.min_calibration_pairs
    )


@router.post("/coal/convert")
def coal_convert(request: ConvertRequest) -> ConvertResponse:
    context = BasisContext(request.total_moisture, request.air_dried_moisture, request.ash_dry)
    value = convert(request.value_kcal_per_kg, request.source, request.target, context)
    return ConvertResponse(
        basis=request.target,
        kcal_per_kg=value,
        mj_per_kg=kcal_per_kg_to_mj_per_kg(value),
        btu_per_lb=kcal_per_kg_to_btu_per_lb(value),
    )


@router.post("/coal/rank")
def coal_rank(request: RankRequest) -> RankResponse:
    fixed_carbon = parr_dmmf_fixed_carbon(request.fixed_carbon, request.moisture, request.ash, request.sulfur)
    btu = None
    if request.gross_kcal_per_kg is not None:
        btu = parr_moist_mmf_btu(
            kcal_per_kg_to_btu_per_lb(request.gross_kcal_per_kg), request.ash, request.sulfur
        )
    groups = classify(fixed_carbon, btu, request.agglomerating)
    return RankResponse(
        fixed_carbon_dmmf=fixed_carbon, moist_mmf_btu_per_lb=btu, groups=[group.value for group in groups]
    )


@router.post("/xrf/parse")
def xrf_parse(request: XrfRequest, state: State) -> XrfResponse:
    parsed = parse_xrf_csv(request.csv, request.sample_id)
    summary = summarise(parsed.readings, state.xrf_rules)
    return XrfResponse(readings=parsed.readings, issues=parsed.issues, summary=summary)
