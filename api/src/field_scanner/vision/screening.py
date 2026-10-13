"""Photo to rock screening: a conformal prediction set, never a single overconfident label.

Two photo hints survived testing on synthetic photos: low resolution, and washed-out highlights (more than a
quarter of pixels clipped). Darkness and blur hints were tried and dropped: sharp photos of coal are
legitimately dark, and sensor noise made a sharpness score rise on blurred photos.
"""

from __future__ import annotations

import numpy as np
from PIL import Image
from pydantic import BaseModel

from field_scanner.errors import UnreadablePhoto
from field_scanner.messages import ROCK_MESSAGES
from field_scanner.vision.bundle import ModelBundle
from scanner_core.classes import ROCK_CLASSES
from scanner_core.conformal import passing_classes, prediction_set
from scanner_core.features import extract_features
from scanner_core.preprocess import ImageDecodeError, decode_image, prepare

MIN_GOOD_SIDE = 256
CLIPPED_VALUE = 0.98
CLIPPED_SHARE = 0.25


class ClassScore(BaseModel):
    rock_class: str
    probability: float


class RockScreening(BaseModel):
    model_id: str
    model_version: str
    target_coverage: float
    conformal_mode: str
    prediction_set: list[str]
    top_class: str
    scores: list[ClassScore]
    unfamiliar_photo: bool
    no_class_passed: bool = False
    quality_hints: list[str]
    notes: list[str]


def quality_hints(image: Image.Image, prepared: np.ndarray) -> list[str]:
    hints: list[str] = []
    if min(image.size) < MIN_GOOD_SIDE:
        hints.append(ROCK_MESSAGES.LOW_RESOLUTION)
    if float((prepared.max(axis=2) > CLIPPED_VALUE).mean()) > CLIPPED_SHARE:
        hints.append(ROCK_MESSAGES.TOO_BRIGHT)
    return hints


def screen_photo(data: bytes, bundle: ModelBundle, target_coverage: float) -> RockScreening:
    try:
        image = decode_image(data)
    except ImageDecodeError as exc:
        raise UnreadablePhoto() from exc
    prepared = prepare(image)
    features = extract_features(prepared)
    probabilities = bundle.probabilities(features)
    thresholds = bundle.thresholds_for(target_coverage)
    passing = passing_classes(probabilities, thresholds)
    members = passing or prediction_set(probabilities, thresholds)
    order = np.argsort(-probabilities)
    unfamiliar = bundle.guard.is_unfamiliar(features)
    notes = [ROCK_MESSAGES.SYNTHETIC_MODEL, ROCK_MESSAGES.COVERAGE_NOTE.format(coverage=target_coverage)]
    if not passing:
        notes.insert(0, ROCK_MESSAGES.NO_CLASS_PASSED)
    if unfamiliar:
        notes.insert(0, ROCK_MESSAGES.UNFAMILIAR_PHOTO)
    return RockScreening(
        model_id=bundle.model_id,
        model_version=bundle.model_version,
        target_coverage=target_coverage,
        conformal_mode=thresholds.mode.value,
        prediction_set=[ROCK_CLASSES[index].value for index in members],
        top_class=ROCK_CLASSES[int(order[0])].value,
        scores=[
            ClassScore(
                rock_class=ROCK_CLASSES[int(index)].value, probability=round(float(probabilities[index]), 4)
            )
            for index in order
        ],
        unfamiliar_photo=unfamiliar,
        no_class_passed=not passing,
        quality_hints=quality_hints(image, prepared),
        notes=notes,
    )
