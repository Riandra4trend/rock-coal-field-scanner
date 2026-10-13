"""Dulong's formula: gross calorific value from an ultimate analysis.

``HHV [MJ/kg] = 33.83 C + 144.3 (H - O/8) + 9.42 S`` with the elements as mass fractions on one basis; the
result is on that same basis. Several variants of the coefficients circulate; this is the commonly quoted
SI form. The formula assumes the oxygen is already bound to hydrogen, so it degrades as oxygen rises (low
rank coal), which is why it is reported only as a cross-check beside the site-calibrated estimate.
"""

from __future__ import annotations

from field_scanner.coal.bases import PERCENT
from field_scanner.errors import ValidationFailed
from field_scanner.messages import COAL_MESSAGES

CARBON_MJ_PER_KG = 33.83
HYDROGEN_MJ_PER_KG = 144.3
SULFUR_MJ_PER_KG = 9.42
OXYGEN_PER_HYDROGEN = 8.0


def gross_mj_per_kg(carbon: float, hydrogen: float, oxygen: float, sulfur: float) -> float:
    elements = {"carbon": carbon, "hydrogen": hydrogen, "oxygen": oxygen, "sulfur": sulfur}
    for field, value in elements.items():
        if not 0.0 <= value <= PERCENT:
            raise ValidationFailed(
                COAL_MESSAGES.OUT_OF_RANGE, details=[{"loc": [field], "msg": COAL_MESSAGES.PERCENT_RANGE}]
            )
    if sum(elements.values()) > PERCENT:
        raise ValidationFailed(
            COAL_MESSAGES.NOT_CLOSED, details=[{"loc": ["carbon"], "msg": COAL_MESSAGES.EXCEEDS_100}]
        )
    available_hydrogen = hydrogen - oxygen / OXYGEN_PER_HYDROGEN
    return (
        CARBON_MJ_PER_KG * carbon + HYDROGEN_MJ_PER_KG * available_hydrogen + SULFUR_MJ_PER_KG * sulfur
    ) / PERCENT
