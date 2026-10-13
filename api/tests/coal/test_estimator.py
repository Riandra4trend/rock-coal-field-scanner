import numpy as np
import pytest

from field_scanner.coal.calibration import fit_linear
from field_scanner.coal.estimator import CALIBRATION_FEATURES, SiteCalibration, calibration_features, estimate
from field_scanner.coal.schemas import FieldBasis, FieldProximateIn, SiteProfile, UltimateDry
from field_scanner.demo.coal_truth import draw_truth, field_reading, lab_gar, lab_reading
from field_scanner.demo.interval_study import coverage

SITE = SiteProfile(hydrogen_daf=(5.1, 5.3, 5.6), sulfur_dry_median=0.5, equilibrium_moisture_median=22.0)
TYPICAL = FieldProximateIn(basis=FieldBasis.AS_RECEIVED, total_moisture=27.0, ash=4.4, volatile_matter=31.0)


def _calibration(seed: int = 0, pairs: int = 40) -> SiteCalibration:
    rng = np.random.default_rng(seed)
    rows, targets = [], []
    for _ in range(pairs):
        truth = draw_truth(rng)
        rows.append(calibration_features(field_reading(truth, rng)))
        targets.append(lab_gar(lab_reading(truth, rng)))
    return SiteCalibration(3, fit_linear(rows, targets, CALIBRATION_FEATURES))


def test_estimate_reports_every_basis_in_order() -> None:
    field = TYPICAL.model_copy(update={"air_dried_moisture": 14.0})
    result = estimate(field, _calibration(), SITE, 0.9, 8)
    gar, gad, dry, daf = (
        result.gar_kcal_per_kg,
        result.gad_kcal_per_kg,
        result.gcv_dry_kcal_per_kg,
        result.gcv_daf_kcal_per_kg,
    )
    assert gar and gad and dry and daf
    assert gar.lower < gar.estimate < gar.upper
    assert gar.estimate < gad.estimate < dry.estimate < daf.estimate
    assert result.gar_mj_per_kg is not None
    assert result.gar_mj_per_kg.estimate == pytest.approx(gar.estimate * 4.1868 / 1000.0)
    assert result.notes[0].startswith("GAR estimated from field values through site calibration v3")


def test_nar_range_comes_from_hydrogen_history_and_sits_below_gar() -> None:
    result = estimate(TYPICAL, _calibration(), SITE, 0.9, 8)
    nar, gar = result.nar_kcal_per_kg, result.gar_kcal_per_kg
    assert nar and gar
    assert nar.lower <= nar.estimate <= nar.upper
    assert nar.upper < gar.upper
    assert any("hydrogen history (3 lab results" in note for note in result.notes)


def test_rank_uses_equilibrium_moisture_and_lists_candidates() -> None:
    result = estimate(TYPICAL, _calibration(), SITE, 0.9, 8)
    assert result.rank is not None
    assert result.rank.bed_moisture_source == "equilibrium_moisture"
    assert result.rank.sulfur_source == "site_median"
    assert set(result.rank.at_estimate) <= set(result.rank.candidates)
    assert all(
        group.startswith(("subbituminous", "lignite", "high_volatile")) for group in result.rank.candidates
    )


def test_without_hydrogen_or_equilibrium_moisture_the_estimate_says_so() -> None:
    result = estimate(TYPICAL, _calibration(), SiteProfile(), 0.9, 8)
    assert result.nar_kcal_per_kg is None
    assert result.rank is not None
    assert result.rank.bed_moisture_source == "total_moisture"
    assert result.rank.sulfur_source == "assumed_zero"
    assert any("NAR needs hydrogen" in note for note in result.notes)


def test_without_a_calibration_no_calorific_value_is_invented() -> None:
    result = estimate(TYPICAL, None, SITE, 0.9, 8)
    assert result.gar_kcal_per_kg is None
    assert result.rank is None
    assert result.unavailable_reason is not None and "at least 8" in result.unavailable_reason


def test_ultimate_analysis_adds_dulong_and_measured_hydrogen() -> None:
    ultimate = UltimateDry(carbon=70.0, hydrogen=5.0, oxygen=17.0, nitrogen=1.2, sulfur=0.6)
    result = estimate(
        TYPICAL.model_copy(update={"ultimate": ultimate, "total_sulfur": 0.4}), _calibration(), SITE, 0.9, 8
    )
    assert result.dulong_gcv_dry_kcal_per_kg == pytest.approx(
        (0.3383 * 70 + 1.443 * (5 - 17 / 8) + 0.0942 * 0.6) * 1000 / 4.1868
    )
    assert result.rank is not None and result.rank.sulfur_source == "field"
    assert result.nar_kcal_per_kg is not None


def test_gar_intervals_hold_their_level_across_calibrations() -> None:
    coverages = [coverage(pairs=40, seed=200 + repeat, shipped=True) for repeat in range(4)]
    assert 0.86 <= sum(coverages) / len(coverages) <= 0.95


def test_converting_a_daf_fit_with_field_moisture_undercovers() -> None:
    coverages = [coverage(pairs=40, seed=200 + repeat, shipped=False) for repeat in range(4)]
    assert sum(coverages) / len(coverages) < 0.86
