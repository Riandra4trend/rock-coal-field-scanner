"""Write the fixture the app's tests use to prove its TypeScript port computes what the server computes.

Three kinds of case, all from synthetic data:

- ``resize``: random images and Pillow's box resize of their centre square, so the app's resampler can be
  checked pixel for pixel against the one the server uses
- ``prepared``: demo photos after the server's decode, crop and resize, with the server's 54 features, the
  bundle's probabilities, the prediction set and the feature guard distance
- ``agreement``: the server's prediction set for every demo photo, decoded from its JPEG bytes, which the app
  compares with its own decoder and pipeline

Run: ``uv run python -m scanner_ml.parity`` after ``scanner_ml.device``.
"""

from __future__ import annotations

import argparse
import base64
import json
from pathlib import Path
from typing import Any

import numpy as np
from numpy.typing import NDArray
from PIL import Image

from scanner_core.classes import ROCK_CLASSES
from scanner_core.conformal import ConformalMode, ConformalThresholds, prediction_set
from scanner_core.features import extract_features
from scanner_core.guard import FeatureGuard
from scanner_core.preprocess import INPUT_SIZE, center_square, decode_image, prepare
from scanner_ml.device import DEFAULT_OUT, REPOSITORY, probabilities
from scanner_ml.model import onnx_probabilities

PHOTO_DIR = REPOSITORY / "fixtures" / "demo-photos"
MODEL_DIR = REPOSITORY / "models" / "rock-texture"
DEFAULT_FIXTURE = REPOSITORY / "mobile" / "src" / "lib" / "vision" / "fixtures" / "parity.json"
PREPARED_PHOTOS = ("coal_high_rank-5.jpg", "quartz_vein-5.jpg", "laterite-5.jpg")
RESIZE_CASES = ((48, 36, 12), (50, 50, 16), (51, 40, 13), (20, 20, 32))
SEED = 4242


def _encode(pixels: NDArray[np.uint8]) -> str:
    return base64.b64encode(np.ascontiguousarray(pixels, dtype=np.uint8).tobytes()).decode("ascii")


def _resize_case(rng: np.random.Generator, width: int, height: int, size: int) -> dict[str, Any]:
    pixels = rng.integers(0, 256, size=(height, width, 3), dtype=np.uint8)
    resized = center_square(Image.fromarray(pixels)).resize((size, size), Image.Resampling.BOX)
    return {
        "width": width,
        "height": height,
        "size": size,
        "input": _encode(pixels),
        "expected": _encode(np.asarray(resized)),
    }


def _thresholds(card: dict[str, Any], coverage: float) -> ConformalThresholds:
    return ConformalThresholds.from_json(
        card["conformal"]["by_mode"][ConformalMode.CLASS_CONDITIONAL.value][f"{1.0 - coverage:g}"]
    )


def _prepared_case(name: str, bundle: dict[str, Any], thresholds: ConformalThresholds) -> dict[str, Any]:
    image = decode_image((PHOTO_DIR / name).read_bytes())
    pixels = np.asarray(center_square(image).resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BOX))
    features = extract_features(prepare(image))
    probs = probabilities(bundle, features)
    guard = FeatureGuard.from_json(bundle["guard"])
    members = prediction_set(probs, thresholds)
    return {
        "photo": name,
        "pixels": _encode(pixels),
        "features": [float(value) for value in features.astype(np.float64)],
        "probabilities": [float(value) for value in probs],
        "prediction_set": [ROCK_CLASSES[index].value for index in members],
        "guard_distance": guard.distance(features),
    }


def _agreement(card: dict[str, Any], thresholds: ConformalThresholds) -> list[dict[str, Any]]:
    paths = sorted(PHOTO_DIR.glob("*.jpg"))
    features = np.stack([extract_features(prepare(decode_image(path.read_bytes()))) for path in paths])
    probs = onnx_probabilities(MODEL_DIR / card["onnx_file"], features)
    sets = [[ROCK_CLASSES[index].value for index in prediction_set(row, thresholds)] for row in probs]
    pairs = zip(paths, sets, strict=True)
    return [{"photo": path.name, "prediction_set": members} for path, members in pairs]


def build_fixture(bundle_path: Path) -> dict[str, Any]:
    bundle = json.loads(bundle_path.read_text(encoding="utf-8"))
    card = json.loads((MODEL_DIR / "model-card.json").read_text(encoding="utf-8"))
    thresholds = _thresholds(card, float(bundle["target_coverage"]))
    rng = np.random.default_rng(SEED)
    return {
        "onnx_sha256": bundle["onnx_sha256"],
        "resize": [_resize_case(rng, *case) for case in RESIZE_CASES],
        "prepared": [_prepared_case(name, bundle, thresholds) for name in PREPARED_PHOTOS],
        "agreement": _agreement(card, thresholds),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bundle", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--out", type=Path, default=DEFAULT_FIXTURE)
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(build_fixture(args.bundle), separators=(",", ":")) + "\n"
    args.out.write_text(payload, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
