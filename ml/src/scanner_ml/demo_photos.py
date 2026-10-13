"""Export a few synthetic photos per class for the API demo seed and the app screenshots.

Run: ``uv run python -m scanner_ml.demo_photos`` (writes ``fixtures/demo-photos/<class>-<n>.jpg``). The photos
come from the same renderer, surface conditions and camera profile as the training data, with a seed the
training splits never use, then are upscaled two times so they display well on a phone screen.
"""

from __future__ import annotations

import argparse
import io
from pathlib import Path

import numpy as np
from PIL import Image

from scanner_core.classes import ROCK_CLASSES
from scanner_ml.camera import FIELD
from scanner_ml.dataset import render_photo

DEMO_SEED = 9090
DISPLAY_SCALE = 2
JPEG_QUALITY = 85


def export(out_dir: Path, per_class: int, seed: int = DEMO_SEED) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for index, rock_class in enumerate(ROCK_CLASSES):
        rng = np.random.default_rng([seed, index])
        for number in range(1, per_class + 1):
            with Image.open(io.BytesIO(render_photo(rock_class, rng, FIELD))) as photo:
                side = photo.size[0] * DISPLAY_SCALE
                large = photo.convert("RGB").resize((side, side), Image.Resampling.LANCZOS)
            path = out_dir / f"{rock_class.value}-{number}.jpg"
            large.save(path, format="JPEG", quality=JPEG_QUALITY)
            written.append(path)
    return written


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("fixtures/demo-photos"))
    parser.add_argument("--per-class", type=int, default=5)
    args = parser.parse_args()
    export(args.out, args.per_class)


if __name__ == "__main__":
    main()
