import math

import numpy as np
import pytest

from field_scanner.coal.calibration import LinearCalibration, fit_linear, group_holdout
from field_scanner.errors import ValidationFailed

NAMES = ("x1", "x2")


def _rows(points: np.ndarray) -> list[dict[str, float]]:
    return [{"x1": float(a), "x2": float(b)} for a, b in points]


def test_noiseless_data_recovers_the_coefficients() -> None:
    rng = np.random.default_rng(0)
    points = rng.uniform(0, 50, size=(12, 2))
    targets = 100.0 + 2.0 * points[:, 0] - 3.0 * points[:, 1]
    model = fit_linear(_rows(points), targets.tolist(), NAMES)
    np.testing.assert_allclose(model.coefficients, (100.0, 2.0, -3.0), atol=1e-8)
    assert model.r_squared == pytest.approx(1.0)


def test_single_predictor_interval_matches_the_textbook_formula() -> None:
    rng = np.random.default_rng(1)
    x = rng.uniform(30, 50, 15)
    y = 6000.0 + 40.0 * x + rng.normal(0, 120, 15)
    model = fit_linear([{"x": float(v)} for v in x], y.tolist(), ("x",))
    x0 = 55.0
    s = model.residual_std
    expected = s * math.sqrt(1 + 1 / 15 + (x0 - x.mean()) ** 2 / ((x - x.mean()) ** 2).sum())
    assert model.predict({"x": x0}, 0.9).standard_error == pytest.approx(expected, rel=1e-9)


def test_intervals_widen_away_from_the_data() -> None:
    rng = np.random.default_rng(2)
    points = rng.uniform(40, 50, size=(20, 2))
    targets = 7000.0 + 30.0 * points[:, 0] - 20.0 * points[:, 1] + rng.normal(0, 80, 20)
    model = fit_linear(_rows(points), targets.tolist(), NAMES)
    near = model.predict({"x1": 45.0, "x2": 45.0}, 0.9)
    far = model.predict({"x1": 70.0, "x2": 20.0}, 0.9)
    assert far.upper - far.lower > near.upper - near.lower


def test_prediction_intervals_hold_their_level_by_simulation() -> None:
    rng = np.random.default_rng(3)
    hits = 0
    trials = 600
    for _ in range(trials):
        points = rng.uniform(30, 55, size=(14, 2))
        noise = rng.normal(0, 150, 15)
        targets = 6500.0 + 25.0 * points[:, 0] - 40.0 * points[:, 1] + noise[:14]
        model = fit_linear(_rows(points), targets.tolist(), NAMES)
        new = rng.uniform(30, 55, 2)
        truth = 6500.0 + 25.0 * new[0] - 40.0 * new[1] + noise[14]
        prediction = model.predict({"x1": float(new[0]), "x2": float(new[1])}, 0.9)
        hits += prediction.lower <= truth <= prediction.upper
    assert 0.86 <= hits / trials <= 0.94


def test_too_few_pairs_and_collinear_data_are_rejected() -> None:
    with pytest.raises(ValidationFailed, match="At least 6"):
        fit_linear(_rows(np.ones((5, 2))), [1.0] * 5, NAMES)
    collinear = np.column_stack([np.arange(10.0), 2 * np.arange(10.0)])
    with pytest.raises(ValidationFailed, match="vary enough"):
        fit_linear(_rows(collinear), list(np.arange(10.0)), NAMES)


def test_group_holdout_reports_coverage_and_skips_nothing_when_data_suffices() -> None:
    rng = np.random.default_rng(4)
    points = rng.uniform(30, 55, size=(32, 2))
    targets = 6500.0 + 25.0 * points[:, 0] - 40.0 * points[:, 1] + rng.normal(0, 100, 32)
    groups = [f"PB-{index % 4}" for index in range(32)]
    report = group_holdout(_rows(points), targets.tolist(), groups, NAMES, 0.9)
    assert report.groups == 4
    assert report.predictions == 32
    assert report.rmse is not None and report.rmse < 250
    assert report.interval_coverage is not None and report.interval_coverage >= 0.75


def test_calibration_survives_a_json_round_trip() -> None:
    rng = np.random.default_rng(5)
    points = rng.uniform(0, 10, size=(10, 2))
    model = fit_linear(_rows(points), (points.sum(axis=1) + rng.normal(0, 1, 10)).tolist(), NAMES)
    assert LinearCalibration.from_json(model.to_json()) == model
