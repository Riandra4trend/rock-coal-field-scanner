"""Assemble what the app reads about a sample: screening, estimate, flags, custody and the lab comparison."""

from __future__ import annotations

import sqlite3

from field_scanner.coal.schemas import CoalEstimate, FieldProximateIn
from field_scanner.lab_schema import LabRow
from field_scanner.messages import DISCLAIMER
from field_scanner.schemas import (
    CoalComparison,
    CustodyOut,
    GeoPoint,
    LabComparison,
    MineralComparison,
    SampleStatus,
    SampleSummary,
    SampleView,
)
from field_scanner.store.records import LabRecord, SampleRecord, custody_for, get_lab
from field_scanner.vision.screening import RockScreening
from field_scanner.xrf.flags import RAISED, XrfSummary

PPM_PER_PERCENT = 10_000.0
FIRE_ASSAY = "fire assay"
LAB_ASSAY = "lab assay"


def photo_url(record: SampleRecord) -> str | None:
    return f"/v1/samples/{record.sample_id}/photo" if record.photo_sha256 else None


def _rock(record: SampleRecord) -> RockScreening | None:
    return RockScreening.model_validate_json(record.rock_json) if record.rock_json else None


def _coal(record: SampleRecord) -> CoalEstimate | None:
    return CoalEstimate.model_validate_json(record.coal_json) if record.coal_json else None


def _xrf(record: SampleRecord) -> XrfSummary | None:
    return XrfSummary.model_validate_json(record.xrf_json) if record.xrf_json else None


def _pxrf_max(xrf: XrfSummary | None, element: str) -> float | None:
    if xrf is None:
        return None
    return next((flag.max_ppm for flag in xrf.flags if flag.element == element), None)


def lab_comparison(
    record: LabRecord, rock: RockScreening | None, coal: CoalEstimate | None, xrf: XrfSummary | None
) -> LabComparison:
    lab = LabRow.model_validate_json(record.payload_json)
    lab_gar = lab.coal_gar()
    coal_part = None
    if coal is not None and coal.gar_kcal_per_kg is not None and lab_gar is not None:
        estimate = coal.gar_kcal_per_kg
        coal_part = CoalComparison(
            lab_gar_kcal_per_kg=lab_gar,
            estimate=estimate,
            residual_kcal_per_kg=estimate.estimate - lab_gar,
            inside_interval=estimate.lower <= lab_gar <= estimate.upper,
            calibration_version=coal.calibration.version if coal.calibration else None,
        )
    assays = (
        ("Au", lab.au_fire_assay_ppm, FIRE_ASSAY),
        ("Cu", lab.cu_ppm, LAB_ASSAY),
        ("Ni", lab.ni_pct * PPM_PER_PERCENT if lab.ni_pct is not None else None, LAB_ASSAY),
    )
    minerals = [
        MineralComparison(
            element=element, pxrf_max_ppm=_pxrf_max(xrf, element), assay_ppm=value, method=method
        )
        for element, value, method in assays
        if value is not None
    ]
    lithology = lab.lithology.value if lab.lithology else None
    in_set = lithology in rock.prediction_set if rock is not None and lithology is not None else None
    return LabComparison(
        lab_name=lab.lab_name,
        lab_batch=lab.lab_batch,
        reported_at=lab.reported_at.isoformat(),
        coal=coal_part,
        minerals=minerals,
        lithology=lithology,
        lithology_in_set=in_set,
    )


def build_view(connection: sqlite3.Connection, record: SampleRecord) -> SampleView:
    rock, coal, xrf = _rock(record), _coal(record), _xrf(record)
    lab = get_lab(connection, record.sample_id)
    location = None
    if record.latitude is not None and record.longitude is not None:
        location = GeoPoint(
            latitude=record.latitude, longitude=record.longitude, accuracy_m=record.gps_accuracy_m
        )
    return SampleView(
        sample_id=record.sample_id,
        site_id=record.site_id,
        pit_block=record.pit_block,
        captured_at=record.captured_at,
        received_at=record.received_at,
        captured_by=record.captured_by,
        location=location,
        notes=record.notes,
        status=SampleStatus(record.status),
        lab_batch=record.lab_batch,
        photo_url=photo_url(record),
        disclaimer=DISCLAIMER,
        field_proximate=FieldProximateIn.model_validate_json(record.field_json)
        if record.field_json
        else None,
        rock=rock,
        coal=coal,
        xrf=xrf,
        custody=[
            CustodyOut(event=e.event, at=e.at, actor=e.actor, detail=e.detail)
            for e in custody_for(connection, record.sample_id)
        ],
        lab=lab_comparison(lab, rock, coal, xrf) if lab else None,
    )


def build_summary(record: SampleRecord) -> SampleSummary:
    rock, coal, xrf = _rock(record), _coal(record), _xrf(record)
    return SampleSummary(
        sample_id=record.sample_id,
        site_id=record.site_id,
        pit_block=record.pit_block,
        captured_at=record.captured_at,
        captured_by=record.captured_by,
        status=SampleStatus(record.status),
        top_class=rock.top_class if rock else None,
        prediction_set=rock.prediction_set if rock else [],
        gar_kcal_per_kg=coal.gar_kcal_per_kg if coal else None,
        raised_flags=[flag.element for flag in xrf.flags if flag.level in RAISED] if xrf else [],
        photo_url=photo_url(record),
    )
