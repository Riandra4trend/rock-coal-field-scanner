"""Split conformal prediction sets for a probabilistic classifier.

The nonconformity score of a labelled calibration photo is ``1 - p(true class)``. For a miscoverage
level ``alpha`` the threshold is the ``ceil((n + 1)(1 - alpha))``-th smallest score; a class joins the
prediction set when ``1 - p(class)`` is at or below its threshold. Under exchangeability of calibration
and new photos the set then contains the true class with probability at least ``1 - alpha``.

``class_conditional`` (Mondrian) mode computes one threshold per class from that class's calibration
photos only, so every class gets its own coverage guarantee and a rare class cannot hide behind a good
average. A class with too few calibration photos for a finite threshold gets ``None`` and is always
included, never silently dropped.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from enum import StrEnum

import numpy as np
from numpy.typing import NDArray

SCORE_TOLERANCE = 1e-9


class ConformalMode(StrEnum):
    MARGINAL = "marginal"
    CLASS_CONDITIONAL = "class_conditional"


@dataclass(frozen=True)
class ConformalThresholds:
    alpha: float
    mode: ConformalMode
    thresholds: tuple[float | None, ...]
    calibration_counts: tuple[int, ...]

    def to_json(self) -> dict[str, object]:
        return {
            "alpha": self.alpha,
            "mode": self.mode.value,
            "thresholds": list(self.thresholds),
            "calibration_counts": list(self.calibration_counts),
        }

    @classmethod
    def from_json(cls, payload: dict[str, object]) -> ConformalThresholds:
        thresholds = payload["thresholds"]
        counts = payload["calibration_counts"]
        if not isinstance(thresholds, list) or not isinstance(counts, list):
            raise ValueError("thresholds and calibration_counts must be lists")
        return cls(
            alpha=float(str(payload["alpha"])),
            mode=ConformalMode(str(payload["mode"])),
            thresholds=tuple(None if value is None else float(value) for value in thresholds),
            calibration_counts=tuple(int(value) for value in counts),
        )


def check_alpha(alpha: float) -> None:
    if not 0.0 < alpha < 1.0:
        raise ValueError("alpha must lie strictly between 0 and 1")


def nonconformity_scores(
    probabilities: NDArray[np.floating], labels: NDArray[np.integer]
) -> NDArray[np.float64]:
    rows = np.arange(len(labels))
    return np.asarray(1.0 - np.asarray(probabilities, dtype=np.float64)[rows, labels], dtype=np.float64)


def conformal_quantile(scores: NDArray[np.floating], alpha: float) -> float | None:
    """The finite-sample corrected quantile, or ``None`` when there are too few scores for one."""
    check_alpha(alpha)
    count = len(scores)
    rank = math.ceil((count + 1) * (1.0 - alpha))
    if count == 0 or rank > count:
        return None
    return float(np.sort(np.asarray(scores, dtype=np.float64))[rank - 1])


def calibrate(
    probabilities: NDArray[np.floating],
    labels: NDArray[np.integer],
    alpha: float,
    mode: ConformalMode = ConformalMode.CLASS_CONDITIONAL,
) -> ConformalThresholds:
    class_count = np.asarray(probabilities).shape[1]
    scores = nonconformity_scores(probabilities, labels)
    counts = tuple(int((labels == index).sum()) for index in range(class_count))
    if mode is ConformalMode.MARGINAL:
        shared = conformal_quantile(scores, alpha)
        thresholds = tuple(shared for _ in range(class_count))
    else:
        thresholds = tuple(conformal_quantile(scores[labels == index], alpha) for index in range(class_count))
    return ConformalThresholds(alpha=alpha, mode=mode, thresholds=thresholds, calibration_counts=counts)


def passing_classes(probabilities: NDArray[np.floating], calibration: ConformalThresholds) -> tuple[int, ...]:
    """Class indices whose score passes their threshold, most probable first; empty when none passes.

    An empty result means no class looks as typical as its calibration photos did, which is itself
    information: the photo is unlike them. Callers say so instead of hiding it.
    """
    row = np.asarray(probabilities, dtype=np.float64)
    members = [
        index
        for index, threshold in enumerate(calibration.thresholds)
        if threshold is None or 1.0 - row[index] <= threshold + SCORE_TOLERANCE
    ]
    return tuple(sorted(members, key=lambda index: -row[index]))


def prediction_set(probabilities: NDArray[np.floating], calibration: ConformalThresholds) -> tuple[int, ...]:
    """Class indices in the set, most probable first. An empty set falls back to the top class."""
    members = passing_classes(probabilities, calibration)
    return members or (int(np.argmax(np.asarray(probabilities, dtype=np.float64))),)


@dataclass(frozen=True)
class CoverageReport:
    coverage: float
    mean_set_size: float
    singleton_rate: float
    per_class_coverage: tuple[float | None, ...]


def evaluate_sets(
    probabilities: NDArray[np.floating], labels: NDArray[np.integer], calibration: ConformalThresholds
) -> CoverageReport:
    sets = [prediction_set(row, calibration) for row in np.asarray(probabilities)]
    hits = np.array([int(label) in members for label, members in zip(labels, sets, strict=True)])
    sizes = np.array([len(members) for members in sets])
    per_class = tuple(
        float(hits[labels == index].mean()) if (labels == index).any() else None
        for index in range(len(calibration.thresholds))
    )
    return CoverageReport(
        coverage=float(hits.mean()),
        mean_set_size=float(sizes.mean()),
        singleton_rate=float((sizes == 1).mean()),
        per_class_coverage=per_class,
    )
