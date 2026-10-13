"""Metrics for the synthetic test sets: accuracy, confusion, and conformal coverage per mode and level."""

from __future__ import annotations

from typing import Any

import numpy as np
from numpy.typing import NDArray

from scanner_core.classes import ROCK_CLASSES
from scanner_core.conformal import ConformalMode, ConformalThresholds, calibrate, evaluate_sets

ALPHAS = (0.05, 0.1, 0.2)


def confusion_matrix(labels: NDArray[np.int64], predicted: NDArray[np.int64]) -> list[list[int]]:
    size = len(ROCK_CLASSES)
    matrix = np.zeros((size, size), dtype=np.int64)
    np.add.at(matrix, (labels, predicted), 1)
    return matrix.tolist()


def classification_metrics(probabilities: NDArray[np.float32], labels: NDArray[np.int64]) -> dict[str, Any]:
    predicted = probabilities.argmax(axis=1)
    recall = {
        rock_class.value: round(float((predicted[labels == index] == index).mean()), 4)
        for index, rock_class in enumerate(ROCK_CLASSES)
    }
    return {
        "count": len(labels),
        "top1_accuracy": round(float((predicted == labels).mean()), 4),
        "per_class_recall": recall,
        "confusion_matrix": confusion_matrix(labels, predicted),
    }


def thresholds_by_alpha(
    probabilities: NDArray[np.float32], labels: NDArray[np.int64], mode: ConformalMode
) -> dict[float, ConformalThresholds]:
    return {alpha: calibrate(probabilities, labels, alpha, mode) for alpha in ALPHAS}


def coverage_metrics(
    probabilities: NDArray[np.float32],
    labels: NDArray[np.int64],
    calibrations: dict[float, ConformalThresholds],
) -> dict[str, Any]:
    results: dict[str, Any] = {}
    for alpha, calibration in calibrations.items():
        report = evaluate_sets(probabilities, labels, calibration)
        results[f"{1 - alpha:.2f}"] = {
            "target_coverage": round(1 - alpha, 2),
            "empirical_coverage": round(report.coverage, 4),
            "mean_set_size": round(report.mean_set_size, 3),
            "singleton_rate": round(report.singleton_rate, 4),
            "per_class_coverage": {
                rock_class.value: None if value is None else round(value, 4)
                for rock_class, value in zip(ROCK_CLASSES, report.per_class_coverage, strict=True)
            },
        }
    return results
