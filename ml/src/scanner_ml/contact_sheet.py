"""Render a labelled grid of synthetic photos per class, so anyone can see what the model was trained on.

Run: ``uv run python -m scanner_ml.contact_sheet --out ml/reports/synthetic-contact-sheet.png``
"""

from __future__ import annotations

import argparse
import io
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from scanner_core.classes import ROCK_CLASSES
from scanner_ml.camera import FIELD, photograph
from scanner_ml.synth import render_texture

TILE = 192
LABEL_HEIGHT = 34
BACKGROUND = (250, 250, 249)
TEXT = (28, 25, 23)


def render_sheet(per_class: int, seed: int) -> Image.Image:
    rng = np.random.default_rng(seed)
    width = TILE * per_class
    sheet = Image.new("RGB", (width, (TILE + LABEL_HEIGHT) * len(ROCK_CLASSES)), BACKGROUND)
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=20)
    for row, rock_class in enumerate(ROCK_CLASSES):
        top = row * (TILE + LABEL_HEIGHT)
        draw.text((8, top + 6), rock_class.value, fill=TEXT, font=font)
        for column in range(per_class):
            photo = photograph(render_texture(rock_class, rng, TILE), rng, FIELD)
            with Image.open(io.BytesIO(photo)) as tile:
                sheet.paste(tile.convert("RGB"), (column * TILE, top + LABEL_HEIGHT))
    return sheet


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("ml/reports/synthetic-contact-sheet.png"))
    parser.add_argument("--per-class", type=int, default=6)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    render_sheet(args.per_class, args.seed).save(args.out)


if __name__ == "__main__":
    main()
