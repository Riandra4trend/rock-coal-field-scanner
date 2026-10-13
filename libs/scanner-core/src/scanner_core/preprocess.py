"""Turn photo bytes into the fixed-size RGB array the texture features read.

Training and serving both go through :func:`decode_image` and :func:`prepare`, so a synthetic
training image takes exactly the same path from JPEG bytes to features as a field photo does.
"""

from __future__ import annotations

import io

import numpy as np
from numpy.typing import NDArray
from PIL import Image, ImageOps, UnidentifiedImageError

INPUT_SIZE = 128
MIN_SIDE = 64
RGB_MODE = "RGB"


class ImageDecodeError(ValueError):
    """The bytes are not an image Pillow can read, or the image is too small to screen."""


def decode_image(data: bytes) -> Image.Image:
    try:
        with Image.open(io.BytesIO(data)) as raw:
            raw.load()
            image = ImageOps.exif_transpose(raw).convert(RGB_MODE)
    except (UnidentifiedImageError, OSError) as exc:
        raise ImageDecodeError("unreadable image") from exc
    if min(image.size) < MIN_SIDE:
        raise ImageDecodeError("image too small")
    return image


def center_square(image: Image.Image) -> Image.Image:
    width, height = image.size
    side = min(width, height)
    left = (width - side) // 2
    top = (height - side) // 2
    return image.crop((left, top, left + side, top + side))


def prepare(image: Image.Image, size: int = INPUT_SIZE) -> NDArray[np.float32]:
    """Centre square crop, area-averaged resize and scaling to float32 RGB in [0, 1]."""
    square = center_square(image.convert(RGB_MODE))
    resized = square.resize((size, size), Image.Resampling.BOX)
    return np.asarray(resized, dtype=np.float32) / np.float32(255.0)


def encode_jpeg(rgb: NDArray[np.floating], quality: int) -> bytes:
    """Encode a float RGB array in [0, 1] as JPEG bytes, the way a phone camera would hand it over."""
    pixels = np.clip(np.rint(np.asarray(rgb, dtype=np.float64) * 255.0), 0, 255).astype(np.uint8)
    buffer = io.BytesIO()
    Image.fromarray(pixels).save(buffer, format="JPEG", quality=quality)
    return buffer.getvalue()
