"""Simulation study: does a 90% calorific interval hold the lab GAR 90% of the time?

Compares the shipped calibration (fitted on lab GAR from field values) with the tempting alternative
(fitted on the dry, ash-free basis, then converted to GAR with the field moisture and ash). Synthetic data
only, from :mod:`field_scanner.demo.coal_truth`: the field kit reads moisture 0.5 points high with 0.8 points
of noise. Run: ``uv run python -m field_scanner.demo.interval_study --out docs/results/interval-study.json``
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np

from field_scanner.coal.bases import Basis, BasisContext, convert
from field_scanner.coal.calibration import fit_linear
from field_scanner.coal.estimator import CALIBRATION_FEATURES, calibration_features, field_proximate
from field_scanner.coal.trade import gar_from_gad
from field_scanner.demo.coal_truth import LabReading, draw_truth, field_reading, lab_gar, lab_reading

LEVEL = 0.9
REPEATS = 5
NEW_SAMPLES = 600
DAF_FEATURES = ("vm_daf", "total_moisture")
LINE_END = "\n"


def _lab_daf(reading: LabReading) -> float:
    return reading.gross_ad_kcal * 100.0 / (100.0 - reading.air_dried_moisture - reading.ash_ad)


def coverage(pairs: int, seed: int, shipped: bool) -> float:
    rng = np.random.default_rng(seed)
    rows, targets = [], []
    for _ in range(pairs):
        truth = draw_truth(rng)
        rows.append(calibration_features(field_reading(truth, rng)))
        lab = lab_reading(truth, rng)
        targets.append(lab_gar(lab) if shipped else _lab_daf(lab))
    model = fit_linear(rows, targets, CALIBRATION_FEATURES if shipped else DAF_FEATURES)
    hits = 0
    for _ in range(NEW_SAMPLES):
        truth = draw_truth(rng)
        lab = lab_reading(truth, rng)
        observed = gar_from_gad(lab.gross_ad_kcal, lab.total_moisture, lab.air_dried_moisture)
        field = field_reading(truth, rng)
        prediction = model.predict(calibration_features(field), LEVEL)
        low, high = prediction.lower, prediction.upper
        if not shipped:
            context = BasisContext(
                total_moisture=field.total_moisture, ash_dry=field_proximate(field).dry().ash
            )
            low = convert(low, Basis.DRY_ASH_FREE, Basis.AS_RECEIVED, context)
            high = convert(high, Basis.DRY_ASH_FREE, Basis.AS_RECEIVED, context)
        hits += low <= observed <= high
    return hits / NEW_SAMPLES


def run() -> dict[str, dict[str, float]]:
    results: dict[str, dict[str, float]] = {}
    for pairs in (20, 60):
        for shipped in (True, False):
            values = [coverage(pairs, 100 + repeat, shipped) for repeat in range(REPEATS)]
            label = f"{'gar_fit' if shipped else 'daf_fit_converted'}_{pairs}_pairs"
            results[label] = {
                "mean_coverage": round(float(np.mean(values)), 3),
                "min_coverage": round(min(values), 3),
            }
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=None, help="also write the result to this JSON file")
    args = parser.parse_args()
    payload = {
        "level": LEVEL,
        "repeats": REPEATS,
        "new_samples_per_repeat": NEW_SAMPLES,
        "data": "synthetic only (field_scanner.demo.coal_truth)",
        "results": run(),
    }
    text = json.dumps(payload, indent=2) + "\n"
    if args.out is not None:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8", newline=LINE_END)
    sys.stdout.write(text)


if __name__ == "__main__":
    main()
