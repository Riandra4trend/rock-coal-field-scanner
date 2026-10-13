"""Flag photos whose features look unlike anything the model was trained on.

The guard measures the squared Mahalanobis distance of a feature vector from the training distribution
(covariance shrunk towards its diagonal so it stays invertible) and compares it with a high quantile of the
distances seen on the calibration split. It reliably catches photos that are not rock surfaces at all (flat
colours, printed paper, foliage, noise), and the API then says the prediction set should not be trusted.

It does NOT detect a shift within the range of rock photos it was trained on: darker, blurrier photos of
rock stay inside that range. That kind of shift is caught by checking prediction sets against lab-logged
lithology, which the reconciliation report exposes as observed coverage.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray

DEFAULT_QUANTILE = 0.99
DEFAULT_SHRINKAGE = 0.1


@dataclass(frozen=True)
class FeatureGuard:
    mean: NDArray[np.float64]
    precision: NDArray[np.float64]
    threshold: float
    quantile: float

    def distance(self, features: NDArray[np.floating]) -> float:
        centered = np.asarray(features, dtype=np.float64) - self.mean
        return float(centered @ self.precision @ centered)

    def distances(self, features: NDArray[np.floating]) -> NDArray[np.float64]:
        centered = np.asarray(features, dtype=np.float64) - self.mean
        return np.asarray(np.einsum("ij,jk,ik->i", centered, self.precision, centered), dtype=np.float64)

    def is_unfamiliar(self, features: NDArray[np.floating]) -> bool:
        return self.distance(features) > self.threshold

    def to_json(self) -> dict[str, object]:
        return {
            "quantile": self.quantile,
            "threshold": self.threshold,
            "mean": self.mean.tolist(),
            "precision": self.precision.tolist(),
        }

    @classmethod
    def from_json(cls, payload: dict[str, object]) -> FeatureGuard:
        return cls(
            mean=np.asarray(payload["mean"], dtype=np.float64),
            precision=np.asarray(payload["precision"], dtype=np.float64),
            threshold=float(str(payload["threshold"])),
            quantile=float(str(payload["quantile"])),
        )


def fit_guard(
    train_features: NDArray[np.floating],
    calibration_features: NDArray[np.floating],
    quantile: float = DEFAULT_QUANTILE,
    shrinkage: float = DEFAULT_SHRINKAGE,
) -> FeatureGuard:
    train = np.asarray(train_features, dtype=np.float64)
    mean = train.mean(axis=0)
    covariance = np.cov(train, rowvar=False)
    shrunk = (1.0 - shrinkage) * covariance + shrinkage * np.diag(np.diag(covariance))
    precision = np.linalg.pinv(shrunk)
    provisional = FeatureGuard(mean, precision, threshold=np.inf, quantile=quantile)
    threshold = float(np.quantile(provisional.distances(calibration_features), quantile))
    return FeatureGuard(mean, precision, threshold, quantile)
