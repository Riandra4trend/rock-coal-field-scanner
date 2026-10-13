"""Reconciliation: compare each as-screened estimate with its assay, and watch for drift.

Residuals use the estimate the field team actually saw, with the calibration version of that moment, so a
refit never rewrites history. Drift is judged on the most recent lab results: if fewer fall inside their
stated intervals than the nominal level makes plausible (one-sided binomial test), or if their mean
residual is both practically large and statistically clear, the report says the calibration may have
drifted. Prediction sets get the same treatment against lab-logged lithology.
"""

from __future__ import annotations

import math
import sqlite3
import statistics

from field_scanner.coal.estimator import field_proximate
from field_scanner.coal.schemas import CoalEstimate, FieldProximateIn
from field_scanner.lab_schema import LabRow
from field_scanner.messages import LAB_MESSAGES
from field_scanner.reconciliation_schema import (
    CalibrationSummary,
    DriftReport,
    DriftStatus,
    FieldBias,
    ReconciliationReport,
    ResidualRow,
    RockCoverage,
)
from field_scanner.store.calibrations import calibration_history
from field_scanner.store.records import SampleRecord, site_lab_results, site_samples
from field_scanner.vision.screening import RockScreening

DRIFT_WINDOW = 10
DRIFT_P_VALUE = 0.05
PRACTICAL_BIAS = 100.0


def binomial_cdf(successes: int, trials: int, probability: float) -> float:
    return sum(
        math.comb(trials, k) * probability**k * (1 - probability) ** (trials - k)
        for k in range(successes + 1)
    )


def drift_report(rows: list[ResidualRow], level: float) -> DriftReport:
    recent = rows[-DRIFT_WINDOW:]
    if len(recent) < DRIFT_WINDOW:
        return DriftReport(
            status=DriftStatus.INSUFFICIENT,
            window=DRIFT_WINDOW,
            count=len(recent),
            message=LAB_MESSAGES.TOO_FEW_FOR_DRIFT,
        )
    hits = sum(row.inside for row in recent)
    p_value = binomial_cdf(hits, len(recent), level)
    residuals = [row.residual for row in recent]
    mean = statistics.fmean(residuals)
    standard_error = statistics.stdev(residuals) / math.sqrt(len(residuals))
    status, message = DriftStatus.OK, LAB_MESSAGES.NO_DRIFT
    if p_value < DRIFT_P_VALUE:
        status, message = DriftStatus.DRIFT, LAB_MESSAGES.DRIFT_COVERAGE.format(hits=hits, count=len(recent))
    elif abs(mean) > PRACTICAL_BIAS and abs(mean) > 2.0 * standard_error:
        status, message = DriftStatus.DRIFT, LAB_MESSAGES.DRIFT_BIAS.format(bias=mean)
    return DriftReport(
        status=status,
        window=DRIFT_WINDOW,
        count=len(recent),
        hits=hits,
        p_value=round(p_value, 4),
        mean_residual=round(mean, 1),
        message=message,
    )


def _residual(sample: SampleRecord, lab: LabRow) -> ResidualRow | None:
    lab_gar = lab.coal_gar()
    if sample.coal_json is None or lab_gar is None:
        return None
    coal = CoalEstimate.model_validate_json(sample.coal_json)
    gar = coal.gar_kcal_per_kg
    if gar is None:
        return None
    return ResidualRow(
        sample_id=sample.sample_id,
        pit_block=sample.pit_block,
        lab_batch=lab.lab_batch,
        reported_at=lab.reported_at.isoformat(),
        calibration_version=coal.calibration.version if coal.calibration else None,
        estimate=round(gar.estimate, 1),
        lower=round(gar.lower, 1),
        upper=round(gar.upper, 1),
        lab_gar=round(lab_gar, 1),
        residual=round(gar.estimate - lab_gar, 1),
        inside=gar.lower <= lab_gar <= gar.upper,
    )


def _field_bias(pairs: list[tuple[SampleRecord, LabRow]]) -> FieldBias:
    moisture, ash = [], []
    for sample, lab in pairs:
        if sample.field_json is None:
            continue
        field = FieldProximateIn.model_validate_json(sample.field_json)
        if lab.total_moisture is not None:
            moisture.append(field.total_moisture - lab.total_moisture)
        lab_ash = lab.ash_dry()
        if lab_ash is not None:
            ash.append(field_proximate(field).dry().ash - lab_ash)
    return FieldBias(
        pairs=len(moisture),
        total_moisture=round(statistics.fmean(moisture), 2) if moisture else None,
        ash_dry=round(statistics.fmean(ash), 2) if ash else None,
    )


def _rock_coverage(pairs: list[tuple[SampleRecord, LabRow]], target: float) -> RockCoverage:
    checked = [
        lab.lithology.value in RockScreening.model_validate_json(sample.rock_json).prediction_set
        for sample, lab in pairs
        if sample.rock_json and lab.lithology is not None
    ]
    return RockCoverage(
        samples=len(checked),
        in_set=sum(checked),
        observed=sum(checked) / len(checked) if checked else None,
        target=target,
    )


def reconcile(
    connection: sqlite3.Connection, site_id: str, level: float, target_coverage: float
) -> ReconciliationReport:
    labs = {
        record.sample_id: LabRow.model_validate_json(record.payload_json)
        for record in site_lab_results(connection, site_id)
    }
    pairs = [
        (sample, labs[sample.sample_id])
        for sample in site_samples(connection, site_id)
        if sample.sample_id in labs
    ]
    rows = sorted(
        (row for row in (_residual(s, lab) for s, lab in pairs) if row),
        key=lambda row: (row.reported_at, row.sample_id),
    )
    residuals = [row.residual for row in rows]
    history = calibration_history(connection, site_id)
    return ReconciliationReport(
        site_id=site_id,
        level=level,
        pairs=len(rows),
        mean_residual=round(statistics.fmean(residuals), 1) if residuals else None,
        rmse=round(math.sqrt(statistics.fmean([r * r for r in residuals])), 1) if residuals else None,
        interval_coverage=round(sum(row.inside for row in rows) / len(rows), 3) if rows else None,
        residuals=rows,
        drift=drift_report(rows, level),
        field_bias=_field_bias(pairs),
        rock=_rock_coverage(pairs, target_coverage),
        calibrations=[CalibrationSummary.from_version(version) for version in history],
    )
