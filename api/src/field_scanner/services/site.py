"""A site's own lab history: hydrogen, sulfur and equilibrium moisture, and the calibration pairs."""

from __future__ import annotations

import json
import sqlite3
import statistics
from dataclasses import dataclass

from field_scanner.coal.calibration import fit_linear, group_holdout
from field_scanner.coal.estimator import CALIBRATION_FEATURES, SiteCalibration, calibration_features
from field_scanner.coal.schemas import FieldProximateIn, SiteProfile
from field_scanner.lab_schema import LabRow
from field_scanner.store.calibrations import insert_calibration, latest_calibration
from field_scanner.store.records import site_lab_results, site_samples

UNKNOWN_GROUP = "unassigned"


@dataclass(frozen=True)
class CalibrationPair:
    sample_id: str
    group: str
    features: dict[str, float]
    lab_gar: float


def site_profile(connection: sqlite3.Connection, site_id: str) -> SiteProfile:
    rows = [
        LabRow.model_validate_json(record.payload_json) for record in site_lab_results(connection, site_id)
    ]
    hydrogen = tuple(row.hydrogen_daf for row in rows if row.hydrogen_daf is not None)
    sulfur = [row.sulfur_dry() for row in rows if row.sulfur_dry() is not None]
    equilibrium = [row.equilibrium_moisture for row in rows if row.equilibrium_moisture is not None]
    return SiteProfile(
        hydrogen_daf=hydrogen,
        sulfur_dry_median=statistics.median(value for value in sulfur if value is not None)
        if sulfur
        else None,
        equilibrium_moisture_median=statistics.median(equilibrium) if equilibrium else None,
    )


def calibration_pairs(connection: sqlite3.Connection, site_id: str) -> list[CalibrationPair]:
    labs = {
        record.sample_id: LabRow.model_validate_json(record.payload_json)
        for record in site_lab_results(connection, site_id)
    }
    pairs: list[CalibrationPair] = []
    for sample in site_samples(connection, site_id):
        lab = labs.get(sample.sample_id)
        if sample.field_json is None or lab is None or lab.coal_gar() is None:
            continue
        field = FieldProximateIn.model_validate_json(sample.field_json)
        pairs.append(
            CalibrationPair(
                sample.sample_id,
                sample.pit_block or UNKNOWN_GROUP,
                calibration_features(field),
                lab.coal_gar() or 0.0,
            )
        )
    return pairs


def current_calibration(connection: sqlite3.Connection, site_id: str) -> SiteCalibration | None:
    latest = latest_calibration(connection, site_id)
    return SiteCalibration(latest.version, latest.model) if latest else None


def refit(
    connection: sqlite3.Connection, site_id: str, fitted_at: str, trigger: str, level: float, minimum: int
) -> int | None:
    """Fit a new calibration version from every field-to-lab pair, when there are enough of them."""
    pairs = calibration_pairs(connection, site_id)
    if len(pairs) < minimum:
        return None
    rows = [pair.features for pair in pairs]
    targets = [pair.lab_gar for pair in pairs]
    model = fit_linear(rows, targets, CALIBRATION_FEATURES)
    holdout = group_holdout(rows, targets, [pair.group for pair in pairs], CALIBRATION_FEATURES, level)
    return insert_calibration(connection, site_id, fitted_at, trigger, model, holdout.to_json())


def dumps(value: object) -> str:
    return json.dumps(value, separators=(",", ":"))
