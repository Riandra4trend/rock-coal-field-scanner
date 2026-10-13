import numpy as np

from scanner_core.guard import FeatureGuard, fit_guard


def test_guard_threshold_is_the_calibration_quantile() -> None:
    rng = np.random.default_rng(0)
    train = rng.normal(size=(2000, 4))
    calibration = rng.normal(size=(1000, 4))
    guard = fit_guard(train, calibration, quantile=0.95)
    flagged = guard.distances(calibration) > guard.threshold
    assert abs(float(flagged.mean()) - 0.05) < 0.01


def test_guard_flags_far_points_and_keeps_near_ones() -> None:
    rng = np.random.default_rng(1)
    guard = fit_guard(rng.normal(size=(1500, 3)), rng.normal(size=(500, 3)))
    assert guard.is_unfamiliar(np.array([8.0, -8.0, 8.0]))
    assert not guard.is_unfamiliar(np.zeros(3))


def test_distance_matches_the_mahalanobis_formula() -> None:
    guard = FeatureGuard(np.zeros(2), np.diag([1.0, 0.25]), threshold=1.0, quantile=0.99)
    assert guard.distance(np.array([1.0, 2.0])) == 2.0
    np.testing.assert_allclose(guard.distances(np.array([[1.0, 2.0], [0.0, 0.0]])), [2.0, 0.0])


def test_guard_survives_a_json_round_trip() -> None:
    rng = np.random.default_rng(2)
    guard = fit_guard(rng.normal(size=(300, 3)), rng.normal(size=(100, 3)))
    copy = FeatureGuard.from_json(guard.to_json())
    np.testing.assert_allclose(copy.precision, guard.precision)
    assert copy.threshold == guard.threshold
