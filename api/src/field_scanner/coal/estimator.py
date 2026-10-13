"""Indicative coal quality from field measurements: calorific value with an interval, on every trade basis,
plus candidate ASTM D388 ranks. Every number carries its basis, unit and the reason it can be trusted.

The site calibration predicts GAR, the value a buyer reads, from three field features (dry, ash-free
volatile matter, total moisture and as-received ash) and was fitted on field-to-lab pairs, so its interval
absorbs the field kit's moisture and ash error. Fitting on the dry, ash-free basis and converting with the
field moisture looks cleaner, but in the synthetic study (field_scanner.demo.interval_study) its 90%
intervals held the lab GAR far less often than 90%, and less often the more pairs a site collects.
The other bases are converted from GAR through the ISO 1170 relationships with the field moisture and ash;
interval end points convert the same way, because each conversion is a positive factor.
"""

from __future__ import annotations

import statistics
from dataclasses import dataclass

from field_scanner.coal.bases import Basis, BasisContext, convert, dry_factor
from field_scanner.coal.calibration import LinearCalibration
from field_scanner.coal.dulong import gross_mj_per_kg
from field_scanner.coal.proximate import Proximate, from_measurements
from field_scanner.coal.rank_estimate import rank_for
from field_scanner.coal.schemas import (
    CalibrationRef,
    CoalEstimate,
    DryProximate,
    FieldBasis,
    FieldProximateIn,
    Interval,
    SiteProfile,
)
from field_scanner.coal.trade import nar_from_gar
from field_scanner.coal.units import kcal_per_kg_to_mj_per_kg, mj_per_kg_to_kcal_per_kg
from field_scanner.messages import COAL_MESSAGES

CALIBRATION_FEATURES = ("vm_daf", "total_moisture", "ash_ar")


@dataclass(frozen=True)
class SiteCalibration:
    version: int
    model: LinearCalibration


def field_proximate(field: FieldProximateIn) -> Proximate:
    basis = Basis(field.basis.value)
    moisture = field.total_moisture if field.basis is FieldBasis.AS_RECEIVED else field.air_dried_moisture
    return from_measurements(basis, moisture or 0.0, field.ash, field.volatile_matter, field.fixed_carbon)


def calibration_features(field: FieldProximateIn) -> dict[str, float]:
    proximate = field_proximate(field)
    context = BasisContext(total_moisture=field.total_moisture, air_dried_moisture=field.air_dried_moisture)
    return {
        "vm_daf": proximate.volatile_matter_daf(),
        "total_moisture": field.total_moisture,
        "ash_ar": convert(proximate.ash, proximate.basis, Basis.AS_RECEIVED, context),
    }


def convert_interval(interval: Interval, source: Basis, target: Basis, context: BasisContext) -> Interval:
    return Interval(
        estimate=convert(interval.estimate, source, target, context),
        lower=convert(interval.lower, source, target, context),
        upper=convert(interval.upper, source, target, context),
    )


def _sulfur(field: FieldProximateIn, proximate: Proximate, site: SiteProfile) -> tuple[float, str, str]:
    if field.total_sulfur is not None:
        context = BasisContext(
            total_moisture=field.total_moisture, air_dried_moisture=field.air_dried_moisture
        )
        return field.total_sulfur * dry_factor(proximate.basis, context), "field", COAL_MESSAGES.SULFUR_FIELD
    if site.sulfur_dry_median is not None:
        median = site.sulfur_dry_median
        return median, "site_median", COAL_MESSAGES.SULFUR_SITE.format(value=median)
    return 0.0, "assumed_zero", COAL_MESSAGES.SULFUR_ASSUMED


def _nar(
    field: FieldProximateIn, gar: Interval, ash_dry: float, site: SiteProfile
) -> tuple[Interval | None, list[str]]:
    moisture = field.total_moisture
    if field.ultimate is not None:
        oxygen_nitrogen = field.ultimate.oxygen + field.ultimate.nitrogen
        hydrogen = field.ultimate.hydrogen
        values = [
            nar_from_gar(value, moisture, hydrogen, oxygen_nitrogen)
            for value in (gar.estimate, gar.lower, gar.upper)
        ]
        return Interval(estimate=values[0], lower=values[1], upper=values[2]), [
            COAL_MESSAGES.NAR_FROM_ULTIMATE
        ]
    if not site.hydrogen_daf:
        return None, [COAL_MESSAGES.NAR_UNAVAILABLE]
    to_dry = (100.0 - ash_dry) / 100.0
    low, mid, high = min(site.hydrogen_daf), statistics.median(site.hydrogen_daf), max(site.hydrogen_daf)
    interval = Interval(
        estimate=nar_from_gar(gar.estimate, moisture, mid * to_dry),
        lower=nar_from_gar(gar.lower, moisture, high * to_dry),
        upper=nar_from_gar(gar.upper, moisture, low * to_dry),
    )
    history = COAL_MESSAGES.NAR_FROM_HISTORY.format(count=len(site.hydrogen_daf), low=low, high=high)
    return interval, [history, COAL_MESSAGES.NAR_WITHOUT_OXYGEN]


def estimate(
    field: FieldProximateIn,
    calibration: SiteCalibration | None,
    site: SiteProfile,
    level: float,
    min_pairs: int,
) -> CoalEstimate:
    proximate = field_proximate(field)
    dry = proximate.dry()
    context = BasisContext(field.total_moisture, field.air_dried_moisture, dry.ash)
    sulfur_dry, sulfur_source, sulfur_note = _sulfur(field, proximate, site)
    summary = DryProximate(
        ash=dry.ash,
        volatile_matter=dry.volatile_matter,
        fixed_carbon=dry.fixed_carbon,
        volatile_matter_daf=proximate.volatile_matter_daf(),
    )
    dulong = None
    notes = [sulfur_note]
    if field.ultimate is not None:
        ultimate = field.ultimate
        dulong = mj_per_kg_to_kcal_per_kg(
            gross_mj_per_kg(ultimate.carbon, ultimate.hydrogen, ultimate.oxygen, ultimate.sulfur)
        )
        notes.append(COAL_MESSAGES.DULONG_NOTE)
    if calibration is None:
        rank, rank_notes = rank_for(field, dry, None, sulfur_dry, sulfur_source, site)
        return CoalEstimate(
            level=level,
            calibration=None,
            proximate_dry=summary,
            rank=rank,
            dulong_gcv_dry_kcal_per_kg=dulong,
            notes=notes + rank_notes,
            unavailable_reason=COAL_MESSAGES.NO_CALIBRATION.format(count=min_pairs),
        )
    model = calibration.model
    prediction = model.predict(calibration_features(field), level)
    gar = Interval(estimate=prediction.estimate, lower=prediction.lower, upper=prediction.upper)
    daf = convert_interval(gar, Basis.AS_RECEIVED, Basis.DRY_ASH_FREE, context)
    gad = (
        convert_interval(gar, Basis.AS_RECEIVED, Basis.AIR_DRIED, context)
        if field.air_dried_moisture is not None
        else None
    )
    nar, nar_notes = _nar(field, gar, dry.ash, site)
    rank, rank_notes = rank_for(field, dry, daf, sulfur_dry, sulfur_source, site)
    basis_note = COAL_MESSAGES.BASIS_NOTE.format(
        version=calibration.version, pairs=model.sample_count, level=level
    )
    return CoalEstimate(
        level=level,
        calibration=CalibrationRef(
            version=calibration.version,
            pairs=model.sample_count,
            rmse_kcal_per_kg=model.rmse,
            r_squared=model.r_squared,
        ),
        proximate_dry=summary,
        gcv_daf_kcal_per_kg=daf,
        gcv_dry_kcal_per_kg=convert_interval(gar, Basis.AS_RECEIVED, Basis.DRY, context),
        gar_kcal_per_kg=gar,
        gad_kcal_per_kg=gad,
        nar_kcal_per_kg=nar,
        gar_mj_per_kg=Interval(
            estimate=kcal_per_kg_to_mj_per_kg(gar.estimate),
            lower=kcal_per_kg_to_mj_per_kg(gar.lower),
            upper=kcal_per_kg_to_mj_per_kg(gar.upper),
        ),
        rank=rank,
        dulong_gcv_dry_kcal_per_kg=dulong,
        notes=[basis_note, *notes, *nar_notes, *rank_notes],
    )
