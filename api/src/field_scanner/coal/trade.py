"""The calorific value expressions of Indonesian coal trade: GAR, GAD and NAR, in kcal/kg.

GAR (gross, as received) and GAD (gross, air dried) are the same gross value on two moisture bases, so
they convert with total and air-dried moisture alone. NAR (net, as received) also subtracts latent heat,
which needs hydrogen (ISO 1928, see :mod:`field_scanner.coal.net`).
"""

from __future__ import annotations

from field_scanner.coal.bases import Basis, BasisContext, convert
from field_scanner.coal.net import net_at_constant_pressure
from field_scanner.coal.units import j_per_g_to_kcal_per_kg, kcal_per_kg_to_j_per_g


def gar_from_gad(gad: float, total_moisture: float, air_dried_moisture: float) -> float:
    context = BasisContext(total_moisture=total_moisture, air_dried_moisture=air_dried_moisture)
    return convert(gad, Basis.AIR_DRIED, Basis.AS_RECEIVED, context)


def gad_from_gar(gar: float, total_moisture: float, air_dried_moisture: float) -> float:
    context = BasisContext(total_moisture=total_moisture, air_dried_moisture=air_dried_moisture)
    return convert(gar, Basis.AS_RECEIVED, Basis.AIR_DRIED, context)


def nar_from_gar(
    gar: float, total_moisture: float, hydrogen_dry: float, oxygen_nitrogen_dry: float = 0.0
) -> float:
    gross_dry = convert(gar, Basis.AS_RECEIVED, Basis.DRY, BasisContext(total_moisture=total_moisture))
    net = net_at_constant_pressure(
        kcal_per_kg_to_j_per_g(gross_dry), hydrogen_dry, total_moisture, oxygen_nitrogen_dry
    )
    return j_per_g_to_kcal_per_kg(net)
