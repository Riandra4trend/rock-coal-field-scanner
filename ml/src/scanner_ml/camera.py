"""Simulated phone photography: uneven light, white balance, exposure, focus, sensor noise and JPEG.

``FIELD`` is the condition the model is trained and calibrated on. ``SHIFTED`` is a deliberately harsher
condition (shade, missed focus, heavy compression) used only for evaluation, to show what happens to the
conformal coverage guarantee when new photos stop resembling the calibration photos.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
from PIL import Image, ImageFilter

from scanner_core.preprocess import encode_jpeg
from scanner_ml.noise import Float, coordinates


@dataclass(frozen=True)
class CameraProfile:
    name: str
    exposure: tuple[float, float]
    gradient: float
    vignette: float
    white_balance_sigma: float
    blur_radius: tuple[float, float]
    noise_sigma: tuple[float, float]
    jpeg_quality: tuple[int, int]


FIELD = CameraProfile("field", (0.75, 1.2), 0.35, 0.3, 0.05, (0.0, 1.5), (0.004, 0.025), (50, 95))
SHIFTED = CameraProfile("shifted", (0.5, 0.7), 0.5, 0.4, 0.1, (1.4, 2.4), (0.02, 0.04), (35, 55))


def _lighting(rng: np.random.Generator, size: int, profile: CameraProfile) -> Float:
    rows, cols = coordinates(size)
    angle = rng.uniform(0.0, 2.0 * math.pi)
    along = ((cols * math.cos(angle) + rows * math.sin(angle)) / size) - 0.5
    radius = np.hypot(rows / size - 0.5, cols / size - 0.5)
    gradient = 1.0 + rng.uniform(-profile.gradient, profile.gradient) * along
    return gradient * (1.0 - rng.uniform(0.0, profile.vignette) * radius**2 * 2.0)


def expose(rgb: Float, rng: np.random.Generator, profile: CameraProfile) -> Float:
    """Apply light, white balance, exposure and gamma, then optical blur and sensor noise."""
    size = rgb.shape[0]
    balance = 1.0 + rng.normal(0.0, profile.white_balance_sigma, 3)
    lit = (
        rgb
        * _lighting(rng, size, profile)[..., None]
        * balance[None, None, :]
        * rng.uniform(*profile.exposure)
    )
    lit = np.clip(lit, 0.0, 1.0) ** rng.uniform(0.9, 1.1)
    pixels = Image.fromarray(np.clip(np.rint(lit * 255.0), 0, 255).astype(np.uint8))
    blurred = np.asarray(
        pixels.filter(ImageFilter.GaussianBlur(rng.uniform(*profile.blur_radius))), dtype=np.float64
    )
    noisy = blurred / 255.0 + rng.normal(0.0, rng.uniform(*profile.noise_sigma), blurred.shape)
    return np.clip(noisy, 0.0, 1.0)


def photograph(rgb: Float, rng: np.random.Generator, profile: CameraProfile) -> bytes:
    low, high = profile.jpeg_quality
    return encode_jpeg(expose(rgb, rng, profile), quality=int(rng.integers(low, high + 1)))
