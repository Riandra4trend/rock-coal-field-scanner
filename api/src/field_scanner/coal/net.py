"""Net calorific value at constant pressure from the gross value, the calculation in ISO 1928.

``q_net = [q_gr,d - 212.2 H_d - 0.8 (O_d + N_d)] * (1 - 0.01 M) - 24.43 M`` in J/g, with the gross value
and hydrogen, oxygen and nitrogen on the dry basis (hydrogen excluding the hydrogen of moisture) and ``M``
the moisture of the basis the net value is wanted on (total moisture for NAR). The hydrogen term is the
latent heat of the water the coal's hydrogen forms on burning, the last term that of the moisture.
In kcal/kg on the as-received basis the same relation reads ``NAR = GAR - 50.68 H_ar - 5.835 TM``, which
is why NAR cannot be scaled from GAR without a hydrogen value.
"""

from __future__ import annotations

from field_scanner.coal.bases import check_percent
from field_scanner.errors import ValidationFailed
from field_scanner.messages import COAL_MESSAGES

HYDROGEN_J_PER_G = 212.2
OXYGEN_NITROGEN_J_PER_G = 0.8
MOISTURE_J_PER_G = 24.43
MAX_HYDROGEN = 15.0


def net_at_constant_pressure(
    gross_dry_j_per_g: float, hydrogen_dry: float, moisture: float, oxygen_nitrogen_dry: float = 0.0
) -> float:
    check_percent("moisture", moisture)
    if not 0.0 <= hydrogen_dry <= MAX_HYDROGEN:
        raise ValidationFailed(
            COAL_MESSAGES.OUT_OF_RANGE,
            details=[{"loc": ["hydrogen_dry"], "msg": COAL_MESSAGES.HYDROGEN_RANGE}],
        )
    corrected = (
        gross_dry_j_per_g - HYDROGEN_J_PER_G * hydrogen_dry - OXYGEN_NITROGEN_J_PER_G * oxygen_nitrogen_dry
    )
    return corrected * (1.0 - 0.01 * moisture) - MOISTURE_J_PER_G * moisture
