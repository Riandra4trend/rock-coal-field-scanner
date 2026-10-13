"""Site calibration: ordinary least squares with Student-t prediction intervals, refit from lab results.

The model maps field proximate features to the lab's dry, ash-free gross calorific value. For a new point
``x`` the prediction interval is ``y_hat +/- t(1 - (1 - level) / 2, n - p) * s * sqrt(1 + x (X'X)^-1 x')``,
so it widens away from the data the site has actually measured. :func:`group_holdout` refits with one pit
block or drill hole left out at a time, because neighbouring samples are correlated and an ordinary
leave-one-out check would flatter the model.
"""

from __future__ import annotations

import math
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Any

import numpy as np
from scipy import stats

from field_scanner.errors import ValidationFailed
from field_scanner.messages import COAL_MESSAGES

EXTRA_POINTS = 3
RANK_TOLERANCE = 1e-8


@dataclass(frozen=True)
class Prediction:
    estimate: float
    lower: float
    upper: float
    standard_error: float


@dataclass(frozen=True)
class LinearCalibration:
    feature_names: tuple[str, ...]
    coefficients: tuple[float, ...]
    xtx_inverse: tuple[tuple[float, ...], ...]
    residual_std: float
    sample_count: int
    r_squared: float
    rmse: float

    @property
    def degrees_of_freedom(self) -> int:
        return self.sample_count - len(self.coefficients)

    def design_row(self, features: Mapping[str, float]) -> np.ndarray:
        return np.array([1.0, *(float(features[name]) for name in self.feature_names)])

    def predict(self, features: Mapping[str, float], level: float) -> Prediction:
        row = self.design_row(features)
        estimate = float(row @ np.array(self.coefficients))
        leverage = float(row @ np.array(self.xtx_inverse) @ row)
        standard_error = self.residual_std * math.sqrt(1.0 + leverage)
        half_width = float(stats.t.ppf(0.5 + level / 2.0, self.degrees_of_freedom)) * standard_error
        return Prediction(estimate, estimate - half_width, estimate + half_width, standard_error)

    def to_json(self) -> dict[str, Any]:
        return {
            "feature_names": list(self.feature_names),
            "coefficients": list(self.coefficients),
            "xtx_inverse": [list(row) for row in self.xtx_inverse],
            "residual_std": self.residual_std,
            "sample_count": self.sample_count,
            "r_squared": self.r_squared,
            "rmse": self.rmse,
        }

    @classmethod
    def from_json(cls, payload: Mapping[str, Any]) -> LinearCalibration:
        return cls(
            feature_names=tuple(payload["feature_names"]),
            coefficients=tuple(float(value) for value in payload["coefficients"]),
            xtx_inverse=tuple(tuple(float(value) for value in row) for row in payload["xtx_inverse"]),
            residual_std=float(payload["residual_std"]),
            sample_count=int(payload["sample_count"]),
            r_squared=float(payload["r_squared"]),
            rmse=float(payload["rmse"]),
        )


def required_points(feature_count: int) -> int:
    return feature_count + 1 + EXTRA_POINTS


def fit_linear(
    rows: Sequence[Mapping[str, float]], targets: Sequence[float], feature_names: Sequence[str]
) -> LinearCalibration:
    required = required_points(len(feature_names))
    if len(rows) < required:
        message = COAL_MESSAGES.NOT_ENOUGH_PAIRS.format(required=required, available=len(rows))
        raise ValidationFailed(message, details=[{"loc": ["pairs"], "msg": message}])
    design = np.array([[1.0, *(float(row[name]) for name in feature_names)] for row in rows])
    target = np.asarray(targets, dtype=np.float64)
    q, r = np.linalg.qr(design)
    diagonal = np.abs(np.diag(r))
    if diagonal.min() <= RANK_TOLERANCE * diagonal.max():
        raise ValidationFailed(
            COAL_MESSAGES.DEGENERATE_DESIGN,
            details=[{"loc": ["pairs"], "msg": COAL_MESSAGES.DEGENERATE_DESIGN}],
        )
    coefficients = np.linalg.solve(r, q.T @ target)
    residuals = target - design @ coefficients
    rss = float(residuals @ residuals)
    centred = target - target.mean()
    tss = float(centred @ centred)
    r_inverse = np.linalg.inv(r)
    return LinearCalibration(
        feature_names=tuple(feature_names),
        coefficients=tuple(float(value) for value in coefficients),
        xtx_inverse=tuple(tuple(float(value) for value in row) for row in r_inverse @ r_inverse.T),
        residual_std=math.sqrt(rss / (len(rows) - design.shape[1])),
        sample_count=len(rows),
        r_squared=1.0 - rss / tss if tss > 0 else 0.0,
        rmse=math.sqrt(rss / len(rows)),
    )


@dataclass(frozen=True)
class HoldoutReport:
    groups: int
    predictions: int
    rmse: float | None
    mean_residual: float | None
    interval_coverage: float | None

    def to_json(self) -> dict[str, Any]:
        return {
            "groups": self.groups,
            "predictions": self.predictions,
            "rmse": self.rmse,
            "mean_residual": self.mean_residual,
            "interval_coverage": self.interval_coverage,
        }


def group_holdout(
    rows: Sequence[Mapping[str, float]],
    targets: Sequence[float],
    groups: Sequence[str],
    feature_names: Sequence[str],
    level: float,
) -> HoldoutReport:
    """Leave one group out at a time; groups whose remainder is too small to fit are skipped."""
    residuals: list[float] = []
    hits: list[bool] = []
    distinct = sorted(set(groups))
    for group in distinct:
        train = [index for index, name in enumerate(groups) if name != group]
        if len(train) < required_points(len(feature_names)):
            continue
        model = fit_linear([rows[i] for i in train], [targets[i] for i in train], feature_names)
        for index in (i for i, name in enumerate(groups) if name == group):
            prediction = model.predict(rows[index], level)
            residuals.append(prediction.estimate - targets[index])
            hits.append(prediction.lower <= targets[index] <= prediction.upper)
    if not residuals:
        return HoldoutReport(len(distinct), 0, None, None, None)
    values = np.asarray(residuals)
    return HoldoutReport(
        groups=len(distinct),
        predictions=len(residuals),
        rmse=float(math.sqrt(float(values @ values) / len(values))),
        mean_residual=float(values.mean()),
        interval_coverage=float(np.mean(hits)),
    )
