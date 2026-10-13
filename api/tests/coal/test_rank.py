import pytest

from field_scanner.coal.rank import (
    RankGroup,
    classify,
    classify_interval,
    parr_dmmf_fixed_carbon,
    parr_moist_mmf_btu,
)
from field_scanner.errors import ValidationFailed

G = RankGroup


def test_parr_formulas_worked_examples() -> None:
    assert parr_dmmf_fixed_carbon(50.0, 10.0, 10.0, 1.0) == pytest.approx(49.85 / 78.65 * 100.0)
    assert parr_moist_mmf_btu(10_000.0, 10.0, 1.0) == pytest.approx(9_950.0 / 88.65 * 100.0)


def test_parr_rejects_a_non_positive_denominator() -> None:
    with pytest.raises(ValidationFailed):
        parr_moist_mmf_btu(10_000.0, 95.0, 5.0)


@pytest.mark.parametrize(
    ("fixed_carbon", "expected"),
    [
        (98.0, G.META_ANTHRACITE),
        (97.99, G.ANTHRACITE),
        (92.0, G.ANTHRACITE),
        (91.99, G.SEMIANTHRACITE),
        (86.0, G.SEMIANTHRACITE),
        (85.99, G.LOW_VOLATILE_BITUMINOUS),
        (78.0, G.LOW_VOLATILE_BITUMINOUS),
        (77.99, G.MEDIUM_VOLATILE_BITUMINOUS),
        (69.0, G.MEDIUM_VOLATILE_BITUMINOUS),
    ],
)
def test_fixed_carbon_boundaries(fixed_carbon: float, expected: RankGroup) -> None:
    assert classify(fixed_carbon, 9_000.0, agglomerating=False) == (expected,)


@pytest.mark.parametrize(
    ("btu", "agglomerating", "expected"),
    [
        (14_000.0, None, (G.HIGH_VOLATILE_A_BITUMINOUS,)),
        (13_999.9, None, (G.HIGH_VOLATILE_B_BITUMINOUS,)),
        (13_000.0, None, (G.HIGH_VOLATILE_B_BITUMINOUS,)),
        (12_999.9, None, (G.HIGH_VOLATILE_C_BITUMINOUS,)),
        (11_500.0, None, (G.HIGH_VOLATILE_C_BITUMINOUS,)),
        (11_499.9, False, (G.SUBBITUMINOUS_A,)),
        (11_499.9, True, (G.HIGH_VOLATILE_C_BITUMINOUS,)),
        (10_500.0, None, (G.SUBBITUMINOUS_A, G.HIGH_VOLATILE_C_BITUMINOUS)),
        (10_499.9, True, (G.SUBBITUMINOUS_B,)),
        (9_500.0, None, (G.SUBBITUMINOUS_B,)),
        (9_499.9, None, (G.SUBBITUMINOUS_C,)),
        (8_300.0, None, (G.SUBBITUMINOUS_C,)),
        (8_299.9, None, (G.LIGNITE_A,)),
        (6_300.0, None, (G.LIGNITE_A,)),
        (6_299.9, None, (G.LIGNITE_B,)),
    ],
)
def test_calorific_boundaries_below_69_fixed_carbon(
    btu: float, agglomerating: bool | None, expected: tuple[RankGroup, ...]
) -> None:
    assert classify(68.99, btu, agglomerating) == expected


def test_fixed_carbon_above_69_ignores_calorific_value() -> None:
    assert classify(70.0, 6_000.0, None) == (G.MEDIUM_VOLATILE_BITUMINOUS,)


def test_agglomerating_anthracitic_coal_moves_to_low_volatile_bituminous() -> None:
    assert classify(93.0, None, True) == (G.LOW_VOLATILE_BITUMINOUS,)
    assert classify(93.0, None, None) == (G.ANTHRACITE, G.LOW_VOLATILE_BITUMINOUS)


def test_without_calorific_value_low_fixed_carbon_has_no_rank() -> None:
    assert classify(55.0, None, None) == ()


def test_an_interval_lists_every_group_it_reaches_lowest_first() -> None:
    assert classify_interval(55.0, 9_300.0, 9_800.0, None) == (G.SUBBITUMINOUS_C, G.SUBBITUMINOUS_B)
    assert classify_interval(55.0, 10_000.0, 11_000.0, None) == (
        G.SUBBITUMINOUS_B,
        G.SUBBITUMINOUS_A,
        G.HIGH_VOLATILE_C_BITUMINOUS,
    )
    assert classify_interval(55.0, 7_000.0, 7_500.0, None) == (G.LIGNITE_A,)
