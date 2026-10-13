"""Export the shipped classifier as a small JSON bundle the phone can evaluate without ONNX Runtime.

The weights are read from the ONNX graph itself (its Scaler and LinearClassifier nodes), never from a
separate training artefact, so the phone runs the exact model the API serves. The bundle also carries the
class-conditional conformal thresholds for one target coverage and the feature guard, and it records the
graph's SHA-256 so the app's tests can check it was exported from the committed model.

Run: ``uv run python -m scanner_ml.device`` (writes ``mobile/src/assets/rock-texture-device.json``).
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any

import numpy as np
import onnx
from numpy.typing import NDArray
from onnx import helper

from scanner_core.conformal import ConformalMode
from scanner_core.features import FEATURE_NAMES
from scanner_core.preprocess import INPUT_SIZE

FORMAT = "rock-texture-device-v1"
DEFAULT_COVERAGE = 0.9
SCALER = "Scaler"
LINEAR = "LinearClassifier"
CARD_FILE = "model-card.json"
REPOSITORY = Path(__file__).resolve().parents[3]
DEFAULT_OUT = REPOSITORY / "mobile" / "src" / "assets" / "rock-texture-device.json"


class DeviceExportError(ValueError):
    """The ONNX graph is not the scaler and linear classifier this exporter understands."""


def _attributes(model: onnx.ModelProto, op_type: str) -> dict[str, Any]:
    nodes = [node for node in model.graph.node if node.op_type == op_type]
    if len(nodes) != 1:
        raise DeviceExportError(f"expected one {op_type} node, found {len(nodes)}")
    return {attribute.name: helper.get_attribute_value(attribute) for attribute in nodes[0].attribute}


def linear_weights(onnx_bytes: bytes) -> dict[str, Any]:
    model = onnx.load_from_string(onnx_bytes)
    scaler, linear = _attributes(model, SCALER), _attributes(model, LINEAR)
    if linear.get("post_transform") != b"SOFTMAX" or linear.get("multi_class") != 1:
        raise DeviceExportError("expected a multinomial classifier with a softmax output")
    classes = len(linear["intercepts"])
    coefficients = np.asarray(linear["coefficients"], dtype=np.float64).reshape(classes, -1)
    return {
        "offset": [float(value) for value in scaler["offset"]],
        "scale": [float(value) for value in scaler["scale"]],
        "coefficients": coefficients.tolist(),
        "intercepts": [float(value) for value in linear["intercepts"]],
    }


def probabilities(weights: dict[str, Any], features: NDArray[np.floating]) -> NDArray[np.float64]:
    """The bundle's arithmetic in NumPy: what the phone computes, for checking against ONNX Runtime."""
    scaled = (np.asarray(features, dtype=np.float64) - np.asarray(weights["offset"])) * np.asarray(
        weights["scale"]
    )
    logits = scaled @ np.asarray(weights["coefficients"]).T + np.asarray(weights["intercepts"])
    shifted = np.exp(logits - logits.max(axis=-1, keepdims=True))
    return np.asarray(shifted / shifted.sum(axis=-1, keepdims=True), dtype=np.float64)


def build_bundle(model_dir: Path, coverage: float = DEFAULT_COVERAGE) -> dict[str, Any]:
    card = json.loads((model_dir / CARD_FILE).read_text(encoding="utf-8"))
    onnx_bytes = (model_dir / card["onnx_file"]).read_bytes()
    digest = hashlib.sha256(onnx_bytes).hexdigest()
    if digest != card["onnx_sha256"]:
        raise DeviceExportError("the ONNX graph does not match its model card")
    alpha = f"{1.0 - coverage:g}"
    conformal = card["conformal"]["by_mode"][ConformalMode.CLASS_CONDITIONAL.value][alpha]
    guard = json.loads((model_dir / card["feature_guard_file"]).read_text(encoding="utf-8"))
    return {
        "format": FORMAT,
        "model_id": card["model_id"],
        "model_version": card["model_version"],
        "onnx_sha256": digest,
        "feature_version": card["feature_version"],
        "feature_count": len(FEATURE_NAMES),
        "input_size": INPUT_SIZE,
        "classes": card["classes"],
        "target_coverage": coverage,
        "thresholds": conformal["thresholds"],
        "guard": {key: guard[key] for key in ("mean", "precision", "threshold", "quantile")},
        **linear_weights(onnx_bytes),
    }


def write_bundle(bundle: dict[str, Any], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(bundle, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path, default=REPOSITORY / "models" / "rock-texture")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--coverage", type=float, default=DEFAULT_COVERAGE)
    args = parser.parse_args()
    write_bundle(build_bundle(args.model_dir, args.coverage), args.out)


if __name__ == "__main__":
    main()
