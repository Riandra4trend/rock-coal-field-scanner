"""ASTM D388 rank for a field estimate: Parr values on the bed moisture basis, across the whole interval."""

from __future__ import annotations

from typing import Literal, cast

from field_scanner.coal.bases import Basis, BasisContext, convert
from field_scanner.coal.proximate import Proximate
from field_scanner.coal.rank import classify, classify_interval, parr_dmmf_fixed_carbon, parr_moist_mmf_btu
from field_scanner.coal.schemas import CoalRank, FieldProximateIn, Interval, SiteProfile
from field_scanner.coal.units import kcal_per_kg_to_btu_per_lb
from field_scanner.messages import COAL_MESSAGES

SulfurSource = Literal["field", "site_median", "assumed_zero"]


def bed_moisture(
    field: FieldProximateIn, site: SiteProfile
) -> tuple[float, Literal["equilibrium_moisture", "total_moisture"], str]:
    if site.equilibrium_moisture_median is not None:
        value = site.equilibrium_moisture_median
        return value, "equilibrium_moisture", COAL_MESSAGES.BED_MOISTURE_EQUILIBRIUM.format(value=value)
    return field.total_moisture, "total_moisture", COAL_MESSAGES.BED_MOISTURE_TOTAL


def _moist_mmf_btu(gross_daf: float, moisture: float, ash_dry: float, sulfur_dry: float) -> float:
    context = BasisContext(total_moisture=moisture, ash_dry=ash_dry)
    gross_moist = convert(gross_daf, Basis.DRY_ASH_FREE, Basis.AS_RECEIVED, context)
    ash_moist = convert(ash_dry, Basis.DRY, Basis.AS_RECEIVED, context)
    sulfur_moist = convert(sulfur_dry, Basis.DRY, Basis.AS_RECEIVED, context)
    return parr_moist_mmf_btu(kcal_per_kg_to_btu_per_lb(gross_moist), ash_moist, sulfur_moist)


def rank_for(
    field: FieldProximateIn,
    dry: Proximate,
    gross_daf: Interval | None,
    sulfur_dry: float,
    sulfur_source: str,
    site: SiteProfile,
) -> tuple[CoalRank | None, list[str]]:
    moisture, source, moisture_note = bed_moisture(field, site)
    fixed_carbon = parr_dmmf_fixed_carbon(dry.fixed_carbon, 0.0, dry.ash, sulfur_dry)
    btu: Interval | None = None
    if gross_daf is not None:
        btu = Interval(
            estimate=_moist_mmf_btu(gross_daf.estimate, moisture, dry.ash, sulfur_dry),
            lower=_moist_mmf_btu(gross_daf.lower, moisture, dry.ash, sulfur_dry),
            upper=_moist_mmf_btu(gross_daf.upper, moisture, dry.ash, sulfur_dry),
        )
    at_estimate = classify(fixed_carbon, btu.estimate if btu else None, field.agglomerating)
    if not at_estimate:
        return None, [COAL_MESSAGES.RANK_NEEDS_CALORIFIC]
    candidates = (
        classify_interval(fixed_carbon, btu.lower, btu.upper, field.agglomerating) if btu else at_estimate
    )
    notes = [moisture_note]
    if len(candidates) > len(at_estimate):
        notes.append(COAL_MESSAGES.RANK_RANGE)
    if len(at_estimate) > 1:
        notes.append(COAL_MESSAGES.AGGLOMERATING_UNKNOWN)
    rank = CoalRank(
        at_estimate=[group.value for group in at_estimate],
        candidates=[group.value for group in candidates],
        fixed_carbon_dmmf=fixed_carbon,
        moist_mmf_btu_per_lb=btu,
        bed_moisture=moisture,
        bed_moisture_source=source,
        sulfur_dry=sulfur_dry,
        sulfur_source=cast(SulfurSource, sulfur_source),
    )
    return rank, notes
