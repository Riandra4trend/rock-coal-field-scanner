"""Synthetic handheld XRF exports (three shots per sample) and matching lab assays for the demo."""

from __future__ import annotations

import numpy as np

HEADER = "Sample ID,Reading No,Element,Concentration,Unit,Error,LOD,Surface"


def _line(
    sample_id: str,
    shot: int,
    element: str,
    value: float | None,
    unit: str,
    error: float,
    lod: float,
    surface: str,
) -> str:
    shown = "<LOD" if value is None else f"{value:.4g}"
    shown_error = "" if value is None else f"{error:.3g}"
    return f"{sample_id},{shot},{element},{shown},{unit},{shown_error},{lod:g},{surface}"


def quartz_vein(sample_id: str, rng: np.random.Generator, gold_seen: bool) -> tuple[str, dict[str, float]]:
    """A vein sample with arsenic, lead and copper pathfinders; when ``gold_seen``, some shots detect gold."""
    lines = [HEADER]
    gold_values: list[float] = []
    arsenic, lead, copper = rng.uniform(40, 900), rng.uniform(20, 2500), rng.uniform(60, 1200)
    for shot in (1, 2, 3):
        gold = float(rng.uniform(8, 35)) if gold_seen and (shot == 1 or rng.random() < 0.5) else None
        if gold is not None:
            gold_values.append(gold)
        lines.append(
            _line(
                sample_id,
                shot,
                "Au",
                gold,
                "ppm",
                (gold or 0.0) * 0.28,
                float(rng.uniform(5, 8)),
                "rough face",
            )
        )
        lines.append(
            _line(
                sample_id,
                shot,
                "As",
                arsenic * rng.uniform(0.8, 1.2),
                "ppm",
                arsenic * 0.08,
                12,
                "rough face",
            )
        )
        lines.append(
            _line(sample_id, shot, "Pb", lead * rng.uniform(0.8, 1.2), "ppm", lead * 0.05, 15, "rough face")
        )
        lines.append(
            _line(
                sample_id, shot, "Cu", copper * rng.uniform(0.8, 1.2), "ppm", copper * 0.15, 25, "rough face"
            )
        )
        lines.append(_line(sample_id, shot, "Fe", float(rng.uniform(1.0, 6.0)), "%", 0.2, 0.01, "rough face"))
        lines.append(_line(sample_id, shot, "S", float(rng.uniform(0.1, 2.8)), "%", 0.12, 0.05, "rough face"))
    true_gold = max(gold_values) * rng.uniform(0.5, 1.1) if gold_values else rng.uniform(0.05, 2.5)
    assay = {
        "au_fire_assay_ppm": round(float(true_gold), 2),
        "cu_ppm": round(float(copper * rng.uniform(0.75, 1.1))),
    }
    return "\n".join(lines) + "\n", assay


def laterite(sample_id: str, rng: np.random.Generator) -> tuple[str, dict[str, float]]:
    """A bagged laterite sample: nickel and iron in per cent, cobalt sometimes below detection, no gold."""
    lines = [HEADER]
    nickel, iron = rng.uniform(0.6, 2.2), rng.uniform(15, 45)
    shots = []
    for shot in (1, 2, 3):
        reading = nickel * rng.uniform(0.92, 1.08)
        shots.append(reading)
        cobalt = float(rng.uniform(250, 1400)) if rng.random() < 0.6 else None
        lines.append(_line(sample_id, shot, "Ni", reading, "%", 0.05, 0.01, "bag"))
        lines.append(_line(sample_id, shot, "Fe", iron * rng.uniform(0.95, 1.05), "%", 0.6, 0.02, "bag"))
        lines.append(_line(sample_id, shot, "Co", cobalt, "ppm", (cobalt or 0.0) * 0.1, 120, "bag"))
        lines.append(_line(sample_id, shot, "Cu", float(rng.uniform(20, 90)), "ppm", 12, 20, "bag"))
        lines.append(_line(sample_id, shot, "Au", None, "ppm", 0, 7.5, "bag"))
    assay = {"ni_pct": round(float(np.mean(shots) * rng.uniform(0.85, 1.05)), 2)}
    return "\n".join(lines) + "\n", assay
