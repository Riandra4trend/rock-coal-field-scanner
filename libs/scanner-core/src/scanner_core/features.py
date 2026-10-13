"""Hand-built texture features: colour statistics, grey-level co-occurrence (GLCM), local binary patterns
(LBP) and gradient structure.

Everything is plain NumPy so the same arithmetic runs in training, in the API and in the app's TypeScript
port (``mobile/src/lib/vision``). Wherever a comparison decides a count (grey levels, LBP bits), the
arithmetic is written so another platform can repeat it bit for bit: the luma is three explicit products
summed left to right rather than a matrix product, which may use fused multiply-adds. :data:`FEATURE_VERSION`
names this exact recipe; a model card records it, and the API refuses a model trained on a different recipe.
"""

from __future__ import annotations

import math

import numpy as np
from numpy.typing import NDArray

FEATURE_VERSION = "texture-v2"
LUMA = np.array([0.299, 0.587, 0.114], dtype=np.float64)
EPS = 1e-9
SPECULAR_VALUE = 0.92
SPECULAR_SATURATION = 0.15
EDGE_MAGNITUDE = 0.08
GLCM_LEVELS = 16
GLCM_DISTANCES = (1, 3)
GLCM_DIRECTIONS = ((0, 1), (-1, 1), (-1, 0), (-1, -1))
GLCM_PROPERTIES = ("contrast", "dissimilarity", "homogeneity", "energy", "correlation", "entropy")
LBP_NEIGHBOURS = ((-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1))
LBP_BINS = len(LBP_NEIGHBOURS) + 2
LBP_SCALES = (1, 2)
MIN_SIDE = 16

COLOUR_NAMES = (
    "r_mean",
    "g_mean",
    "b_mean",
    "r_std",
    "g_std",
    "b_std",
    "sat_mean",
    "sat_std",
    "val_mean",
    "val_std",
    "val_p10",
    "val_p50",
    "val_p90",
    "hue_cos",
    "hue_sin",
    "specular_fraction",
    "chroma_r",
    "chroma_g",
)
GLCM_NAMES = tuple(f"glcm_d{d}_{prop}" for d in GLCM_DISTANCES for prop in GLCM_PROPERTIES)
LBP_NAMES = tuple(f"lbp_s{scale}_bin{index}" for scale in LBP_SCALES for index in range(LBP_BINS))
GRADIENT_NAMES = ("grad_mean", "grad_std", "edge_density", "orientation_coherence")
FEATURE_NAMES: tuple[str, ...] = COLOUR_NAMES + GLCM_NAMES + LBP_NAMES + GRADIENT_NAMES

Float = NDArray[np.float64]


def grayscale(rgb: Float) -> Float:
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    return np.asarray(red * LUMA[0] + green * LUMA[1] + blue * LUMA[2], dtype=np.float64)


def hsv(rgb: Float) -> tuple[Float, Float, Float]:
    """Hue in [0, 1), saturation and value, as in the usual hexcone model."""
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    value = rgb.max(axis=2)
    delta = value - rgb.min(axis=2)
    saturation = np.where(value > EPS, delta / np.maximum(value, EPS), 0.0)
    safe = np.maximum(delta, EPS)
    hue = np.select(
        [delta <= EPS, value == red, value == green],
        [np.zeros_like(value), ((green - blue) / safe) % 6.0, (blue - red) / safe + 2.0],
        default=(red - green) / safe + 4.0,
    )
    return hue / 6.0, saturation, value


def colour_features(rgb: Float) -> list[float]:
    hue, saturation, value = hsv(rgb)
    weight = saturation.sum() + EPS
    angle = 2.0 * math.pi * hue
    channel_sum = rgb.sum(axis=2) + EPS
    specular = (value > SPECULAR_VALUE) & (saturation < SPECULAR_SATURATION)
    p10, p50, p90 = np.percentile(value, [10, 50, 90])
    return [
        *rgb.mean(axis=(0, 1)).tolist(),
        *rgb.std(axis=(0, 1)).tolist(),
        float(saturation.mean()),
        float(saturation.std()),
        float(value.mean()),
        float(value.std()),
        float(p10),
        float(p50),
        float(p90),
        float((saturation * np.cos(angle)).sum() / weight),
        float((saturation * np.sin(angle)).sum() / weight),
        float(specular.mean()),
        float((rgb[..., 0] / channel_sum).mean()),
        float((rgb[..., 1] / channel_sum).mean()),
    ]


def quantize(gray: Float, levels: int = GLCM_LEVELS) -> NDArray[np.int64]:
    return np.clip(np.floor(gray * levels), 0, levels - 1).astype(np.int64)


def glcm(levels_image: NDArray[np.int64], d_row: int, d_col: int, levels: int = GLCM_LEVELS) -> Float:
    """Symmetric, normalised co-occurrence matrix of grey levels for one pixel offset."""
    rows, cols = levels_image.shape
    r0, r1 = max(0, -d_row), rows - max(0, d_row)
    c0, c1 = max(0, -d_col), cols - max(0, d_col)
    first = levels_image[r0:r1, c0:c1]
    second = levels_image[r0 + d_row : r1 + d_row, c0 + d_col : c1 + d_col]
    pairs = (first * levels + second).ravel()
    counts = np.bincount(pairs, minlength=levels * levels).reshape(levels, levels).astype(np.float64)
    symmetric = counts + counts.T
    total = symmetric.sum()
    return symmetric / total if total > 0 else symmetric


def glcm_properties(matrix: Float) -> list[float]:
    i, j = np.indices(matrix.shape, dtype=np.float64)
    diff = i - j
    mu_i, mu_j = float((i * matrix).sum()), float((j * matrix).sum())
    sd_i = math.sqrt(float((matrix * (i - mu_i) ** 2).sum()))
    sd_j = math.sqrt(float((matrix * (j - mu_j) ** 2).sum()))
    spread = sd_i * sd_j
    correlation = float(((i - mu_i) * (j - mu_j) * matrix).sum() / spread) if spread > EPS else 1.0
    nonzero = matrix[matrix > 0]
    return [
        float((matrix * diff**2).sum()),
        float((matrix * np.abs(diff)).sum()),
        float((matrix / (1.0 + diff**2)).sum()),
        math.sqrt(float((matrix**2).sum())),
        correlation,
        float(-(nonzero * np.log2(nonzero)).sum()),
    ]


def glcm_features(gray: Float) -> list[float]:
    levels_image = quantize(gray)
    features: list[float] = []
    for distance in GLCM_DISTANCES:
        per_direction = [
            glcm_properties(glcm(levels_image, d_row * distance, d_col * distance))
            for d_row, d_col in GLCM_DIRECTIONS
        ]
        features.extend(np.mean(np.array(per_direction), axis=0).tolist())
    return features


def lbp_labels(gray: Float) -> NDArray[np.int64]:
    """Rotation-invariant uniform LBP labels (8 neighbours, radius 1): 0 to 8 ones, 9 for non-uniform."""
    rows, cols = gray.shape
    center = gray[1 : rows - 1, 1 : cols - 1]
    bits = np.stack(
        [gray[1 + dr : rows - 1 + dr, 1 + dc : cols - 1 + dc] >= center for dr, dc in LBP_NEIGHBOURS]
    ).astype(np.int8)
    ones = bits.sum(axis=0)
    transitions = (bits != np.roll(bits, -1, axis=0)).sum(axis=0)
    return np.where(transitions <= 2, ones, LBP_BINS - 1).astype(np.int64)


def downsample(gray: Float, factor: int) -> Float:
    rows, cols = (gray.shape[0] // factor) * factor, (gray.shape[1] // factor) * factor
    trimmed = gray[:rows, :cols]
    return np.asarray(trimmed.reshape(rows // factor, factor, cols // factor, factor).mean(axis=(1, 3)))


def lbp_features(gray: Float) -> list[float]:
    features: list[float] = []
    for scale in LBP_SCALES:
        labels = lbp_labels(downsample(gray, scale) if scale > 1 else gray)
        histogram = np.bincount(labels.ravel(), minlength=LBP_BINS).astype(np.float64)
        features.extend((histogram / max(labels.size, 1)).tolist())
    return features


def gradient_features(gray: Float) -> list[float]:
    grad_rows, grad_cols = np.gradient(gray)
    magnitude = np.hypot(grad_cols, grad_rows)
    jxx, jyy, jxy = (grad_cols**2).mean(), (grad_rows**2).mean(), (grad_cols * grad_rows).mean()
    coherence = math.sqrt(float((jxx - jyy) ** 2 + 4.0 * jxy**2)) / float(jxx + jyy + EPS)
    return [
        float(magnitude.mean()),
        float(magnitude.std()),
        float((magnitude > EDGE_MAGNITUDE).mean()),
        coherence,
    ]


def extract_features(rgb: NDArray[np.floating]) -> NDArray[np.float32]:
    """Feature vector for one prepared RGB image in [0, 1], in the order of :data:`FEATURE_NAMES`."""
    image = np.asarray(rgb, dtype=np.float64)
    if image.ndim != 3 or image.shape[2] != 3 or min(image.shape[:2]) < MIN_SIDE:
        raise ValueError("expected an RGB image of at least 16 by 16 pixels")
    gray = grayscale(image)
    vector = colour_features(image) + glcm_features(gray) + lbp_features(gray) + gradient_features(gray)
    return np.asarray(vector, dtype=np.float32)
