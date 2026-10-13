"""Build the synthetic splits as feature matrices, exactly the way the API sees a photo.

Each sample is rendered (:mod:`scanner_ml.synth`), photographed into JPEG bytes (:mod:`scanner_ml.camera`),
then decoded, prepared and featurised with the same :mod:`scanner_core` functions the API calls. Splits use
separate seeds, so train, calibration and test never share an image.
"""

from __future__ import annotations

from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from numpy.typing import NDArray

from scanner_core.classes import ROCK_CLASSES, RockClass
from scanner_core.features import FEATURE_VERSION, extract_features
from scanner_core.preprocess import decode_image, prepare
from scanner_ml.camera import FIELD, SHIFTED, CameraProfile, photograph
from scanner_ml.surface import apply_conditions
from scanner_ml.synth import GENERATOR_VERSION, render_texture

RENDER_SIZE = 192


@dataclass(frozen=True)
class SplitSpec:
    name: str
    per_class: int
    seed: int
    profile: CameraProfile


SPLITS: dict[str, SplitSpec] = {
    spec.name: spec
    for spec in (
        SplitSpec("train", 240, 101, FIELD),
        SplitSpec("calibration", 150, 202, FIELD),
        SplitSpec("test", 150, 303, FIELD),
        SplitSpec("shifted_test", 80, 404, SHIFTED),
    )
}


@dataclass(frozen=True)
class Split:
    features: NDArray[np.float32]
    labels: NDArray[np.int64]


def render_photo(rock_class: RockClass, rng: np.random.Generator, profile: CameraProfile) -> bytes:
    surface = apply_conditions(rng, render_texture(rock_class, rng, RENDER_SIZE))
    return photograph(surface, rng, profile)


def photo_features(jpeg: bytes) -> NDArray[np.float32]:
    return extract_features(prepare(decode_image(jpeg)))


def _render_class(spec: SplitSpec, index: int) -> NDArray[np.float32]:
    rng = np.random.default_rng([spec.seed, index])
    rock_class = ROCK_CLASSES[index]
    return np.stack(
        [photo_features(render_photo(rock_class, rng, spec.profile)) for _ in range(spec.per_class)]
    )


def build_split(spec: SplitSpec, workers: int = 2) -> Split:
    """Render every class with its own seed, so the result does not depend on the worker count."""
    indices = range(len(ROCK_CLASSES))
    with ProcessPoolExecutor(max_workers=workers) as pool:
        blocks = list(pool.map(_render_class, [spec] * len(ROCK_CLASSES), indices))
    labels = np.concatenate([np.full(spec.per_class, index, dtype=np.int64) for index in indices])
    return Split(np.concatenate(blocks).astype(np.float32), labels)


def cache_path(data_dir: Path, spec: SplitSpec) -> Path:
    return data_dir / f"{spec.name}-{spec.per_class}-{spec.seed}-{GENERATOR_VERSION}-{FEATURE_VERSION}.npz"


def load_split(data_dir: Path, name: str) -> Split:
    """Load a cached split, building and caching it on first use."""
    spec = SPLITS[name]
    path = cache_path(data_dir, spec)
    if path.exists():
        with np.load(path) as cached:
            return Split(cached["features"], cached["labels"])
    split = build_split(spec)
    data_dir.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(path, features=split.features, labels=split.labels)
    return split
