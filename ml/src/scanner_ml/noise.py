"""Procedural noise primitives the texture recipes are built from.

All fields are float64 arrays of shape ``(size, size)``; most are scaled to [0, 1]. Every function draws
only from the ``numpy.random.Generator`` it is given, so a seed reproduces an image exactly.
"""

from __future__ import annotations

import math

import numpy as np
from numpy.typing import NDArray
from PIL import Image

Float = NDArray[np.float64]
ROTATION_MARGIN = 1.5


def normalize(field: Float) -> Float:
    low, high = float(field.min()), float(field.max())
    if high - low < 1e-12:
        return np.zeros_like(field)
    return (field - low) / (high - low)


def upsample(grid: Float, size: int) -> Float:
    image = Image.fromarray(np.asarray(grid, dtype=np.float32))
    return np.asarray(image.resize((size, size), Image.Resampling.BICUBIC), dtype=np.float64)


def value_noise(rng: np.random.Generator, size: int, cells_y: int, cells_x: int) -> Float:
    """Smooth random field: a coarse random grid, bicubically upsampled."""
    return normalize(upsample(rng.random((max(cells_y, 2), max(cells_x, 2))), size))


def fractal_noise(
    rng: np.random.Generator,
    size: int,
    base_cells: int = 3,
    octaves: int = 5,
    persistence: float = 0.55,
    stretch: float = 1.0,
) -> Float:
    """Sum of value-noise octaves; ``stretch`` above 1 elongates features along the x axis."""
    total = np.zeros((size, size))
    amplitude, cells = 1.0, float(base_cells)
    for _ in range(octaves):
        total += amplitude * value_noise(rng, size, int(cells * stretch), int(cells))
        amplitude *= persistence
        cells *= 2.0
    return normalize(total)


def rotate_crop(field: Float, angle_degrees: float, size: int) -> Float:
    rotated = Image.fromarray(np.asarray(field, dtype=np.float32)).rotate(
        angle_degrees, resample=Image.Resampling.BICUBIC
    )
    big = rotated.size[0]
    offset = (big - size) // 2
    return np.asarray(rotated.crop((offset, offset, offset + size, offset + size)), dtype=np.float64)


def oriented_fractal(
    rng: np.random.Generator, size: int, stretch: float, angle_degrees: float, base_cells: int = 3
) -> Float:
    big = math.ceil(size * ROTATION_MARGIN)
    return normalize(rotate_crop(fractal_noise(rng, big, base_cells, 5, 0.55, stretch), angle_degrees, size))


def coordinates(size: int) -> tuple[Float, Float]:
    rows, cols = np.mgrid[0:size, 0:size].astype(np.float64)
    return rows, cols


def bands(size: int, angle: float, frequency: float, warp: Float, warp_amount: float, phase: float) -> Float:
    """Parallel sinusoidal bands across the image, bent by a warp field."""
    rows, cols = coordinates(size)
    along = (cols * math.cos(angle) + rows * math.sin(angle)) / size
    return 0.5 + 0.5 * np.sin(2.0 * math.pi * (frequency * along + warp_amount * warp) + phase)


def line_mask(size: int, angle: float, offset: float, width: float, warp: Float, warp_pixels: float) -> Float:
    """A soft line of about ``width`` pixels through the image, displaced by ``warp``."""
    rows, cols = coordinates(size)
    distance = cols * math.cos(angle) + rows * math.sin(angle) - offset + warp_pixels * (warp - 0.5)
    return np.exp(-((distance / width) ** 2))


def periodic_lines(size: int, angle: float, spacing: float, width: float, phase: float) -> Float:
    rows, cols = coordinates(size)
    along = (cols * math.cos(angle) + rows * math.sin(angle)) / spacing + phase
    distance = np.abs(along - np.round(along)) * spacing
    return np.exp(-((distance / width) ** 2))


def worley(rng: np.random.Generator, size: int, cell: float) -> tuple[Float, Float, NDArray[np.int64]]:
    """Jittered-grid cellular noise: nearest and second-nearest seed distances (in cells) and the cell id."""
    count = math.ceil(size / cell) + 2
    jitter = rng.random((count, count, 2))
    rows, cols = coordinates(size)
    rows, cols = rows / cell, cols / cell
    base_rows, base_cols = np.floor(rows).astype(np.int64), np.floor(cols).astype(np.int64)
    first = np.full((size, size), np.inf)
    second = np.full((size, size), np.inf)
    ident = np.zeros((size, size), dtype=np.int64)
    for d_row in (-1, 0, 1):
        for d_col in (-1, 0, 1):
            grid_rows, grid_cols = base_rows + d_row, base_cols + d_col
            seed_rows = grid_rows + jitter[grid_rows + 1, grid_cols + 1, 0]
            seed_cols = grid_cols + jitter[grid_rows + 1, grid_cols + 1, 1]
            distance = np.hypot(rows - seed_rows, cols - seed_cols)
            closer = distance < first
            second = np.where(closer, first, np.minimum(second, distance))
            ident = np.where(closer, (grid_rows + 1) * count + grid_cols + 1, ident)
            first = np.where(closer, distance, first)
    return first, second, ident


def cell_edges(first: Float, second: Float, cell: float, width: float) -> Float:
    """Soft boundaries between Worley cells, about ``width`` pixels wide."""
    return np.exp(-(((second - first) * cell / width) ** 2))


def _window(size: int, row: float, col: float, reach: float) -> tuple[slice, slice]:
    top, bottom = max(int(row - reach), 0), min(int(row + reach) + 1, size)
    left, right = max(int(col - reach), 0), min(int(col + reach) + 1, size)
    return slice(top, bottom), slice(left, right)


def spots(
    rng: np.random.Generator, size: int, count: int, radius: tuple[float, float], where: Float | None = None
) -> Float:
    """Gaussian spots, optionally placed only where ``where`` is above 0.5."""
    field = np.zeros((size, size))
    candidates = np.argwhere(where > 0.5) if where is not None else None
    for _ in range(count):
        if candidates is not None and len(candidates) > 0:
            row, col = candidates[rng.integers(len(candidates))].astype(np.float64)
        else:
            row, col = rng.uniform(0, size, 2)
        sigma = rng.uniform(*radius)
        rows_slice, cols_slice = _window(size, row, col, 4.0 * sigma)
        rows, cols = np.mgrid[rows_slice, cols_slice].astype(np.float64)
        blob = np.exp(-((rows - row) ** 2 + (cols - col) ** 2) / (2.0 * sigma**2))
        field[rows_slice, cols_slice] = np.maximum(field[rows_slice, cols_slice], blob)
    return field


def ellipse_rings(rng: np.random.Generator, size: int, count: int, radius: tuple[float, float]) -> Float:
    """Thin elliptical outlines, like shell fragments cut by the rock surface."""
    field = np.zeros((size, size))
    for _ in range(count):
        row, col = rng.uniform(0, size, 2)
        major = rng.uniform(*radius)
        minor = major * rng.uniform(0.3, 0.7)
        angle = rng.uniform(0, math.pi)
        rows_slice, cols_slice = _window(size, row, col, major + 4.0)
        rows, cols = np.mgrid[rows_slice, cols_slice].astype(np.float64)
        u = (cols - col) * math.cos(angle) + (rows - row) * math.sin(angle)
        v = -(cols - col) * math.sin(angle) + (rows - row) * math.cos(angle)
        level = np.sqrt((u / major) ** 2 + (v / minor) ** 2)
        ring = np.exp(-(((level - 1.0) * major / 0.9) ** 2))
        field[rows_slice, cols_slice] = np.maximum(field[rows_slice, cols_slice], ring)
    return field
