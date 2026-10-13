"""Coal rank by ASTM D388, with mineral-matter-free values from the Parr formulas.

Coals with 69 per cent or more dry, mineral-matter-free fixed carbon are ranked by fixed carbon alone;
the rest by moist, mineral-matter-free gross calorific value in Btu/lb, where "moist" means the coal's
natural bed moisture without surface water. Agglomerating character separates high volatile C bituminous
from subbituminous A in the 10,500 to 11,500 Btu/lb band, and moves an agglomerating anthracitic coal to
low volatile bituminous. It cannot be seen in a photo, so when it is unknown both candidates are returned.
"""

from __future__ import annotations

from enum import StrEnum

from field_scanner.coal.bases import PERCENT
from field_scanner.errors import ValidationFailed
from field_scanner.messages import COAL_MESSAGES


class RankGroup(StrEnum):
    LIGNITE_B = "lignite_b"
    LIGNITE_A = "lignite_a"
    SUBBITUMINOUS_C = "subbituminous_c"
    SUBBITUMINOUS_B = "subbituminous_b"
    SUBBITUMINOUS_A = "subbituminous_a"
    HIGH_VOLATILE_C_BITUMINOUS = "high_volatile_c_bituminous"
    HIGH_VOLATILE_B_BITUMINOUS = "high_volatile_b_bituminous"
    HIGH_VOLATILE_A_BITUMINOUS = "high_volatile_a_bituminous"
    MEDIUM_VOLATILE_BITUMINOUS = "medium_volatile_bituminous"
    LOW_VOLATILE_BITUMINOUS = "low_volatile_bituminous"
    SEMIANTHRACITE = "semianthracite"
    ANTHRACITE = "anthracite"
    META_ANTHRACITE = "meta_anthracite"


RANK_ORDER: tuple[RankGroup, ...] = tuple(RankGroup)
FIXED_CARBON_RANKING = 69.0
FIXED_CARBON_LIMITS: tuple[tuple[float, RankGroup], ...] = (
    (98.0, RankGroup.META_ANTHRACITE),
    (92.0, RankGroup.ANTHRACITE),
    (86.0, RankGroup.SEMIANTHRACITE),
    (78.0, RankGroup.LOW_VOLATILE_BITUMINOUS),
    (FIXED_CARBON_RANKING, RankGroup.MEDIUM_VOLATILE_BITUMINOUS),
)
ANTHRACITIC = frozenset({RankGroup.META_ANTHRACITE, RankGroup.ANTHRACITE, RankGroup.SEMIANTHRACITE})
AGGLOMERATING_BAND = (10_500.0, 11_500.0)
CALORIFIC_LIMITS: tuple[tuple[float, RankGroup], ...] = (
    (14_000.0, RankGroup.HIGH_VOLATILE_A_BITUMINOUS),
    (13_000.0, RankGroup.HIGH_VOLATILE_B_BITUMINOUS),
    (11_500.0, RankGroup.HIGH_VOLATILE_C_BITUMINOUS),
    (9_500.0, RankGroup.SUBBITUMINOUS_B),
    (8_300.0, RankGroup.SUBBITUMINOUS_C),
    (6_300.0, RankGroup.LIGNITE_A),
)
BOUNDARIES = (6_300.0, 8_300.0, 9_500.0, 10_500.0, 11_500.0, 13_000.0, 14_000.0)


def _parr_denominator(value: float) -> float:
    if value <= 0.0:
        raise ValidationFailed(
            COAL_MESSAGES.OUT_OF_RANGE, details=[{"loc": ["ash"], "msg": COAL_MESSAGES.PARR_DENOMINATOR}]
        )
    return value


def parr_dmmf_fixed_carbon(fixed_carbon: float, moisture: float, ash: float, sulfur: float) -> float:
    """Dry, mineral-matter-free fixed carbon, per cent. All inputs on one basis, in per cent."""
    denominator = _parr_denominator(PERCENT - (moisture + 1.08 * ash + 0.55 * sulfur))
    return (fixed_carbon - 0.15 * sulfur) / denominator * PERCENT


def parr_moist_mmf_btu(gross_btu_per_lb: float, ash: float, sulfur: float) -> float:
    """Moist, mineral-matter-free gross calorific value, Btu/lb. Inputs on the moist (bed moisture) basis."""
    denominator = _parr_denominator(PERCENT - (1.08 * ash + 0.55 * sulfur))
    return (gross_btu_per_lb - 50.0 * sulfur) / denominator * PERCENT


def _by_fixed_carbon(fixed_carbon_dmmf: float, agglomerating: bool | None) -> tuple[RankGroup, ...]:
    group = next(group for limit, group in FIXED_CARBON_LIMITS if fixed_carbon_dmmf >= limit)
    if group not in ANTHRACITIC or agglomerating is False:
        return (group,)
    if agglomerating:
        return (RankGroup.LOW_VOLATILE_BITUMINOUS,)
    return (group, RankGroup.LOW_VOLATILE_BITUMINOUS)


def _by_calorific(btu: float, agglomerating: bool | None) -> tuple[RankGroup, ...]:
    low, high = AGGLOMERATING_BAND
    if low <= btu < high:
        if agglomerating is None:
            return (RankGroup.SUBBITUMINOUS_A, RankGroup.HIGH_VOLATILE_C_BITUMINOUS)
        return (RankGroup.HIGH_VOLATILE_C_BITUMINOUS if agglomerating else RankGroup.SUBBITUMINOUS_A,)
    return (next((group for limit, group in CALORIFIC_LIMITS if btu >= limit), RankGroup.LIGNITE_B),)


def classify(
    fixed_carbon_dmmf: float, moist_mmf_btu: float | None, agglomerating: bool | None
) -> tuple[RankGroup, ...]:
    """Candidate rank groups, lowest rank first; one unless agglomerating character decides and is unknown."""
    if fixed_carbon_dmmf >= FIXED_CARBON_RANKING:
        return _by_fixed_carbon(fixed_carbon_dmmf, agglomerating)
    if moist_mmf_btu is None:
        return ()
    return _by_calorific(moist_mmf_btu, agglomerating)


def classify_interval(
    fixed_carbon_dmmf: float, btu_low: float, btu_high: float, agglomerating: bool | None
) -> tuple[RankGroup, ...]:
    """Every group a calorific interval reaches, lowest rank first."""
    if fixed_carbon_dmmf >= FIXED_CARBON_RANKING:
        return classify(fixed_carbon_dmmf, None, agglomerating)
    points = [btu_low, *(limit for limit in BOUNDARIES if btu_low < limit <= btu_high), btu_high]
    groups = {group for point in points for group in _by_calorific(point, agglomerating)}
    return tuple(group for group in RANK_ORDER if group in groups)
