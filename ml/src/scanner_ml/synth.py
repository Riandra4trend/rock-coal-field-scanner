"""Procedural recipes for one synthetic surface texture per rock class.

These images are NOT field data. Each recipe paints a plausible-looking surface from noise primitives
(see :mod:`scanner_ml.noise`) with randomised colours and structure; docs/architecture.md and the model
card describe them. Parameter ranges of neighbouring coal ranks, and of dark carbonaceous claystone and
low-rank coal, overlap on purpose, so the classifier meets genuinely ambiguous photos.
"""

from __future__ import annotations

import math
from collections.abc import Callable

import numpy as np

from scanner_core.classes import RockClass
from scanner_ml import noise
from scanner_ml.noise import Float

GENERATOR_VERSION = "synth-v1"
Recipe = Callable[[np.random.Generator, int], Float]


def _colour(rng: np.random.Generator, rgb: tuple[float, float, float], spread: float) -> Float:
    """Base colour with a shared brightness jitter and a much smaller per-channel tint."""
    brightness = 1.0 + rng.normal(0.0, spread * 2.0)
    tint = rng.normal(0.0, spread / 4.0, 3)
    return np.clip(np.asarray(rgb) * brightness + tint, 0.0, 1.0)


def _roughen(rng: np.random.Generator, image: Float, amount: float = 0.07) -> Float:
    """Fine surface grain shared by every recipe, so no texture is unnaturally clean."""
    grain = noise.fractal_noise(rng, image.shape[0], base_cells=24, octaves=2, persistence=0.6)
    return image * (1.0 + amount * (grain - 0.5))[..., None]


def _paint(colour: Float, luminance: Float) -> Float:
    return colour[None, None, :] * luminance[..., None]


def _blend(base: Float, colour: Float, weight: Float) -> Float:
    return base * (1.0 - weight[..., None]) + colour[None, None, :] * weight[..., None]


def _glints(
    rng: np.random.Generator, image: Float, count: int, strength: float, where: Float | None = None
) -> Float:
    if count <= 0:
        return image
    highlight = noise.spots(rng, image.shape[0], count, (0.5, 1.3), where) * strength
    highlight *= noise.fractal_noise(rng, image.shape[0], base_cells=6, octaves=2)
    return image + (1.0 - image) * highlight[..., None]


def coal_low_rank(rng: np.random.Generator, size: int) -> Float:
    colour = _colour(rng, (0.25, 0.19, 0.14), 0.03)
    earthy = noise.fractal_noise(rng, size, base_cells=4, persistence=0.6)
    fibres = noise.oriented_fractal(rng, size, rng.uniform(3.0, 8.0), rng.uniform(0.0, 180.0))
    luminance = 0.78 + 0.4 * (earthy - 0.5) + 0.22 * (fibres - 0.5)
    if rng.random() < 0.3:
        colour = colour * rng.uniform(0.55, 0.75)
        warp = noise.fractal_noise(rng, size, base_cells=2, octaves=3)
        layering = noise.bands(size, rng.uniform(0, math.pi), rng.uniform(4.0, 10.0), warp, 0.3, 0.0)
        luminance = luminance + rng.uniform(0.08, 0.25) * (layering - 0.5)
    image = _paint(colour, luminance)
    if rng.random() < 0.6:
        cell = rng.uniform(30.0, 70.0)
        first, second, _ = noise.worley(rng, size, cell)
        broken = np.clip(noise.fractal_noise(rng, size, base_cells=4) * 2.2 - 0.7, 0.0, 1.0)
        cracks = noise.cell_edges(first, second, cell, rng.uniform(0.7, 1.4)) * broken
        image = image * (1.0 - 0.6 * cracks)[..., None]
    return _roughen(rng, _glints(rng, image, int(rng.integers(0, 5)), 0.12), 0.12)


def coal_medium_rank(rng: np.random.Generator, size: int) -> Float:
    tone = (0.115, 0.11, 0.105) if rng.random() < 0.75 else (0.15, 0.125, 0.1)
    colour = _colour(rng, tone, 0.015)
    angle = rng.uniform(0.0, math.pi)
    warp = noise.fractal_noise(rng, size, base_cells=2, octaves=3)
    signal = noise.bands(
        size, angle, rng.uniform(4.0, 12.0), warp, rng.uniform(0.1, 0.5), rng.uniform(0, 6.3)
    )
    bright = (signal > rng.uniform(0.45, 0.7)).astype(np.float64)
    texture = noise.fractal_noise(rng, size, base_cells=6, octaves=4)
    luminance = 0.85 + bright * rng.uniform(0.08, 0.7) + 0.2 * (texture - 0.5)
    image = _paint(colour, luminance)
    cleats = noise.periodic_lines(size, angle + math.pi / 2.0, rng.uniform(22.0, 60.0), 0.8, rng.random())
    cleats *= np.clip(noise.fractal_noise(rng, size, base_cells=3) * 2.4 - 0.9, 0.0, 1.0)
    image = image * (1.0 - 0.4 * cleats)[..., None]
    return _roughen(rng, _glints(rng, image, int(rng.integers(2, 40)), rng.uniform(0.3, 0.7), bright))


def coal_high_rank(rng: np.random.Generator, size: int) -> Float:
    colour = _colour(rng, (0.065, 0.065, 0.075), 0.01)
    smooth = noise.fractal_noise(rng, size, base_cells=2, octaves=3)
    luminance = 1.0 + 0.3 * (smooth - 0.5)
    if rng.random() < 0.5:
        warp = noise.fractal_noise(rng, size, base_cells=2, octaves=3)
        layering = noise.bands(size, rng.uniform(0, math.pi), rng.uniform(3.0, 10.0), warp, 0.2, 0.0)
        luminance += rng.uniform(0.1, 0.4) * layering
    image = _paint(colour, luminance)
    rows, cols = noise.coordinates(size)
    warp = noise.fractal_noise(rng, size, base_cells=3, octaves=4)
    sheen = np.zeros((size, size))
    for _ in range(int(rng.integers(1, 3))):
        row, col = rng.uniform(-0.3 * size, 1.3 * size, 2)
        radius = np.hypot(rows - row, cols - col) + 18.0 * (warp - 0.5)
        ripple = 0.5 + 0.5 * np.sin(2.0 * math.pi * radius / rng.uniform(16.0, 34.0))
        fade = np.clip(noise.fractal_noise(rng, size, base_cells=2, octaves=2) * 1.8 - 0.4, 0.0, 1.0)
        sheen = np.maximum(sheen, ripple**6 * fade)
    image = image + (0.8 - image) * (sheen * rng.uniform(0.08, 0.22))[..., None]
    return _roughen(rng, _glints(rng, image, int(rng.integers(4, 45)), rng.uniform(0.5, 0.95)), 0.1)


def sandstone(rng: np.random.Generator, size: int) -> Float:
    colour = _colour(rng, (0.74, 0.64, 0.48), 0.05)
    cell = rng.uniform(1.6, 5.0)
    first, second, ident = noise.worley(rng, size, cell)
    cells = int(ident.max()) + 1
    grain_luminance = rng.uniform(0.86, 1.1, cells)
    grain_luminance[rng.random(cells) < 0.03] *= 0.55
    image = _paint(colour, grain_luminance[ident]) * (1.0 + rng.normal(0.0, 0.015, (cells, 3)))[ident]
    quartz = (rng.random(cells) < 0.08)[ident].astype(np.float64) * 0.5
    image = _blend(image, np.array([0.9, 0.88, 0.84]), quartz)
    image = image * (1.0 - 0.22 * noise.cell_edges(first, second, cell, 0.7))[..., None]
    shading = noise.fractal_noise(rng, size, base_cells=2, octaves=3)
    return _roughen(rng, image * (0.92 + 0.16 * shading)[..., None])


def claystone(rng: np.random.Generator, size: int) -> Float:
    palettes = ((0.55, 0.55, 0.52), (0.5, 0.54, 0.48), (0.56, 0.5, 0.45), (0.24, 0.21, 0.18))
    colour = _colour(rng, palettes[int(rng.choice(4, p=(0.3, 0.2, 0.25, 0.25)))], 0.03)
    smooth = noise.fractal_noise(rng, size, base_cells=3, octaves=5, persistence=0.45)
    warp = noise.fractal_noise(rng, size, base_cells=2, octaves=2)
    angle = rng.uniform(0.0, math.pi)
    laminae = noise.bands(size, angle, rng.uniform(15.0, 40.0), warp, 0.3, 0.0)
    luminance = 1.0 + rng.uniform(0.12, 0.4) * (smooth - 0.5) + 0.06 * (laminae - 0.5)
    if rng.random() < 0.4:
        streak = noise.line_mask(
            size, angle + math.pi / 2.0, rng.uniform(0, size), rng.uniform(3, 9), warp, 20.0
        )
        luminance *= 1.0 - 0.45 * streak
    image = _paint(colour, luminance)
    if rng.random() < 0.3:
        crack = noise.line_mask(size, rng.uniform(0, math.pi), rng.uniform(0, size), 0.9, warp, 30.0)
        image = image * (1.0 - 0.5 * crack)[..., None]
    return _roughen(rng, image, 0.05)


def limestone(rng: np.random.Generator, size: int) -> Float:
    colour = _colour(rng, (0.8, 0.78, 0.72), 0.04)
    micrite = noise.fractal_noise(rng, size, base_cells=8, octaves=4)
    luminance = 1.0 + rng.uniform(0.1, 0.3) * (micrite - 0.5)
    shells = noise.ellipse_rings(rng, size, int(rng.integers(4, 18)), (2.0, 6.0))
    shells *= np.clip(noise.fractal_noise(rng, size, base_cells=8, octaves=2) * 2.0 - 0.4, 0.0, 1.0)
    luminance *= 1.0 - 0.14 * shells * rng.choice((-1.0, 1.0))
    image = _paint(colour, luminance)
    warp = noise.fractal_noise(rng, size, base_cells=3, octaves=4)
    for _ in range(int(rng.integers(1, 5))):
        vein = noise.line_mask(
            size, rng.uniform(0, math.pi), rng.uniform(0, size), rng.uniform(0.8, 2.5), warp, 25.0
        )
        image = _blend(image, np.array([0.95, 0.94, 0.9]), vein * 0.9)
    if rng.random() < 0.4:
        stylolite = noise.line_mask(size, rng.uniform(0, math.pi), rng.uniform(0, size), 1.2, warp, 14.0)
        image = image * (1.0 - 0.45 * stylolite)[..., None]
    return _roughen(rng, image, 0.06)


def quartz_vein(rng: np.random.Generator, size: int) -> Float:
    colour = _colour(rng, (0.88, 0.88, 0.86), 0.03)
    cell = rng.uniform(18.0, 40.0)
    first, second, ident = noise.worley(rng, size, cell)
    facets = rng.uniform(0.9, 1.06, int(ident.max()) + 1)[ident]
    cloud = noise.fractal_noise(rng, size, base_cells=3, octaves=5)
    image = _paint(colour, facets * (0.94 + 0.12 * cloud))
    image = _blend(image, np.array([0.6, 0.61, 0.63]), np.clip((cloud - 0.5) * 1.8, 0.0, 0.55))
    broken = np.clip(noise.fractal_noise(rng, size, base_cells=4) * 2.0 - 0.6, 0.0, 1.0)
    edges = noise.cell_edges(first, second, cell, 1.0) * broken
    image = image * (1.0 - 0.3 * edges)[..., None]
    if rng.random() < 0.7:
        stain = np.clip(noise.fractal_noise(rng, size, base_cells=4) * 1.6 - 0.5, 0.0, 1.0) * np.maximum(
            edges, 0.4
        )
        image = _blend(image, np.array([0.66, 0.42, 0.2]), stain * rng.uniform(0.4, 0.8))
    if rng.random() < 0.4:
        specks = noise.spots(rng, size, int(rng.integers(5, 25)), (0.8, 2.0))
        image = _blend(image, np.array([0.78, 0.68, 0.32]), specks)
    return _roughen(rng, _glints(rng, image, int(rng.integers(3, 12)), 0.5), 0.05)


def laterite(rng: np.random.Generator, size: int) -> Float:
    colour = _colour(rng, (0.6, 0.29, 0.15), 0.04)
    earthy = noise.fractal_noise(rng, size, base_cells=5, octaves=5, persistence=0.6)
    image = _paint(colour, 0.85 + 0.3 * (earthy - 0.5))
    cell = rng.uniform(7.0, 14.0)
    first, _, _ = noise.worley(rng, size, cell)
    radius = rng.uniform(0.3, 0.45)
    nodules = np.clip((radius - first) / 0.08, 0.0, 1.0)
    rims = np.exp(-(((first - radius) * cell / 1.2) ** 2))
    image = _blend(image, np.array([0.42, 0.18, 0.09]), nodules * 0.8)
    image = _blend(image, np.array([0.72, 0.42, 0.22]), rims * 0.5)
    mottles = np.clip((noise.fractal_noise(rng, size, base_cells=3) - 0.55) * 3.0, 0.0, 1.0)
    return _roughen(rng, _blend(image, np.array([0.78, 0.58, 0.28]), mottles * rng.uniform(0.3, 0.6)), 0.1)


RECIPES: dict[RockClass, Recipe] = {
    RockClass.COAL_LOW_RANK: coal_low_rank,
    RockClass.COAL_MEDIUM_RANK: coal_medium_rank,
    RockClass.COAL_HIGH_RANK: coal_high_rank,
    RockClass.SANDSTONE: sandstone,
    RockClass.CLAYSTONE: claystone,
    RockClass.LIMESTONE: limestone,
    RockClass.QUARTZ_VEIN: quartz_vein,
    RockClass.LATERITE: laterite,
}


def render_texture(rock_class: RockClass, rng: np.random.Generator, size: int) -> Float:
    return np.clip(RECIPES[rock_class](rng, size), 0.0, 1.0)
