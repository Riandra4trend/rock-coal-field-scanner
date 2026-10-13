import numpy as np
import pytest

from scanner_core.conformal import (
    ConformalMode,
    ConformalThresholds,
    calibrate,
    conformal_quantile,
    evaluate_sets,
    passing_classes,
    prediction_set,
)

CLASSES = 5


def _synthetic_classifier(
    rng: np.random.Generator, count: int, sharpness: float
) -> tuple[np.ndarray, np.ndarray]:
    """Probabilities from a Dirichlet, labels drawn from a tempered version, so the model is miscalibrated."""
    probabilities = rng.dirichlet(np.full(CLASSES, 0.6), size=count)
    tempered = probabilities**sharpness
    tempered /= tempered.sum(axis=1, keepdims=True)
    draws = rng.random(count)[:, None]
    labels = np.minimum((draws > np.cumsum(tempered, axis=1)).sum(axis=1), CLASSES - 1)
    return probabilities, labels


def test_quantile_uses_the_finite_sample_rank() -> None:
    scores = np.arange(1, 10) / 10.0
    assert conformal_quantile(scores, 0.1) == pytest.approx(0.9)
    assert conformal_quantile(scores[:8], 0.1) is None
    assert conformal_quantile(np.array([]), 0.1) is None


def test_alpha_must_be_a_proper_fraction() -> None:
    with pytest.raises(ValueError, match="alpha"):
        conformal_quantile(np.array([0.1]), 0.0)


@pytest.mark.parametrize("mode", list(ConformalMode))
def test_coverage_holds_on_exchangeable_synthetic_data(mode: ConformalMode) -> None:
    rng = np.random.default_rng(2026)
    coverages = []
    for _ in range(60):
        cal_probs, cal_labels = _synthetic_classifier(rng, 600, sharpness=0.5)
        test_probs, test_labels = _synthetic_classifier(rng, 600, sharpness=0.5)
        thresholds = calibrate(cal_probs, cal_labels, alpha=0.1, mode=mode)
        coverages.append(evaluate_sets(test_probs, test_labels, thresholds).coverage)
    assert 0.885 <= float(np.mean(coverages)) <= 0.93


def test_class_conditional_mode_covers_every_class() -> None:
    rng = np.random.default_rng(11)
    cal_probs, cal_labels = _synthetic_classifier(rng, 4000, sharpness=0.3)
    test_probs, test_labels = _synthetic_classifier(rng, 4000, sharpness=0.3)
    thresholds = calibrate(cal_probs, cal_labels, alpha=0.1, mode=ConformalMode.CLASS_CONDITIONAL)
    report = evaluate_sets(test_probs, test_labels, thresholds)
    assert all(value is not None and value >= 0.86 for value in report.per_class_coverage)


def test_a_class_without_enough_calibration_rows_is_always_included() -> None:
    probabilities = np.array([[0.9, 0.1, 0.0], [0.8, 0.2, 0.0], [0.7, 0.3, 0.0]] * 10)
    labels = np.zeros(len(probabilities), dtype=np.int64)
    thresholds = calibrate(probabilities, labels, alpha=0.1)
    assert thresholds.thresholds[1] is None
    assert thresholds.thresholds[2] is None
    assert set(prediction_set(np.array([0.98, 0.02, 0.0]), thresholds)) == {0, 1, 2}


def test_empty_set_falls_back_to_the_top_class_and_sets_are_ordered() -> None:
    thresholds = ConformalThresholds(0.1, ConformalMode.MARGINAL, (0.05, 0.05, 0.05), (10, 10, 10))
    assert passing_classes(np.array([0.5, 0.3, 0.2]), thresholds) == ()
    assert prediction_set(np.array([0.5, 0.3, 0.2]), thresholds) == (0,)
    wide = ConformalThresholds(0.1, ConformalMode.MARGINAL, (0.9, 0.9, 0.9), (10, 10, 10))
    assert prediction_set(np.array([0.2, 0.5, 0.3]), wide) == (1, 2, 0)


def test_thresholds_survive_a_json_round_trip() -> None:
    original = ConformalThresholds(0.1, ConformalMode.CLASS_CONDITIONAL, (0.42, None), (40, 3))
    assert ConformalThresholds.from_json(original.to_json()) == original
