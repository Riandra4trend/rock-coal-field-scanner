from pathlib import Path

import numpy as np

from scanner_core.classes import ROCK_CLASSES
from scanner_ml.camera import FIELD
from scanner_ml.dataset import SplitSpec, build_split
from scanner_ml.model import export_onnx, fit, onnx_probabilities


def test_onnx_export_matches_scikit_learn(tmp_path: Path) -> None:
    rng = np.random.default_rng(0)
    features = rng.normal(size=(160, 12)).astype(np.float32)
    labels = np.repeat(np.arange(8), 20)
    features[np.arange(160), labels] += 3.0
    pipeline = fit(features, labels)
    path = tmp_path / "model.onnx"
    digest = export_onnx(pipeline, 12, path)
    assert len(digest) == 64
    expected = pipeline.predict_proba(features)
    actual = onnx_probabilities(path, features)
    np.testing.assert_allclose(actual, expected, atol=1e-5)
    np.testing.assert_allclose(actual.sum(axis=1), 1.0, atol=1e-5)


def test_tiny_split_is_deterministic_and_labelled_in_class_order() -> None:
    spec = SplitSpec("tiny", 2, 77, FIELD)
    first = build_split(spec, workers=1)
    second = build_split(spec, workers=2)
    assert first.features.shape == (2 * len(ROCK_CLASSES), 54)
    assert first.labels.tolist() == [index for index in range(len(ROCK_CLASSES)) for _ in range(2)]
    np.testing.assert_array_equal(first.features, second.features)
