"""Field surface conditions painted over a clean texture: wet, dusty or partly shadowed.

Pit faces and core trays are rarely clean and evenly lit. Water darkens a surface and adds specular glints,
which makes coal ranks harder to tell apart; dust lowers contrast and pushes colours towards a common
grey-brown; a hand or a high wall throws a soft shadow over part of the frame. Each condition is drawn
independently, so a photo can be wet and shadowed at once.
"""

from __future__ import annotations

import math

import numpy as np

from scanner_ml import noise
from scanner_ml.noise import Float

WET_PROBABILITY = 0.3
DUSTY_PROBABILITY = 0.3
SHADOW_PROBABILITY = 0.3
DUST_COLOUR = np.array([0.62, 0.56, 0.48])


def wet(rng: np.random.Generator, image: Float) -> Float:
    darker = np.clip(image, 0.0, 1.0) ** rng.uniform(1.15, 1.45) * rng.uniform(0.65, 0.85)
    glints = noise.spots(rng, image.shape[0], int(rng.integers(10, 50)), (0.6, 1.8)) * rng.uniform(0.4, 0.85)
    return darker + (1.0 - darker) * glints[..., None]


def dusty(rng: np.random.Generator, image: Float) -> Float:
    patches = noise.fractal_noise(rng, image.shape[0], base_cells=3, octaves=4)
    weight = rng.uniform(0.15, 0.5) * (0.5 + patches)
    return image * (1.0 - weight[..., None]) + DUST_COLOUR[None, None, :] * weight[..., None]


def shadowed(rng: np.random.Generator, image: Float) -> Float:
    size = image.shape[0]
    rows, cols = noise.coordinates(size)
    angle = rng.uniform(0.0, 2.0 * math.pi)
    edge = (cols * math.cos(angle) + rows * math.sin(angle)) / size - rng.uniform(-0.2, 0.6)
    softness = rng.uniform(0.02, 0.12)
    cover = 1.0 / (1.0 + np.exp(-edge / softness))
    return np.asarray(image * (1.0 - rng.uniform(0.3, 0.55) * cover)[..., None], dtype=np.float64)


def apply_conditions(rng: np.random.Generator, image: Float) -> Float:
    result = image
    if rng.random() < WET_PROBABILITY:
        result = wet(rng, result)
    if rng.random() < DUSTY_PROBABILITY:
        result = dusty(rng, result)
    if rng.random() < SHADOW_PROBABILITY:
        result = shadowed(rng, result)
    return np.clip(result, 0.0, 1.0)
