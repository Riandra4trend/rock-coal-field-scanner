"""Checks on the model bundle committed under models/rock-texture, which the API serves."""

import hashlib
import json
from pathlib import Path

import numpy as np
import pytest
from PIL import Image, ImageDraw

from scanner_core.classes import ROCK_CLASSES
from scanner_core.conformal import ConformalThresholds, evaluate_sets
from scanner_core.features import FEATURE_NAMES, FEATURE_VERSION, extract_features
from scanner_core.guard import FeatureGuard
from scanner_core.preprocess import decode_image, encode_jpeg, prepare
from scanner_ml.camera import FIELD
from scanner_ml.dataset import photo_features, render_photo
from scanner_ml.model import onnx_probabilities

MODEL_DIR = Path(__file__).resolve().parents[2] / "models" / "rock-texture"
FRESH_SEED = 5150
FRESH_PER_CLASS = 15


@pytest.fixture(scope="module")
def card() -> dict[str, object]:
    return json.loads((MODEL_DIR / "model-card.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def guard() -> FeatureGuard:
    return FeatureGuard.from_json(json.loads((MODEL_DIR / "feature-guard.json").read_text(encoding="utf-8")))


def test_card_pins_the_onnx_file_and_feature_recipe(card: dict[str, object]) -> None:
    digest = hashlib.sha256((MODEL_DIR / str(card["onnx_file"])).read_bytes()).hexdigest()
    assert digest == card["onnx_sha256"]
    assert card["feature_version"] == FEATURE_VERSION
    assert card["feature_count"] == len(FEATURE_NAMES)
    assert card["classes"] == [rock_class.value for rock_class in ROCK_CLASSES]


def test_card_holds_class_conditional_thresholds_for_the_default_level(card: dict[str, object]) -> None:
    conformal = card["conformal"]
    assert isinstance(conformal, dict)
    payload = conformal["by_mode"]["class_conditional"]["0.1"]
    thresholds = ConformalThresholds.from_json(payload)
    assert len(thresholds.thresholds) == len(ROCK_CLASSES)
    assert all(count >= 100 for count in thresholds.calibration_counts)


def test_guard_rejects_photos_that_are_not_rock(guard: FeatureGuard) -> None:
    page = Image.new("RGB", (192, 192), (245, 245, 240))
    draw = ImageDraw.Draw(page)
    for line in range(12):
        draw.text((8, 8 + line * 15), "Laporan uji sampel", fill=(20, 20, 20))
    non_rock = [np.full((192, 192, 3), 0.5), np.asarray(page) / 255.0]
    for image in non_rock:
        assert guard.is_unfamiliar(extract_features(prepare(decode_image(encode_jpeg(image, 85)))))


def test_guard_accepts_most_synthetic_rock_photos(guard: FeatureGuard) -> None:
    rng = np.random.default_rng(31)
    flags = [guard.is_unfamiliar(photo_features(render_photo(rock, rng, FIELD))) for rock in ROCK_CLASSES * 2]
    assert sum(flags) <= 1


def test_shipped_thresholds_hold_their_coverage_on_fresh_synthetic_photos(card: dict[str, object]) -> None:
    """Photos from a seed no split used, rendered and photographed exactly like the calibration photos."""
    rng = np.random.default_rng(FRESH_SEED)
    labels = np.repeat(np.arange(len(ROCK_CLASSES)), FRESH_PER_CLASS)
    features = np.stack([photo_features(render_photo(ROCK_CLASSES[label], rng, FIELD)) for label in labels])
    probabilities = onnx_probabilities(MODEL_DIR / str(card["onnx_file"]), features)
    conformal = card["conformal"]
    assert isinstance(conformal, dict)
    thresholds = ConformalThresholds.from_json(conformal["by_mode"]["class_conditional"]["0.1"])
    report = evaluate_sets(probabilities, labels, thresholds)
    assert report.coverage >= 0.85
    assert report.mean_set_size < 1.5
