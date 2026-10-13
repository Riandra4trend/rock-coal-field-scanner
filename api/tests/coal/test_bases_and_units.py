import pytest
from hypothesis import given
from hypothesis import strategies as st

from field_scanner.coal.bases import Basis, BasisContext, convert
from field_scanner.coal.trade import gad_from_gar, gar_from_gad
from field_scanner.coal.units import (
    btu_per_lb_to_kcal_per_kg,
    j_per_g_to_kcal_per_kg,
    kcal_per_kg_to_btu_per_lb,
    kcal_per_kg_to_j_per_g,
    kcal_per_kg_to_mj_per_kg,
    mj_per_kg_to_kcal_per_kg,
)
from field_scanner.errors import ValidationFailed

moisture = st.floats(min_value=0.0, max_value=60.0, allow_nan=False)
ash = st.floats(min_value=0.0, max_value=60.0, allow_nan=False)
value = st.floats(min_value=0.01, max_value=9000.0, allow_nan=False)
bases = st.sampled_from(list(Basis))


@given(value, bases, bases, moisture, moisture, ash)
def test_every_basis_pair_round_trips(
    x: float, source: Basis, target: Basis, tm: float, mad: float, ash_d: float
) -> None:
    context = BasisContext(total_moisture=tm, air_dried_moisture=mad, ash_dry=ash_d)
    there = convert(x, source, target, context)
    assert convert(there, target, source, context) == pytest.approx(x, rel=1e-9)


@given(value, moisture, ash)
def test_air_dried_to_daf_matches_the_iso_1170_expression(x: float, mad: float, ash_ad: float) -> None:
    ash_dry = ash_ad * 100.0 / (100.0 - mad)
    if ash_dry >= 99.0:
        return
    context = BasisContext(air_dried_moisture=mad, ash_dry=ash_dry)
    expected = x * 100.0 / (100.0 - mad - ash_ad)
    assert convert(x, Basis.AIR_DRIED, Basis.DRY_ASH_FREE, context) == pytest.approx(expected, rel=1e-9)


def test_gar_from_gad_worked_example() -> None:
    assert gar_from_gad(6000.0, total_moisture=30.0, air_dried_moisture=15.0) == pytest.approx(
        6000.0 * 70.0 / 85.0
    )
    assert gad_from_gar(4941.176, 30.0, 15.0) == pytest.approx(6000.0, abs=0.01)


def test_missing_moisture_names_the_field() -> None:
    with pytest.raises(ValidationFailed) as caught:
        convert(5000.0, Basis.AS_RECEIVED, Basis.DRY, BasisContext())
    assert caught.value.details == [{"loc": ["total_moisture"], "msg": "Required for this calculation."}]


@pytest.mark.parametrize("bad", [-0.1, 100.0, 140.0])
def test_moisture_out_of_range_is_rejected(bad: float) -> None:
    with pytest.raises(ValidationFailed):
        convert(5000.0, Basis.AS_RECEIVED, Basis.DRY, BasisContext(total_moisture=bad))


def test_calorific_unit_constants() -> None:
    assert kcal_per_kg_to_mj_per_kg(6000.0) == pytest.approx(25.1208)
    assert kcal_per_kg_to_j_per_g(1.0) == pytest.approx(4.1868)
    assert kcal_per_kg_to_btu_per_lb(1.0) == pytest.approx(1.8)
    assert kcal_per_kg_to_j_per_g(btu_per_lb_to_kcal_per_kg(1.0)) == pytest.approx(2.326)


@given(value)
def test_units_round_trip(x: float) -> None:
    assert mj_per_kg_to_kcal_per_kg(kcal_per_kg_to_mj_per_kg(x)) == pytest.approx(x, rel=1e-12)
    assert btu_per_lb_to_kcal_per_kg(kcal_per_kg_to_btu_per_lb(x)) == pytest.approx(x, rel=1e-12)
    assert j_per_g_to_kcal_per_kg(kcal_per_kg_to_j_per_g(x)) == pytest.approx(x, rel=1e-12)
