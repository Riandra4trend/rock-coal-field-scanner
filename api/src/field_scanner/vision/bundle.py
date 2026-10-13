"""The served model bundle: ONNX graph, model card, conformal thresholds and feature guard.

Loading refuses a bundle whose ONNX or guard file does not match the SHA-256 in the card, whose feature
recipe differs from this build's, or whose classes are out of order: conformal thresholds are only valid
for the exact graph they were computed on, so a mismatch must stop the server, not degrade it silently.
"""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import numpy as np
import onnxruntime as ort
from numpy.typing import NDArray

from scanner_core.classes import ROCK_CLASSES
from scanner_core.conformal import ConformalMode, ConformalThresholds
from scanner_core.features import FEATURE_VERSION
from scanner_core.guard import FeatureGuard

CARD_FILE = "model-card.json"


class BundleError(RuntimeError):
    """The model bundle on disk cannot be served safely."""


@dataclass(frozen=True)
class ModelBundle:
    model_id: str
    model_version: str
    onnx_sha256: str
    input_name: str
    output_name: str
    thresholds: dict[float, ConformalThresholds]
    guard: FeatureGuard
    session: ort.InferenceSession

    def probabilities(self, features: NDArray[np.float32]) -> NDArray[np.float32]:
        batch = np.asarray(features, dtype=np.float32).reshape(1, -1)
        return np.asarray(
            self.session.run([self.output_name], {self.input_name: batch})[0][0], dtype=np.float32
        )

    def thresholds_for(self, target_coverage: float) -> ConformalThresholds:
        alpha = round(1.0 - target_coverage, 4)
        if alpha not in self.thresholds:
            raise BundleError(f"no thresholds for coverage {target_coverage}")
        return self.thresholds[alpha]


def _verified_bytes(path: Path, expected: str) -> bytes:
    payload = path.read_bytes()
    if hashlib.sha256(payload).hexdigest() != expected:
        raise BundleError(f"{path.name} does not match the SHA-256 in the model card")
    return payload


def _thresholds(card: dict[str, Any]) -> dict[float, ConformalThresholds]:
    by_alpha = card["conformal"]["by_mode"][ConformalMode.CLASS_CONDITIONAL.value]
    return {
        round(float(alpha), 4): ConformalThresholds.from_json(payload) for alpha, payload in by_alpha.items()
    }


def load_bundle(model_dir: Path) -> ModelBundle:
    try:
        card = json.loads((model_dir / CARD_FILE).read_text(encoding="utf-8"))
        onnx_bytes = _verified_bytes(model_dir / card["onnx_file"], card["onnx_sha256"])
        guard_bytes = _verified_bytes(model_dir / card["feature_guard_file"], card["feature_guard_sha256"])
    except (OSError, KeyError, ValueError) as exc:
        raise BundleError("model bundle missing or unreadable") from exc
    if card["feature_version"] != FEATURE_VERSION:
        raise BundleError("model was trained on a different feature recipe")
    if card["classes"] != [rock_class.value for rock_class in ROCK_CLASSES]:
        raise BundleError("model classes do not match this build")
    session = ort.InferenceSession(onnx_bytes, providers=["CPUExecutionProvider"])
    return ModelBundle(
        model_id=card["model_id"],
        model_version=card["model_version"],
        onnx_sha256=card["onnx_sha256"],
        input_name=card["input_name"],
        output_name=card["probabilities_output"],
        thresholds=_thresholds(card),
        guard=FeatureGuard.from_json(json.loads(guard_bytes)),
        session=session,
    )
