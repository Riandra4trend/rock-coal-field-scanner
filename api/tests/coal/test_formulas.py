import pytest
from hypothesis import given
from hypothesis import strategies as st

from field_scanner.coal.bases import Basis
from field_scanner.coal.dulong import gross_mj_per_kg
from field_scanner.coal.net import net_at_constant_pressure
from field_scanner.coal.proximate import from_measurements
from field_scanner.coal.trade import nar_from_gar
from field_scanner.errors import ValidationFailed


def test_dulong_pure_carbon_and_a_bituminous_example() -> None:
    assert gross_mj_per_kg(100.0, 0.0, 0.0, 0.0) == pytest.approx(33.83)
    assert gross_mj_per_kg(80.0, 5.0, 8.0, 1.0) == pytest.approx(27.064 + 5.772 + 0.0942)


def test_dulong_hydrogen_bound_to_oxygen_adds_nothing() -> None:
    assert gross_mj_per_kg(70.0, 2.0, 16.0, 0.0) == pytest.approx(0.3383 * 70.0)


@pytest.mark.parametrize(
    ("c", "h", "o", "s"), [(-1.0, 5.0, 8.0, 1.0), (90.0, 6.0, 8.0, 1.0), (50.0, 5.0, 120.0, 0.0)]
)
def test_dulong_rejects_impossible_analyses(c: float, h: float, o: float, s: float) -> None:
    with pytest.raises(ValidationFailed):
        gross_mj_per_kg(c, h, o, s)


def test_net_value_worked_example() -> None:
    expected = (28000.0 - 212.2 * 5.0) * 0.7 - 24.43 * 30.0
    assert net_at_constant_pressure(28000.0, 5.0, 30.0) == pytest.approx(expected)
    assert net_at_constant_pressure(28000.0, 0.0, 0.0) == pytest.approx(28000.0)


@given(
    st.floats(min_value=3000.0, max_value=7500.0),
    st.floats(min_value=2.0, max_value=55.0),
    st.floats(min_value=2.0, max_value=7.0),
)
def test_nar_matches_the_as_received_kcal_form(gar: float, tm: float, hydrogen_dry: float) -> None:
    hydrogen_ar = hydrogen_dry * (100.0 - tm) / 100.0
    trade_form = gar - (212.2 / 4.1868) * hydrogen_ar - (24.43 / 4.1868) * tm
    assert nar_from_gar(gar, tm, hydrogen_dry) == pytest.approx(trade_form, rel=1e-9)
    assert nar_from_gar(gar, tm, hydrogen_dry) < gar


def test_net_rejects_impossible_hydrogen() -> None:
    with pytest.raises(ValidationFailed):
        net_at_constant_pressure(28000.0, 20.0, 10.0)


def test_fixed_carbon_by_difference_and_dry_values() -> None:
    proximate = from_measurements(Basis.AS_RECEIVED, 30.0, 5.0, 30.0)
    assert proximate.fixed_carbon == pytest.approx(35.0)
    dry = proximate.dry()
    assert dry.ash == pytest.approx(5.0 * 100.0 / 70.0)
    assert dry.ash + dry.volatile_matter + dry.fixed_carbon == pytest.approx(100.0)
    assert proximate.volatile_matter_daf() == pytest.approx(30.0 / 65.0 * 100.0)


def test_supplied_fixed_carbon_must_close() -> None:
    assert from_measurements(Basis.AIR_DRIED, 15.0, 6.0, 39.0, 40.3).fixed_carbon == 40.3
    with pytest.raises(ValidationFailed):
        from_measurements(Basis.AIR_DRIED, 15.0, 6.0, 39.0, 45.0)


def test_components_over_100_are_rejected() -> None:
    with pytest.raises(ValidationFailed):
        from_measurements(Basis.AS_RECEIVED, 50.0, 30.0, 30.0)
