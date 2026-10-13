"""Train, export, calibrate and evaluate the rock texture classifier on synthetic data.

Run: ``uv run python -m scanner_ml.train`` (about three minutes on a laptop CPU, most of it rendering).
Writes ``models/rock-texture/rock-texture.onnx``, ``models/rock-texture/model-card.json``,
``ml/reports/evaluation.json`` and ``ml/reports/evaluation.md``.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from scanner_core.classes import ROCK_CLASSES
from scanner_core.conformal import ConformalMode
from scanner_core.features import FEATURE_NAMES, FEATURE_VERSION
from scanner_core.guard import fit_guard
from scanner_ml.dataset import SPLITS, cache_path, load_split
from scanner_ml.evaluate import classification_metrics, coverage_metrics, thresholds_by_alpha
from scanner_ml.model import INPUT_NAME, PROBABILITIES_OUTPUT, export_onnx, fit, onnx_probabilities
from scanner_ml.report import write_markdown
from scanner_ml.synth import GENERATOR_VERSION

MODEL_ID = "rock-texture"
MODEL_VERSION = "1.1.0"
ONNX_FILE = "rock-texture.onnx"
CARD_FILE = "model-card.json"
GUARD_FILE = "feature-guard.json"
DEFAULT_ALPHA = 0.1
TRAINING_DATA = (
    "Procedural synthetic surface textures (ml/src/scanner_ml/synth.py) with simulated wet, dusty and "
    "shadowed surfaces and phone photography. Not field data; accuracy on real photos is unknown."
)


def split_summary() -> dict[str, Any]:
    return {
        name: {"per_class": spec.per_class, "seed": spec.seed, "camera": spec.profile.name}
        for name, spec in SPLITS.items()
    }


def run(data_dir: Path, model_dir: Path, report_dir: Path) -> dict[str, Any]:
    from_cache = all(cache_path(data_dir, spec).exists() for spec in SPLITS.values())
    started = time.perf_counter()
    splits = {name: load_split(data_dir, name) for name in SPLITS}
    render_seconds = time.perf_counter() - started
    train = splits["train"]
    fit_started = time.perf_counter()
    pipeline = fit(train.features, train.labels)
    fit_seconds = time.perf_counter() - fit_started
    onnx_path = model_dir / ONNX_FILE
    digest = export_onnx(pipeline, len(FEATURE_NAMES), onnx_path)
    probabilities = {name: onnx_probabilities(onnx_path, split.features) for name, split in splits.items()}
    calibration = splits["calibration"]
    guard = fit_guard(train.features, calibration.features)
    guard_payload = json.dumps(guard.to_json()).encode("utf-8")
    thresholds = {
        mode: thresholds_by_alpha(probabilities["calibration"], calibration.labels, mode)
        for mode in ConformalMode
    }
    evaluation: dict[str, Any] = {
        "generated_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "data": "synthetic only",
        "splits": split_summary(),
        "timing_seconds": {"render_and_featurise": round(render_seconds, 1), "fit": round(fit_seconds, 2)},
        "features_from_cache": from_cache,
    }
    for name in ("test", "shifted_test"):
        labels = splits[name].labels
        flagged = guard.distances(splits[name].features) > guard.threshold
        evaluation[name] = {
            "unfamiliar_photo_rate": round(float(flagged.mean()), 4),
            "classification": classification_metrics(probabilities[name], labels),
            "conformal": {
                mode.value: coverage_metrics(probabilities[name], labels, thresholds[mode])
                for mode in ConformalMode
            },
        }
    card = {
        "model_id": MODEL_ID,
        "model_version": MODEL_VERSION,
        "trained_at": evaluation["generated_at"],
        "onnx_file": ONNX_FILE,
        "onnx_sha256": digest,
        "input_name": INPUT_NAME,
        "probabilities_output": PROBABILITIES_OUTPUT,
        "feature_version": FEATURE_VERSION,
        "feature_count": len(FEATURE_NAMES),
        "generator_version": GENERATOR_VERSION,
        "classes": [rock_class.value for rock_class in ROCK_CLASSES],
        "feature_guard_file": GUARD_FILE,
        "feature_guard_sha256": hashlib.sha256(guard_payload).hexdigest(),
        "feature_guard_quantile": guard.quantile,
        "training_data": TRAINING_DATA,
        "conformal": {
            "default_alpha": DEFAULT_ALPHA,
            "score": "1 - p(class)",
            "by_mode": {
                mode.value: {f"{alpha:g}": value.to_json() for alpha, value in thresholds[mode].items()}
                for mode in ConformalMode
            },
        },
        "synthetic_metrics": {
            name: {
                "top1_accuracy": evaluation[name]["classification"]["top1_accuracy"],
                "unfamiliar_photo_rate": evaluation[name]["unfamiliar_photo_rate"],
                "coverage_at_0_90": evaluation[name]["conformal"][ConformalMode.CLASS_CONDITIONAL.value][
                    "0.90"
                ],
            }
            for name in ("test", "shifted_test")
        },
    }
    model_dir.mkdir(parents=True, exist_ok=True)
    report_dir.mkdir(parents=True, exist_ok=True)
    (model_dir / GUARD_FILE).write_bytes(guard_payload)
    (model_dir / CARD_FILE).write_text(json.dumps(card, indent=2) + "\n", encoding="utf-8", newline="\n")
    (report_dir / "evaluation.json").write_text(
        json.dumps(evaluation, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    write_markdown(evaluation, card, report_dir / "evaluation.md")
    return evaluation


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=Path("data/ml"))
    parser.add_argument("--model-dir", type=Path, default=Path("models/rock-texture"))
    parser.add_argument("--report-dir", type=Path, default=Path("ml/reports"))
    args = parser.parse_args()
    run(args.data_dir, args.model_dir, args.report_dir)


if __name__ == "__main__":
    main()
