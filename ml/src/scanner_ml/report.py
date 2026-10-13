"""Human-readable evaluation report (Markdown) from the evaluation and model card dictionaries."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from scanner_core.classes import ROCK_CLASSES

TITLES = {"test": "Synthetic test set (field camera profile)", "shifted_test": "Shifted synthetic test set"}


def _percent(value: float | None) -> str:
    return "n/a" if value is None else f"{value * 100:.1f}%"


def _coverage_table(conformal: dict[str, Any]) -> list[str]:
    lines = [
        "| Mode | Target | Empirical coverage | Mean set size | Singletons |",
        "| --- | --- | --- | --- | --- |",
    ]
    for mode, levels in conformal.items():
        for level in levels.values():
            lines.append(
                f"| {mode} | {_percent(level['target_coverage'])} | {_percent(level['empirical_coverage'])} "
                f"| {level['mean_set_size']:.2f} | {_percent(level['singleton_rate'])} |"
            )
    return lines


def _confusion(matrix: list[list[int]]) -> list[str]:
    names = [rock_class.value for rock_class in ROCK_CLASSES]
    lines = ["| True \\ predicted | " + " | ".join(names) + " |", "| --- " * (len(names) + 1) + "|"]
    lines += [
        f"| {name} | " + " | ".join(str(value) for value in row) + " |"
        for name, row in zip(names, matrix, strict=True)
    ]
    return lines


def _timing(evaluation: dict[str, Any]) -> str:
    timing = evaluation["timing_seconds"]
    features = (
        "features loaded from the data/ml cache"
        if evaluation.get("features_from_cache")
        else f"rendering and featurising every split took {timing['render_and_featurise']} s"
    )
    return f"{features}, fitting took {timing['fit']} s (CPU only)"


def write_markdown(evaluation: dict[str, Any], card: dict[str, Any], path: Path) -> None:
    lines = [
        "# Rock texture classifier: evaluation on synthetic data",
        "",
        "Every number below comes from procedurally generated images, not field photos. "
        "Accuracy and coverage on real rock photos are unknown until a labelled field set exists.",
        "",
        f"- Model `{card['model_id']}` {card['model_version']}, features `{card['feature_version']}`, "
        f"generator `{card['generator_version']}`",
        f"- ONNX SHA-256 `{card['onnx_sha256']}`",
        f"- Generated {evaluation['generated_at']}; {_timing(evaluation)}",
        "",
        "## Splits",
        "",
        "| Split | Photos per class | Seed | Camera profile |",
        "| --- | --- | --- | --- |",
    ]
    lines += [
        f"| {name} | {split['per_class']} | {split['seed']} | {split['camera']} |"
        for name, split in evaluation["splits"].items()
    ]
    for name, title in TITLES.items():
        result = evaluation[name]
        classification = result["classification"]
        lines += ["", f"## {title}", "", f"Top-1 accuracy: {_percent(classification['top1_accuracy'])}", ""]
        lines += [
            f"Photos flagged as unfamiliar by the feature guard: {_percent(result['unfamiliar_photo_rate'])}",
            "",
        ]
        lines += ["| Class | Recall |", "| --- | --- |"]
        lines += [
            f"| {key} | {_percent(value)} |" for key, value in classification["per_class_recall"].items()
        ]
        lines += ["", "### Conformal prediction sets", "", *_coverage_table(result["conformal"])]
        lines += ["", "### Confusion matrix", "", *_confusion(classification["confusion_matrix"])]
    lines += [
        "",
        "## Reading the shifted result",
        "",
        "The shifted set uses darker exposure, missed focus and heavy JPEG compression that the calibration "
        "photos never had. Split conformal coverage is guaranteed only while new photos are exchangeable "
        "with the calibration photos, so a drop here is expected. The feature guard did not catch it either: "
        "darker, blurrier photos of rock stay inside the feature range the training set covers, so the guard "
        "is used only to reject photos that are not rock surfaces at all. Shift of this kind is caught by "
        "comparing prediction sets with lab-logged lithology, which the API reports as observed coverage, "
        "and a site must recalibrate on its own labelled photos.",
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8", newline="\n")
