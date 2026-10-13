"""The phone's model bundle and parity fixture stay in step with the model the API serves."""

import json
from pathlib import Path

import numpy as np
import pytest

from scanner_core.classes import ROCK_CLASSES
from scanner_core.features import extract_features
from scanner_core.preprocess import decode_image, prepare
from scanner_ml.camera import FIELD
from scanner_ml.dataset import photo_features, render_photo
from scanner_ml.device import DEFAULT_OUT, build_bundle, linear_weights, probabilities
from scanner_ml.model import onnx_probabilities
from scanner_ml.parity import DEFAULT_FIXTURE, PHOTO_DIR

MODEL_DIR = Path(__file__).resolve().parents[2] / "models" / "rock-texture"


@pytest.fixture(scope="module")
def card() -> dict[str, object]:
    return json.loads((MODEL_DIR / "model-card.json").read_text(encoding="utf-8"))


def test_bundle_weights_reproduce_onnx_runtime(card: dict[str, object]) -> None:
    rng = np.random.default_rng(77)
    features = np.stack([photo_features(render_photo(rock, rng, FIELD)) for rock in ROCK_CLASSES])
    onnx_path = MODEL_DIR / str(card["onnx_file"])
    expected = onnx_probabilities(onnx_path, features)
    actual = probabilities(linear_weights(onnx_path.read_bytes()), features)
    np.testing.assert_allclose(actual, expected, atol=1e-5)
    np.testing.assert_array_equal(actual.argmax(axis=1), expected.argmax(axis=1))


def test_committed_bundle_matches_the_served_model() -> None:
    committed = json.loads(DEFAULT_OUT.read_text(encoding="utf-8"))
    assert committed == build_bundle(MODEL_DIR)


def test_parity_fixture_matches_the_current_feature_recipe(card: dict[str, object]) -> None:
    fixture = json.loads(DEFAULT_FIXTURE.read_text(encoding="utf-8"))
    assert fixture["onnx_sha256"] == card["onnx_sha256"]
    for case in fixture["prepared"]:
        features = extract_features(prepare(decode_image((PHOTO_DIR / case["photo"]).read_bytes())))
        assert features.astype(np.float64).tolist() == case["features"]
    assert len(fixture["agreement"]) == len(list(PHOTO_DIR.glob("*.jpg")))
