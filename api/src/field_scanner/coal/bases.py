"""Reporting bases for coal analyses and the conversions between them (ISO 1170, ASTM D3180).

A quantity other than moisture (ash, volatile matter, fixed carbon, sulfur, calorific value) is moved to the
dry basis by dividing out the moisture of its basis, and to the dry, ash-free basis by also dividing out
the dry ash. Every conversion goes through the dry basis, so any pair of bases is covered by
``value_target = value_source * dry_factor(source) / dry_factor(target)``; for example air-dried to dry,
ash-free comes out as ``x * 100 / (100 - M_ad - A_ad)``, the ISO 1170 expression.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum

from field_scanner.errors import ValidationFailed
from field_scanner.messages import COAL_MESSAGES

PERCENT = 100.0


class Basis(StrEnum):
    AS_RECEIVED = "ar"
    AIR_DRIED = "ad"
    DRY = "d"
    DRY_ASH_FREE = "daf"


@dataclass(frozen=True)
class BasisContext:
    """What a conversion needs: total moisture (ar), air-dried moisture (ad) and ash on the dry basis."""

    total_moisture: float | None = None
    air_dried_moisture: float | None = None
    ash_dry: float | None = None


def check_percent(field: str, value: float | None) -> float:
    if value is None:
        raise ValidationFailed(
            COAL_MESSAGES.MISSING_INPUT, details=[{"loc": [field], "msg": COAL_MESSAGES.REQUIRED}]
        )
    if not 0.0 <= value < PERCENT:
        raise ValidationFailed(
            COAL_MESSAGES.OUT_OF_RANGE, details=[{"loc": [field], "msg": COAL_MESSAGES.PERCENT_RANGE}]
        )
    return value


def dry_factor(basis: Basis, context: BasisContext) -> float:
    """Multiply a value reported on ``basis`` by this factor to express it on the dry basis."""
    if basis is Basis.AS_RECEIVED:
        return PERCENT / (PERCENT - check_percent("total_moisture", context.total_moisture))
    if basis is Basis.AIR_DRIED:
        return PERCENT / (PERCENT - check_percent("air_dried_moisture", context.air_dried_moisture))
    if basis is Basis.DRY:
        return 1.0
    return (PERCENT - check_percent("ash_dry", context.ash_dry)) / PERCENT


def convert(value: float, source: Basis, target: Basis, context: BasisContext) -> float:
    if source is target:
        return value
    return value * dry_factor(source, context) / dry_factor(target, context)


def ash_on_dry_basis(ash: float, basis: Basis, context: BasisContext) -> float:
    """Ash moved to the dry basis; the dry, ash-free basis has no ash by definition."""
    if basis is Basis.DRY_ASH_FREE:
        raise ValidationFailed(
            COAL_MESSAGES.OUT_OF_RANGE, details=[{"loc": ["basis"], "msg": COAL_MESSAGES.NO_ASH_ON_DAF}]
        )
    return ash * dry_factor(basis, context)
