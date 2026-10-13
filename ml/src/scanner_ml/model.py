"""The texture classifier: a scaled multinomial logistic regression, exported to ONNX.

Conformal thresholds are computed from the exported ONNX graph's own probabilities (see
:func:`onnx_probabilities`), so the numbers the API compares at serving time come from the same graph and
the same runtime as the numbers the thresholds were set on.
"""

from __future__ import annotations

import hashlib
from pathlib import Path

import numpy as np
import onnxruntime as ort
from numpy.typing import NDArray
from skl2onnx import to_onnx
from skl2onnx.common.data_types import FloatTensorType
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

INPUT_NAME = "features"
LABEL_OUTPUT = "label"
PROBABILITIES_OUTPUT = "probabilities"
TARGET_OPSET = 17
REGULARISATION = 0.5
MAX_ITERATIONS = 5000


def build_pipeline() -> Pipeline:
    return Pipeline(
        [
            ("scale", StandardScaler()),
            ("classify", LogisticRegression(C=REGULARISATION, max_iter=MAX_ITERATIONS)),
        ]
    )


def fit(features: NDArray[np.float32], labels: NDArray[np.int64]) -> Pipeline:
    pipeline = build_pipeline()
    pipeline.fit(features, labels)
    return pipeline


def export_onnx(pipeline: Pipeline, feature_count: int, path: Path) -> str:
    """Write the ONNX graph and return its SHA-256, which the model card pins."""
    classifier = pipeline.named_steps["classify"]
    onnx_model = to_onnx(
        pipeline,
        initial_types=[(INPUT_NAME, FloatTensorType([None, feature_count]))],
        options={id(classifier): {"zipmap": False}},
        target_opset=TARGET_OPSET,
        final_types=None,
    )
    for output, name in zip(onnx_model.graph.output, (LABEL_OUTPUT, PROBABILITIES_OUTPUT), strict=True):
        _rename_output(onnx_model, output.name, name)
    payload = onnx_model.SerializeToString()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(payload)
    return hashlib.sha256(payload).hexdigest()


def _rename_output(onnx_model: object, old: str, new: str) -> None:
    graph = onnx_model.graph  # type: ignore[attr-defined]
    for node in graph.node:
        node.output[:] = [new if name == old else name for name in node.output]
    for output in graph.output:
        if output.name == old:
            output.name = new


def onnx_probabilities(path: Path, features: NDArray[np.float32]) -> NDArray[np.float32]:
    session = ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])
    outputs = session.run([PROBABILITIES_OUTPUT], {INPUT_NAME: features.astype(np.float32)})
    return np.asarray(outputs[0], dtype=np.float32)
