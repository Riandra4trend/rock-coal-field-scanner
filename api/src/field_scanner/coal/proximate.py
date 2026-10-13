"""Proximate analysis (moisture, ash, volatile matter, fixed carbon) on one stated basis.

Fixed carbon is not measured: the standards define it by difference, ``100 - M - A - VM``. A supplied fixed
carbon is accepted only when the four values close to 100 per cent within a small tolerance.
"""

from __future__ import annotations

from dataclasses import dataclass

from field_scanner.coal.bases import PERCENT, Basis, BasisContext, check_percent, convert
from field_scanner.errors import ValidationFailed
from field_scanner.messages import COAL_MESSAGES

CLOSURE_TOLERANCE = 0.5


@dataclass(frozen=True)
class Proximate:
    basis: Basis
    moisture: float
    ash: float
    volatile_matter: float
    fixed_carbon: float

    def dry(self) -> Proximate:
        context = basis_context_for(self)
        return Proximate(
            basis=Basis.DRY,
            moisture=0.0,
            ash=convert(self.ash, self.basis, Basis.DRY, context),
            volatile_matter=convert(self.volatile_matter, self.basis, Basis.DRY, context),
            fixed_carbon=convert(self.fixed_carbon, self.basis, Basis.DRY, context),
        )

    def volatile_matter_daf(self) -> float:
        organic = self.volatile_matter + self.fixed_carbon
        if organic <= 0.0:
            raise ValidationFailed(
                COAL_MESSAGES.OUT_OF_RANGE,
                details=[{"loc": ["volatile_matter"], "msg": COAL_MESSAGES.NO_ORGANIC}],
            )
        return self.volatile_matter * PERCENT / organic


def basis_context_for(proximate: Proximate) -> BasisContext:
    if proximate.basis is Basis.AS_RECEIVED:
        return BasisContext(total_moisture=proximate.moisture)
    if proximate.basis is Basis.AIR_DRIED:
        return BasisContext(air_dried_moisture=proximate.moisture)
    return BasisContext()


def from_measurements(
    basis: Basis, moisture: float, ash: float, volatile_matter: float, fixed_carbon: float | None = None
) -> Proximate:
    if basis not in (Basis.AS_RECEIVED, Basis.AIR_DRIED, Basis.DRY):
        raise ValidationFailed(
            COAL_MESSAGES.OUT_OF_RANGE, details=[{"loc": ["basis"], "msg": COAL_MESSAGES.PROXIMATE_BASIS}]
        )
    if basis is Basis.DRY and moisture != 0.0:
        raise ValidationFailed(
            COAL_MESSAGES.OUT_OF_RANGE,
            details=[{"loc": ["moisture"], "msg": COAL_MESSAGES.DRY_HAS_NO_MOISTURE}],
        )
    for field, value in (("moisture", moisture), ("ash", ash), ("volatile_matter", volatile_matter)):
        check_percent(field, value)
    if fixed_carbon is None:
        fixed_carbon = PERCENT - moisture - ash - volatile_matter
        if fixed_carbon < 0.0:
            raise ValidationFailed(
                COAL_MESSAGES.NOT_CLOSED,
                details=[{"loc": ["volatile_matter"], "msg": COAL_MESSAGES.EXCEEDS_100}],
            )
    else:
        check_percent("fixed_carbon", fixed_carbon)
        total = moisture + ash + volatile_matter + fixed_carbon
        if abs(total - PERCENT) > CLOSURE_TOLERANCE:
            raise ValidationFailed(
                COAL_MESSAGES.NOT_CLOSED, details=[{"loc": ["fixed_carbon"], "msg": COAL_MESSAGES.CLOSURE}]
            )
    return Proximate(basis, moisture, ash, volatile_matter, fixed_carbon)
